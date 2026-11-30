import {
  GOALS, CAP, SLOTS, BOTTLE_COST, MEDIUM_COST, COFFEE_COST, overdueWindow, blocked,
  flyCount, broodCount, sepiaCount, eligibleCount, preview,
} from "./sim.js";
import { ART, COL } from "./art.js";

// px/tx/tf: keeper position, walk target and facing at the target (logical x, feet on y 196)
const view = { sel: 1, win: null, look: null, px: 84, tx: 84, tf: 1, face: 1, t: 0 };
const goTo = (x, f) => { view.tx = x; view.tf = f; };

const SLOT_X = [104, 176], STAND = [[84, 1], [236, -1]], BY = 54, BW = 40, BH = 68;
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
  if (sel) [[x - 2, BY - 10, BW + 4, 1], [x - 2, BY + BH + 1, BW + 4, 1], [x - 2, BY - 10, 1, BH + 12], [x + BW + 1, BY - 10, 1, BH + 12]]
    .forEach(([a, c, w, h]) => scr.rect(a, c, w, h, 14));
  scr.rect(x, BY, BW, BH, COL.glass);
  const med = b.food > 0 ? 8 + b.food * 3 : 6;
  scr.rect(x, BY + BH - med, BW, med, b.food > 0 ? COL.medium : COL.dried);
  const sep = sepiaCount(b), wild = flyCount(b) - sep;
  let k = 0;
  for (const [n, c] of [[Math.ceil(wild / 10), 0], [Math.ceil(sep / 10), 4]])
    for (let i = 0; i < n; i++, k++) {
      const h = hash(b.id * 997 + k);
      const px = x + 3 + (h % (BW - 8)) + Math.round(2 * Math.sin(t / 260 + k));
      const py = BY + 4 + ((h >>> 8) % (BH - 12)) + Math.round(2 * Math.cos(t / 310 + k * 1.7));
      scr.rect(px, py, 1, 1, c);
    }
  for (let i = 0; i < Math.min(30, Math.ceil(broodCount(b) / 5)); i++)
    scr.rect(x + 3 + ((i * 7) % (BW - 6)), BY + BH - 3 - (i % 2), 1, 0.5, 15);
  scr.img(ART.bottle, x, BY - 8);
  const tag = `B${b.id} ${flyCount(b)}`;
  scr.box(x, BY + BH + 6, BW, 11, 15, 0);
  scr.text(tag, x + (BW - tag.length * 6) / 2, BY + BH + 8, 0);
  if (b.reserve) { scr.box(x - 10, BY + BH + 18, BW + 20, 11, 14, 0); scr.text("sepia kept", x - 5, BY + BH + 20, 0); }
  if (sel) scr.text("v", x + 17, BY - 19, 14);
  const pick = () => { view.sel = b.id; goTo(...STAND[b.slot]); };
  scr.hot(x - 2, BY - 8, BW + 4, BH + 10, () => { pick(); view.look = null; }, () => { view.look = lookBottle(s, b); pick(); });
}

function drawKeeper(scr, t) {
  const dt = Math.min(100, t - (view.t || t)), d = view.tx - view.px;
  view.t = t;
  view.px += Math.sign(d) * Math.min(Math.abs(d), dt * 0.06);
  const walking = view.px !== view.tx;
  view.face = walking ? Math.sign(d) : view.tf;
  scr.img(ART.keeper[view.face][walking ? 1 + (Math.floor(t / 180) % 2) : 0], view.px - 12, 116);
  scr.hot(view.px - 8, 116, 16, 80, null, () => (view.look = "You. Lab coat, ponytail, 10k personal best. The flies are unimpressed."));
}

function drawRoom(scr, s, t) {
  scr.img(ART.room, 0, 12);
  scr.hot(88, 32, 144, 124, null, () => (view.look = "A rack with two bottle slots. Facilities promised four. Facilities promise a lot."));
  for (let i = 0; i < SLOTS; i++) {
    const b = s.bottles.find((x) => x.slot === i);
    if (b) drawBottle(scr, s, b, t, SLOT_X[i]);
    else {
      for (let k = 0; k < BH; k += 4) { scr.rect(SLOT_X[i], BY + k, 1, 2, 8); scr.rect(SLOT_X[i] + BW - 1, BY + k, 1, 2, 8); }
      for (let k = 0; k < BW; k += 4) { scr.rect(SLOT_X[i] + k, BY, 2, 1, 8); scr.rect(SLOT_X[i] + k, BY + BH - 1, 2, 1, 8); }
      scr.text("empty", SLOT_X[i] + 5, BY + 30, 8);
      scr.hot(SLOT_X[i], BY, BW, BH, () => (view.look = `Empty slot. Split a bottle to fill it ($${BOTTLE_COST}).`),
        () => (view.look = "An empty slot. Cheaper than flies, less fun."));
    }
  }
  const g = GOALS[Math.min(s.goal.i, GOALS.length - 1)]; // goal board on the wall
  scr.text("GOALS", 12, 26, 4);
  scr.text(g.id, 12, 36, 0);
  scr.text(g.sepia ? "sepia" : "flies", 12, 45, 0);
  scr.text(`${s.goal.got}/${g.count}`, 12, 54, 1);
  scr.text(`due ${s.goal.start + g.window}`, 12, 63, 4);
  const desk = () => { view.win = "goals"; goTo(80, -1); };
  scr.hot(6, 20, 62, 54, desk, () => (view.look = "The goal board. The Funder updates it from home, in pen."));
  scr.hot(6, 94, 66, 56, desk, () => (view.look = "Your desk. Laptop, stapler, a poster: FLY LIKE A FLY."));
  scr.hot(266, 50, 42, 101, () => { view.look = "The door is for the next demonstrator."; goTo(256, 1); }, () => (view.look = "Door to the Lab. Locked. Budget."));
  if (blocked(s)) {
    scr.img(ART.coworker, 136, 152);
    scr.text("zZz".slice(0, 1 + (Math.floor(t / 500) % 3)), 176, 140, 0);
    scr.hot(136, 152, 48, 44, null, () => (view.look = "The Lazy Co-Worker. Asleep on the rack. Coffee ($10) works."));
  }
  drawKeeper(scr, t);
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
  scr.box(0, 200, 320, 40, 0, 7);
  const b = s.bottles.find((x) => x.id === view.sel);
  if (view.look) scr.para(view.look, 4, 203, 52, 14);
  else [...(b ? describe(s, b) : []), s.log[s.log.length - 1]].forEach((l, i) => scr.text(l.slice(0, 52), 4, 203 + i * 9, i === 2 ? 11 : 15));
  if (s.over) return;
  let x = 4;
  const by = 227, say = (m) => () => (view.look = m);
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
