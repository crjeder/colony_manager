import {
  GOALS, CAP, SLOTS, BOTTLE_COST, MEDIUM_COST, COFFEE_COST, overdueWindow, blocked,
  flyCount, broodCount, sepiaCount, eligibleCount, preview,
} from "./sim.js";

const view = { sel: 1, win: null, look: null };

const SLOT_X = [88, 172], BY = 52, BW = 40, BH = 68;
const hash = (n) => { n = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b); n ^= n >>> 13; n = Math.imul(n, 0xc2b2ae35); return (n ^ (n >>> 16)) >>> 0; };
const pct = (q) => (q * 100).toFixed(q < 0.1 ? 1 : 0) + "%";
const oneIn = (q) => (q <= 0 ? "no sepia" : q >= 0.99 ? "all sepia" : `about 1 in ${Math.max(2, Math.round(1 / q))} sepia`);

function describe(s, b) {
  const n = flyCount(b), sep = sepiaCount(b), p = preview(s, b), brood = broodCount(b);
  const l1 = `Bottle ${b.id}: ${n} flies (${sep} sepia), ${brood ? brood + " coming, " : ""}medium ${b.food}d${b.reserve ? ", sepia kept" : ""}`;
  const l2 = p
    ? `Day ${p.day}: ~${p.n} new flies, ${oneIn(p.q)}${n >= CAP ? " (full: lost)" : ""}`
    : "No breeding pair in this bottle.";
  return [l1, l2];
}

function lookBottle(s, b) {
  const p = preview(s, b), sep = sepiaCount(b);
  return `Bottle ${b.id}: ${flyCount(b) - sep} wild-type, ${sep} sepia. ` +
    (p ? `Next batch day ${p.day}: sepia chance ${pct(p.q)} per fly, about ${p.sepia} of ${p.n}.` : "Nobody to mate with.");
}

function goalLine(s, i) {
  const g = GOALS[i], r = s.results[i];
  if (r) return r.status === "done" ? `DONE day ${r.day}, +$${r.pay}` : `MISSED day ${r.day}, -$${-r.pay}`;
  if (i > s.goal.i) return `waiting for ${GOALS[i - 1].id}`;
  const due = s.goal.start + g.window, late = s.day - due;
  const when = late > 0
    ? `OVERDUE ${late}/${overdueWindow(g)}, pays $${Math.round(g.payout * (1 - late / overdueWindow(g)))}`
    : `due day ${due} (${due - s.day} left)`;
  return `${s.goal.got}/${g.count} shipped, ${when}`;
}

function drawBottle(scr, s, b, t, x) {
  const sel = view.sel === b.id;
  scr.rect(x + 14, BY - 6, 12, 7, 15); // cotton plug
  scr.box(x, BY, BW, BH, 3, sel ? 15 : 7);
  const med = b.food > 0 ? 8 + b.food * 3 : 6;
  scr.rect(x + 1, BY + BH - 1 - med, BW - 2, med, b.food > 0 ? 14 : 6);
  const sep = sepiaCount(b), wild = flyCount(b) - sep;
  let k = 0;
  for (const [n, c] of [[Math.ceil(wild / 10), 0], [Math.ceil(sep / 10), 4]])
    for (let i = 0; i < n; i++, k++) {
      const h = hash(b.id * 997 + k);
      const px = x + 3 + (h % (BW - 8)) + Math.round(2 * Math.sin(t / 260 + k));
      const py = BY + 4 + ((h >>> 8) % (BH - 12)) + Math.round(2 * Math.cos(t / 310 + k * 1.7));
      scr.rect(px, py, 2, 2, c);
    }
  for (let i = 0; i < Math.min(30, Math.ceil(broodCount(b) / 5)); i++)
    scr.rect(x + 3 + ((i * 7) % (BW - 6)), BY + BH - 3 - (i % 2), 1, 1, 15);
  scr.text(`B${b.id} ${flyCount(b)}`, x, BY + BH + 12, 15);
  if (b.reserve) scr.text("sepia kept", x - 2, BY + BH + 21, 14);
  if (sel) scr.text("v", x + 17, BY - 15, 14);
  scr.hot(x - 2, BY - 8, BW + 4, BH + 10, () => { view.sel = b.id; view.look = null; },
    () => { view.look = lookBottle(s, b); view.sel = b.id; });
}

