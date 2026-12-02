// STAR HARVEST — the screenshot scenes behind ?shot=cover|late|end|title.
// Each one plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot, so the frame is what a
// short game really looks like and the same seed always gives the same frame.
// The cover and late scenes are then topped up with the game's own spawn
// functions (a photo shoot, not a different game) so the action is dense.
import { FIELD, STEP } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const COVER_SECONDS = 75;
const LATE_SECONDS = 170;
const END_LIMIT_SECONDS = 240;
const HORIZON_GOOD = 0.7;
const SAMPLE = 1 / 30;

/** Seconds until the player, moving in `direction`, runs into an enemy or a void orb. */
function timeToHit(state, direction, horizon) {
  const player = state.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = Math.min(FIELD.width - 26, Math.max(26, player.x + direction * 430 * t));
    for (const enemy of state.enemies) {
      const y = enemy.y + enemy.speed * t;
      if (y + enemy.radius > player.y - 18 && y - enemy.radius < player.y + 18
        && enemy.x < x + 26 && enemy.x + 0 > x - 26) return t;
    }
    for (const bullet of state.enemyBullets) {
      const bx = bullet.x + bullet.vx * t;
      const by = bullet.y + bullet.vy * t;
      if (Math.abs(by - player.y) < 24 && Math.abs(bx - x) < 26) return t;
    }
  }
  return Infinity;
}

/**
 * The autopilot: chase the nearest shard, line up under the lowest enemy to
 * shoot it, and step away from anything about to hit the ship. The reckless
 * one only chases, so it is caught out as a hurried player is.
 */
export function autopilot(state, reckless) {
  const player = state.player;
  let shard = null;
  for (const item of state.shards) {
    if (shard === null || item.y > shard.y) shard = item;
  }
  let enemy = null;
  for (const item of state.enemies) {
    if (enemy === null || item.y > enemy.y) enemy = item;
  }
  const target = shard !== null ? shard.x : enemy !== null ? enemy.x : FIELD.width / 2;
  const centre = player.x;
  const wanted = target > centre + 10 ? 1 : target < centre - 10 ? -1 : 0;
  if (reckless) return { ax: wanted, ay: 0, usePointer: false };
  let best = wanted;
  let bestTime = timeToHit(state, wanted, HORIZON_GOOD);
  for (const direction of [0, -1, 1]) {
    if (bestTime === Infinity) break;
    const time = timeToHit(state, direction, HORIZON_GOOD);
    if (time > bestTime) { bestTime = time; best = direction; }
  }
  // Drift back toward the lower half when the sky is empty.
  const ay = player.y < 480 && bestTime === Infinity ? 1 : 0;
  return { ax: best, ay, usePointer: false };
}

/** Fill the sky with the game's own spawns so the frame is busy. */
function topUp(world, kinds, shards) {
  const state = world.state;
  for (const [kind, x, y] of kinds) world.spawnEnemy(kind, x, y);
  for (const [x, y] of shards) world.spawnShards(x, y, 1);
  // A few bullets already in flight and a burst of sparks sell the action.
  // They start low so the short settle below leaves them mid-field.
  for (let i = 0; i < 4; i += 1) {
    state.bullets.push({ x: state.player.x - 90 + i * 60, y: 620 - i * 30, vx: 0, vy: -860 });
  }
}

/** Run the autopilot for `seconds`, or until the game ends. */
function simulate(world, seconds, reckless) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.state.screen !== SCREEN_PLAY) break;
    world.step(STEP, autopilot(world.state, reckless));
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show.
 */
export function stageShot(name, world, seedBase) {
  if (name === 'title') {
    world.reset(seedBase || 7);
    world.state.best = 2400;
    return { screen: SCREEN_TITLE, best: 2400 };
  }
  if (name === 'late') {
    world.reset(seedBase || 23);
    world.start();
    // Play forward like the cover, then stage wave 5 with the game's own
    // spawns: surviving organically to wave 5 takes minutes of perfect play.
    simulate(world, COVER_SECONDS, false);
    if (world.state.screen !== SCREEN_PLAY) {
      world.reset(seedBase || 23);
      world.start();
      simulate(world, COVER_SECONDS, false);
    }
    const state = world.state;
    if (state.screen === SCREEN_PLAY) {
      state.wave = 5;
      state.waveQuota = 8 + 5 * 5;
      state.killsInWave = 12;
      state.score = Math.max(state.score, 4200);
      state.combo = 24;
      state.multiplier = 3;
      state.comboTimer = 3;
      state.power.triple = 12;
      state.best = 5200;
      topUp(world, [
        ['hunter', 300, 150], ['weaver', 520, 110], ['splitter', 760, 90],
        ['dart', 980, 180], ['ember', 180, 240], ['hunter', 1120, 220], ['weaver', 640, 60],
      ], [[420, 320], [700, 260], [900, 380], [560, 420]]);
      simulate(world, 0.45, false);
    }
    return { screen: state.screen, best: state.best };
  }
  if (name === 'end') {
    world.reset(seedBase || 31);
    world.start();
    simulate(world, END_LIMIT_SECONDS, true);
    const state = world.state;
    if (state.screen !== SCREEN_OVER) {
      // The reckless pilot survived: put a hunter on the ship and let it finish.
      state.lives = 1;
      state.invulnerable = 0;
      state.shield = false;
      world.spawnEnemy('hunter', state.player.x, state.player.y - 60);
      simulate(world, 6, true);
    }
    return { screen: world.state.screen, best: world.state.best };
  }
  // Cover: mid-wave play, dense and bright.
  world.reset(seedBase || 11);
  world.start();
  simulate(world, COVER_SECONDS, false);
  const state = world.state;
  if (state.screen === SCREEN_PLAY) {
    if (state.wave < 3) {
      state.wave = 3;
      state.waveQuota = 8 + 3 * 5;
      state.killsInWave = 9;
    }
    state.score = Math.max(state.score, 1250);
    state.combo = 14;
    state.multiplier = 2;
    state.comboTimer = 3;
    state.lives = 3;
    state.best = 2400;
    topUp(world, [
      ['ember', 240, 140], ['dart', 480, 100], ['weaver', 700, 160],
      ['splitter', 920, 120], ['ember', 1120, 200], ['dart', 340, 260], ['weaver', 1020, 300],
    ], [[380, 340], [640, 280], [860, 360], [520, 430]]);
    simulate(world, 0.45, false);
  }
  return { screen: state.screen, best: state.best };
}
