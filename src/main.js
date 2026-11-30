import { newState, tick, act } from "./sim.js";
import { createScreen } from "./screen.js";
import { draw } from "./ui.js";

const DAY_MS = 4000; // 1 day = 4 s at speed 1
const seed = () => (Math.random() * 2 ** 32) >>> 0;

const game = {
  state: newState(seed()),
  speed: 1,
  replied: false,
  setSpeed(v) { game.speed = v; },
  act(a) { game.state = act(game.state, a); },
  restart() { game.state = newState(seed()); game.speed = 1; game.replied = false; },
};

const scr = createScreen(document.getElementById("screen"));
let last = performance.now(), acc = 0;
(function frame(now) {
  acc += (now - last) * game.speed;
  last = now;
  while (acc >= DAY_MS) { acc -= DAY_MS; game.state = tick(game.state); }
  draw(scr, game, now);
  requestAnimationFrame(frame);
})(last);
