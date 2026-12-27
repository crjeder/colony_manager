import { newGame, newLevel, tick, act, VERSION } from "./sim.js";
import { createScreen } from "./screen.js";
import { draw, view } from "./ui.js";

const DAY_MS = 4000; // 1 day = 4 s at speed 1
const SLOTS = 3;
const seed = () => (Math.random() * 2 ** 32) >>> 0;
const key = (i) => `colony_manager_slot_${i}`;
const read = (i) => {
  try { const v = JSON.parse(localStorage.getItem(key(i))); return v?.version === VERSION ? v : null; } catch { return null; }
};

const game = {
  state: newGame(seed()),
  speed: 1,
  fresh: true,
  setSpeed(v) { game.speed = v; },
  act(a) { game.state = act(game.state, a); },
  set(s) { game.state = s; game.speed = 1; game.fresh = true; view.title = false; },
  next() { const s = game.state; game.set(s.level >= 7 ? newGame(seed()) : newLevel(s.level + 1, s.trust, seed())); },
  restart() { game.set(newLevel(game.state.level, game.state.trust, seed())); },
  newGame() { game.set(newGame(seed())); },
  slots: () => Array.from({ length: SLOTS }, (_, i) => read(i)),
  save(i) { try { localStorage.setItem(key(i), JSON.stringify(game.state)); } catch { /* storage blocked: the slot stays empty */ } },
  load(i) { const s = read(i); if (s) game.set(s); },
};

if (import.meta.env?.DEV) Object.assign(window, { game, newLevel, view }); // dev console: game.set(newLevel(3, 50, 1))

const scr = createScreen(document.getElementById("screen"));
let last = performance.now(), acc = 0;
(function frame(now) {
  // the clock stops for the title and for dialogs; a hidden tab must not fast-forward the colony
  if (!view.title && !view.dlg) acc += Math.min(250, now - last) * game.speed;
  last = now;
  while (acc >= DAY_MS) { acc -= DAY_MS; game.state = tick(game.state); }
  draw(scr, game, now);
  requestAnimationFrame(frame);
})(last);
