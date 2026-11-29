import assert from "node:assert";
import { newState, tick, act, flyCount, sepiaCount, eligibleCount, CAP } from "../src/sim.js";

const run = (s, days, feed = true) => {
  for (let i = 0; i < days && !s.over; i++) {
    if (feed) for (const b of s.bottles) if (b.food <= 3) s = act(s, { type: "feed", id: b.id });
    s = tick(s);
  }
  return s;
};

// deterministic, pure
const a = newState(7);
assert.deepStrictEqual(tick(a), tick(a));
assert.strictEqual(a.day, 0);

// yield: 6 Ss x 6 Ss in one bottle -> bottle fills to the 150 cap (12 + 138)
let s = run(newState(7), 14);
assert.strictEqual(flyCount(s.bottles[0]), CAP - 100); // courier took 100 on emergence

// genetics: Ss x Ss gives about 1/4 sepia, averaged over seeds
let sep = 0, tot = 0;
for (let seed = 1; seed <= 200; seed++) {
  const b = run(act(newState(seed), { type: "reserve", id: 1 }), 14).bottles[0];
  sep += sepiaCount(b); tot += CAP - 12;
}
assert.ok(Math.abs(sep / tot - 0.25) < 0.03, `sepia fraction ${sep / tot}`);

// split on day 0 gives two bottles that each fill up (about 288 F1)
s = act(newState(7), { type: "split", id: 1 });
assert.strictEqual(s.bottles.length, 2);
assert.strictEqual(s.funds, 250 - 40);
assert.deepStrictEqual(s.bottles[1].cohorts[0].fl, [0, 3, 0, 0, 3, 0]);
s = run(s, 14);
assert.strictEqual(s.bottles.reduce((n, b) => n + flyCount(b), 0) + 100 + s.goal.got, 2 * CAP); // G-a 100 + G-b partial

// courier: auto-ships exactly the open count once eligible >= open + 2; founders never count
s = newState(7);
while (s.results.length === 0) s = run(s, 1);
assert.strictEqual(s.results[0].status, "done");
assert.strictEqual(s.goal.i, 1);
assert.strictEqual(s.funds, 250 - 5 + 300); // one refill
assert.strictEqual(flyCount(s.bottles[0]), 12 + 138 - 100);

// reserve: reserved sepia is never shipped for G-a
s = act(newState(7), { type: "reserve", id: 1 });
s = run(s, 14);
assert.strictEqual(s.results[0].status, "done");
assert.ok(s.bottles[0].cohorts.some((c) => c.born && c.fl[2] + c.fl[5] > 0), "sepia F1 kept");

// partial manual delivery adds up
s = run(act(newState(3), { type: "reserve", id: 1 }), 11);
assert.ok(eligibleCount(s) <= 100);

// starvation: unfed bottle dies out and loses the level
s = newState(7);
s = run(s, 80, false);
assert.strictEqual(s.over, "lost");

// rack block: no feeding days 9-11, coffee unblocks
s = run(newState(7), 9);
const before = s.funds;
assert.strictEqual(act(s, { type: "feed", id: 1 }).funds, before);
const c = act(s, { type: "coffee" });
assert.strictEqual(c.funds, before - 10);
assert.strictEqual(act(c, { type: "feed", id: 1 }).funds, before - 15);

console.log("ok");
