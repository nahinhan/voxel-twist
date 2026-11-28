// Boot and the one loop: input is read every frame, the isle advances in fixed 1/60 s steps and the
// renderer paints the scene with the HUD over it. The title, paused, won and buried screens are modes
// of the same run.
//
// ?seed=N fixes the isle. ?shot=title|collapse|depths|won (with &seed=N) builds that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createGame, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { draw } from './hud.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.2;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const game = createGame(createRandom(seed));
// Handy for play-testing from the console: the whole run, live.
window.__loamfall = game;
const renderer = createRenderer(canvas, createRandom(seed ^ 0x9e3779b9));

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW.width, window.innerHeight / VIEW.height);
  canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(score) {
  try {
    window.localStorage.setItem(BEST_KEY, String(Math.floor(score)));
  } catch {
    // Storage can be off: the best score then lasts this visit only.
  }
}

function runShot(name) {
  const best = stageShot(name, game);
  let painted = 0;
  let time = 0;
  function paint() {
    renderer.draw(game, { x: VIEW.width / 2, y: VIEW.height / 2 }, time);
    draw(canvas.getContext('2d'), game, best, time);
    painted += 1;
    time += 1 / 60;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas, VIEW);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let time = 0;

  const unlock = () => game.audio.unlock();
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });

  function start() {
    game.reset();
    game.run.mode = MODE_PLAY;
    game.audio.start();
    input.takeActions();
    input.mouse.dig = false;
    input.mouse.place = false;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const delta = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    time += delta;
    accumulator += delta;

    const actions = input.takeActions();
    const mode = game.run.mode;
    if (actions & ACTION_MUTE) game.audio.toggleMute();
    if (actions & ACTION_CONFIRM && (mode === MODE_TITLE || mode === MODE_WON || mode === MODE_LOST)) start();
    else if (actions & ACTION_PAUSE && mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
    else if (mode === MODE_PAUSED && actions & (ACTION_PAUSE | ACTION_CONFIRM)) game.run.mode = MODE_PLAY;

    while (accumulator >= STEP) {
      const before = game.run.mode;
      game.step(STEP, {
        move: input.move(),
        jump: input.jump(),
        slot: input.takeSlot(),
        mouseDig: input.mouse.dig,
        keyDig: input.keyDig(),
        mousePlace: input.mouse.place,
        keyPlace: input.keyPlace(),
        place: input.place(),
        mouse: input.mouse,
      });
      if (before === MODE_PLAY && game.run.mode === MODE_WON && game.run.score > best) {
        best = Math.floor(game.run.score);
        saveBest(best);
      }
      accumulator -= STEP;
    }

    renderer.draw(game, input.mouse, time);
    draw(ctx, game, best, time);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