function drawRoom(scr, s, t) {
  scr.rect(0, 12, 320, 148, 3);
  scr.rect(0, 128, 320, 32, 6);
  scr.rect(0, 128, 320, 2, 0);
  scr.rect(76, 40, 4, 92, 8); scr.rect(220, 40, 4, 92, 8); // rack
  scr.rect(70, 120, 160, 6, 6);
  scr.rect(76, 40, 148, 4, 8);
  scr.hot(70, 36, 160, 96, null, () => (view.look = "A rack with two bottle slots. Facilities promised four. Facilities promise a lot."));
  for (let i = 0; i < SLOTS; i++) {
    const b = s.bottles.find((x) => x.slot === i);
    if (b) drawBottle(scr, s, b, t, SLOT_X[i]);
    else {
      scr.box(SLOT_X[i], BY, BW, BH, 3, 8);
      scr.text("empty", SLOT_X[i] + 7, BY + 30, 8);
      scr.hot(SLOT_X[i], BY, BW, BH, () => (view.look = `Empty slot. Split a bottle to fill it ($${BOTTLE_COST}).`),
        () => (view.look = "An empty slot. Cheaper than flies, less fun."));
    }
  }
  const g = GOALS[Math.min(s.goal.i, GOALS.length - 1)]; // goal board on the wall
  scr.box(6, 20, 62, 54, 6, 0);
  scr.text("GOALS", 10, 24, 14);
  scr.text(g.id, 10, 35, 15);
  scr.text(g.sepia ? "sepia" : "flies", 10, 44, 15);
  scr.text(`${s.goal.got}/${g.count}`, 10, 53, 15);
  scr.text(`due ${s.goal.start + g.window}`, 10, 62, 11);
  scr.hot(6, 20, 62, 54, () => (view.win = "goals"), () => (view.look = "The goal board. The Funder updates it from home, in pen."));
  scr.rect(8, 106, 56, 5, 6); scr.rect(10, 111, 4, 22, 6); scr.rect(58, 111, 4, 22, 6); // desk + laptop
  scr.box(18, 90, 26, 16, 8, 0); scr.rect(20, 92, 22, 11, 11);
  scr.hot(6, 88, 60, 46, () => (view.win = "goals"), () => (view.look = "Your desk. Laptop, stapler, a poster: FLY LIKE A FLY."));
  scr.box(270, 52, 32, 76, 6, 0); scr.rect(294, 92, 3, 3, 14); // door
  scr.hot(270, 52, 32, 76, () => (view.look = "The door is for the next demonstrator."), () => (view.look = "Door to the Lab. Locked. Budget."));
  if (blocked(s)) {
    scr.rect(86, 100, 30, 12, 13);
    scr.text("zzz", 92, 102, 0);
    scr.hot(86, 100, 30, 12, null, () => (view.look = "The Lazy Co-Worker. Asleep on the rack. Coffee ($10) works."));
  }
}

function drawStatus(scr, s, game) {
  scr.rect(0, 0, 320, 12, 1);
  scr.text(`Day ${s.day}  $${s.funds}  Trust ${s.trust}`, 3, 2, 15);
  [[0, "||"], [1, "1"], [2, "2"], [4, "4"]].forEach(([v, label], i) =>
    scr.button(label, 190 + i * 24, 1, () => game.setSpeed(v),
      () => (view.look = v ? `Speed ${v}. One day takes ${4 / v} seconds.` : "Pause. Everything can be done while paused."),
      game.speed === v));
  scr.box(300, 2, 16, 9, 15, 0);
  scr.text("@", 305, 3, s.replied ? 8 : 4);
  scr.hot(298, 0, 22, 12, () => (view.win = "mail"), () => (view.look = s.replied ? "No new mail." : "1 unread mail. Mail is never important."));
}

