// STAR HARVEST — boot, the fixed-step loop, and the screens.
// ?shot=cover|late|end|title stages one screenshot scene and draws a single
// frame; ?autoplay=1 plays the game with the autopilot for headless testing;
// otherwise this is the game a person plays: click or Enter to start, R or
// click to restart after game over, P to pause, M to mute.
import { BEST_KEY, FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { createWorld, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { draw } from './render.js';
import { autopilot, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);
const audio = createAudio();
const input = createInput(canvas);

window.__errors = [];
window.addEventListener('error', (event) => window.__errors.push(String((event.error && event.error.stack) || event.message || event.error)));

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY) || 0) || 0;
  } catch {
    return 0;
  }
}

const seedParam = Number(params.get('seed') || 0);
const seed = seedParam > 0 ? seedParam : (Date.now() % 2147483647);
const world = createWorld(seed, audio);
world.state.best = loadBest();

function snapshot() {
  const state = world.state;
  return {
    screen: state.screen, score: state.score, best: state.best, wave: state.wave,
    lives: state.lives, kills: state.kills, shards: state.shardsCollected,
    combo: state.combo, multiplier: state.multiplier,
    enemies: state.enemies.length, bullets: state.bullets.length,
    shotsFired: state.shotsFired, escapes: state.escapes,
    px: Math.round(state.player.x), py: Math.round(state.player.y),
  };
}

function announce() {
  const state = world.state;
  if (!status) return;
  if (state.screen === SCREEN_PLAY) {
    status.textContent = `Score ${state.score}, wave ${state.wave}, ${state.lives} lives, combo times ${state.multiplier}.`;
  } else if (state.screen === SCREEN_OVER) {
    status.textContent = `Game over. Final score ${state.score}, wave ${state.wave}. Press R to play again.`;
  } else {
    status.textContent = 'Star Harvest. Click or press Enter to play.';
  }
}

const shotName = params.get('shot');
if (shotName) {
  // One staged frame: the screenshot. No loop, no clock, no drift.
  const staged = stageShot(shotName, world, seedParam > 0 ? seedParam : 0);
  world.state.best = Math.max(world.state.best, staged.best || 0);
  draw(ctx, world, false);
  announce();
  window.__game = snapshot();
  window.__ready = true;
} else {
  const autoplay = params.get('autoplay') === '1';
  let paused = false;
  // Headless playtest mode starts itself: a person starts with click/Enter.
  if (autoplay) world.start();
  let last = performance.now();
  let accumulator = 0;
  let lastScreen = world.state.screen;

  function controlFromInput() {
    const ax = input.moveX();
    const ay = input.moveY();
    if (ax !== 0 || ay !== 0) return { ax, ay, usePointer: false };
    if (input.pointer.active) {
      return { ax: 0, ay: 0, px: input.pointer.x, py: input.pointer.y, usePointer: true };
    }
    return { ax: 0, ay: 0, usePointer: false };
  }

  function frame(now) {
    const elapsed = Math.min(0.25, (now - last) / 1000);
    last = now;
    if (input.wasPressed('m')) audio.toggleMute();
    if (input.wasPressed('p') && world.state.screen === SCREEN_PLAY) paused = !paused;
    if (input.wasPressed('enter') && world.state.screen === SCREEN_TITLE) {
      audio.unlock();
      audio.click();
      world.start();
    }
    if ((input.wasPressed('r') || input.wasPressed('pointer')) && world.state.screen === SCREEN_OVER) {
      audio.unlock();
      audio.click();
      world.reset((Date.now() % 2147483647) || 1);
      world.state.best = loadBest();
      world.start();
    }
    if (input.wasPressed('pointer') && world.state.screen === SCREEN_TITLE) {
      audio.unlock();
      audio.click();
      world.start();
    }
    if (!paused && world.state.screen === SCREEN_PLAY) {
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        world.step(STEP, autoplay ? autopilot(world.state, false) : controlFromInput());
      }
    } else if (world.state.screen !== SCREEN_PLAY) {
      // The title and game-over screens still animate: stars drift, popups fade.
      accumulator += elapsed;
      while (accumulator >= STEP) {
        accumulator -= STEP;
        world.step(STEP, { ax: 0, ay: 0, usePointer: false });
      }
    }
    if (world.state.screen !== lastScreen) { lastScreen = world.state.screen; announce(); }
    draw(ctx, world, paused);
    window.__game = snapshot();
    window.__ready = true;
    input.endFrame();
    requestAnimationFrame(frame);
  }
  announce();
  requestAnimationFrame(frame);
}