function drawMessage(scr, s, game) {
  scr.box(0, 160, 320, 40, 0, 7);
  const b = s.bottles.find((x) => x.id === view.sel);
  if (view.look) scr.para(view.look, 4, 163, 52, 14);
  else [...(b ? describe(s, b) : []), s.log[s.log.length - 1]].forEach((l, i) => scr.text(l.slice(0, 52), 4, 163 + i * 9, i === 2 ? 11 : 15));
  if (s.over) return;
  let x = 4;
  const by = 187, say = (m) => () => (view.look = m);
  if (b) {
    x += scr.button(`Feed $${MEDIUM_COST}`, x, by, () => game.act({ type: "feed", id: b.id }), say(`Refill medium: $${MEDIUM_COST}, lasts 10 days. An empty bottle loses 10% of its flies per day.`)) + 3;
    x += scr.button(`Split $${BOTTLE_COST}`, x, by, () => game.act({ type: "split", id: b.id }), say("Moves half of the flies and eggs into a new bottle in a free slot.")) + 3;
    x += scr.button(b.reserve ? "Free sepia" : "Keep sepia", x, by, () => game.act({ type: "reserve", id: b.id }), say("Kept sepia flies are skipped by the courier. Sepia is recessive: ss x ss gives only sepia.")) + 3;
  }
  if (blocked(s)) scr.button(`Coffee $${COFFEE_COST}`, x, by, () => game.act({ type: "coffee" }), say("Coffee wakes the Lazy Co-Worker. He leaves."));
  scr.button("Courier", 320 - 52, by, () => game.act({ type: "courier" }),
    say(`Ships up to ${eligibleCount(s)} eligible flies now. He also comes by himself at open+2 or at the deadline. Bred here only.`));
}

function drawWindow(scr, s, game) {
  scr.box(16, 16, 288, 140, 1, 15);
  scr.rect(17, 17, 286, 11, 9);
  scr.text(view.win === "mail" ? "MAIL" : "GOAL BOARD", 22, 19, 15);
  scr.button("Goals", 160, 17, () => (view.win = "goals"), null, view.win === "goals");
  scr.button("Mail", 205, 17, () => (view.win = "mail"), null, view.win === "mail");
  scr.button("X", 284, 17, () => (view.win = null));
  if (view.win === "goals") {
    GOALS.forEach((g, i) => {
      const y = 36 + i * 36;
      scr.text(`${g.id}  ${g.name}, bred here`, 24, y, 14);
      scr.text(`$${g.payout}  trust +${g.trust}  ${g.window}-day window`, 24, y + 10, 7);
      scr.text(goalLine(s, i), 24, y + 20, 15);
    });
    scr.text(`Eligible for the courier now: ${eligibleCount(s)}`, 24, 112, 11);
    scr.para("Founders do not count: only flies born here. Kept sepia stays.", 24, 124, 46, 7);
    scr.button("Call courier", 220, 140, () => game.act({ type: "courier" }));
  } else {
    scr.text("From: The Funder  Re: Re: Synergy", 24, 36, 14);
    scr.para("Dear Keeper, I have circled back on our touch-base about the offsite going forward. Please action the flies. I am told they are small. Warm regards, F.", 24, 50, 46);
    if (game.replied) scr.text("Reply sent. Nothing changes.", 24, 100, 10);
    else {
      const reply = () => (game.replied = true);
      scr.button("Per my last email", 24, 100, reply, () => (view.look = "Both replies do the same thing."));
      scr.button("Circling back", 140, 100, reply);
    }
  }
}

export function draw(scr, game, t) {
  const s = game.state;
  scr.begin();
  drawRoom(scr, s, t);
  drawStatus(scr, s, game);
  drawMessage(scr, s, game);
  if (view.win) drawWindow(scr, s, game);
  if (s.over) {
    scr.box(60, 60, 200, 60, 1, 15);
    scr.text(s.over === "won" ? "PROMOTED: Colony Manager" : "LEVEL LOST", 68, 68, s.over === "won" ? 10 : 12);
    scr.para(s.over === "won" ? "The Funder presents a sash for job well done. It is the wrong size." : s.log[s.log.length - 1], 68, 80, 30, 15);
    scr.button("New game", 68, 102, () => { view.win = null; view.look = null; view.sel = 1; game.restart(); });
  }
}
