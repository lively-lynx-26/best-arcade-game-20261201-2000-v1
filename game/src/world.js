// STAR HARVEST — the whole simulation: the ship, the enemies, the shards,
// the waves, the combo and the score. It knows nothing about drawing or the
// DOM; render.js draws whatever this state holds, so a headless autopilot
// can play the real rules forward and a screenshot is a real game frame.
import {
  BULLET, COMBO, DANGER, ENEMIES, ENEMY_BULLET, FIELD, LIVES_MAX, LIVES_START,
  PLAYER, POWERUPS, POWERUP_DROP_CHANCE, SHARD, STEP, WAVE,
} from './config.js';
import { makeRandom, pickWeighted, randomInt } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** A fresh state: title screen, ship parked, no enemies yet. */
export function createWorld(seed, audio) {
  const world = {
    audio: audio || null,
    random: makeRandom(seed || 1),
    state: null,
  };
  world.state = freshState(world.random);
  world.reset = function reset(seedValue) {
    world.random = makeRandom(seedValue || 1);
    world.state = freshState(world.random);
  };
  world.start = function start() {
    const state = world.state;
    state.screen = SCREEN_PLAY;
    state.waveState = 'fight';
    state.time = 0;
    if (world.audio) { world.audio.startMusic(); }
  };
  world.spawnEnemy = function (kind, x, y) { spawnEnemy(world, kind, x, y); };
  world.spawnShards = function (x, y, count) { spawnShards(world, x, y, count); };
  world.spawnPowerup = function (x, y, kind) { spawnPowerup(world, x, y, kind); };
  world.step = function step(dt, control) { stepWorld(world, dt, control || { ax: 0, ay: 0 }); };
  return world;
}

function freshState(random) {
  const stars = [];
  for (let i = 0; i < 110; i += 1) {
    stars.push({
      x: random() * FIELD.width, y: random() * FIELD.height,
      size: 0.6 + random() * 1.8, speed: 6 + random() * 26, twinkle: random() * Math.PI * 2,
    });
  }
  return {
    screen: SCREEN_TITLE,
    time: 0,
    score: 0,
    best: 0,
    combo: 0,
    comboTimer: 0,
    multiplier: 1,
    wave: 1,
    waveState: 'fight',
    waveClearTimer: 0,
    killsInWave: 0,
    waveQuota: WAVE.quota(1),
    lives: LIVES_START,
    shield: false,
    invulnerable: 0,
    power: { triple: 0, magnet: 0, slow: 0 },
    player: { x: PLAYER.startX, y: PLAYER.startY, fireTimer: 0.3, tilt: 0 },
    bullets: [],
    enemyBullets: [],
    enemies: [],
    shards: [],
    powerups: [],
    particles: [],
    popups: [],
    stars,
    shake: 0,
    flash: 0,
    spawnTimer: 0.8,
    kills: 0,
    shardsCollected: 0,
    shotsFired: 0,
    escapes: 0,
    deathCause: '',
    overStats: null,
    banner: '',
    bannerTimer: 0,
  };
}

function burst(world, x, y, color, count, speed) {
  const state = world.state;
  for (let i = 0; i < count; i += 1) {
    const angle = world.random() * Math.PI * 2;
    const power = (0.3 + world.random() * 0.7) * (speed || 260);
    state.particles.push({
      x, y, vx: Math.cos(angle) * power, vy: Math.sin(angle) * power,
      life: 0.45 + world.random() * 0.35, maxLife: 0.8, color, size: 2 + world.random() * 3,
    });
  }
  if (state.particles.length > 320) state.particles.splice(0, state.particles.length - 320);
}

function popup(world, x, y, text, color) {
  const state = world.state;
  state.popups.push({ x, y, text, color: color || '#f4f7ff', life: 1.1 });
  if (state.popups.length > 24) state.popups.shift();
}

function addCombo(world) {
  const state = world.state;
  state.combo += 1;
  state.comboTimer = COMBO.window;
  const level = 1 + Math.floor(state.combo / COMBO.perLevel);
  const next = Math.min(COMBO.maxMultiplier, level);
  if (next > state.multiplier) {
    state.multiplier = next;
    popup(world, state.player.x, state.player.y - 44, `COMBO x${next}!`, '#ffd94d');
    if (world.audio) world.audio.powerup();
  }
}

function addScore(world, base, x, y, danger) {
  const state = world.state;
  let points = Math.round(base * state.multiplier);
  if (danger) points = Math.round(points * (1 + DANGER.bonus));
  state.score += points;
  return points;
}

function spawnEnemy(world, kind, x, y) {
  const state = world.state;
  const def = ENEMIES[kind || 'ember'];
  const enemy = {
    kind: kind || 'ember', def,
    x: x === undefined ? 40 + world.random() * (FIELD.width - 80) : x,
    y: y === undefined ? -30 : y,
    hp: def.hp,
    radius: def.radius,
    speed: def.speed * WAVE.speedScale(state.wave) * (0.9 + world.random() * 0.2),
    phase: world.random() * Math.PI * 2,
    baseX: 0, shootTimer: 1.5 + world.random() * 1.5,
    sway: 40 + world.random() * 60,
  };
  enemy.baseX = enemy.x;
  state.enemies.push(enemy);
  return enemy;
}

function spawnShards(world, x, y, count) {
  const state = world.state;
  for (let i = 0; i < count; i += 1) {
    state.shards.push({
      x: x + (world.random() - 0.5) * 36, y: y + (world.random() - 0.5) * 20,
      vx: (world.random() - 0.5) * 90, vy: 30 + world.random() * 60,
      spin: world.random() * Math.PI * 2, spinSpeed: (world.random() - 0.5) * 6,
    });
  }
}

function spawnPowerup(world, x, y, kind) {
  const state = world.state;
  const kinds = Object.keys(POWERUPS);
  const chosen = kind || kinds[Math.floor(world.random() * kinds.length)];
  state.powerups.push({ kind: chosen, def: POWERUPS[chosen], x, y, vy: 85 });
}

function pickKind(world) {
  const state = world.state;
  const entries = Object.entries(ENEMIES)
    .filter(([, def]) => def.minWave <= state.wave)
    .map(([kind, def]) => ({ weight: def.weight, value: kind }));
  return pickWeighted(world.random, entries);
}

function killEnemy(world, enemy, index) {
  const state = world.state;
  state.enemies.splice(index, 1);
  const player = state.player;
  const distance = Math.hypot(enemy.x - player.x, enemy.y - player.y);
  const danger = distance < DANGER.radius;
  const points = addScore(world, enemy.def.score, enemy.x, enemy.y, danger);
  popup(world, enemy.x, enemy.y - 18, danger ? `CLOSE! +${points}` : `+${points}`, danger ? '#ff9f2e' : '#f4f7ff');
  addCombo(world);
  state.kills += 1;
  state.killsInWave += 1;
  burst(world, enemy.x, enemy.y, enemy.def.color, 14, 280);
  spawnShards(world, enemy.x, enemy.y, enemy.def.shards);
  if (world.audio) world.audio.explode();
  if (enemy.kind === 'splitter') {
    spawnEnemy(world, 'dart', enemy.x - 26, enemy.y);
    spawnEnemy(world, 'dart', enemy.x + 26, enemy.y);
  }
  if (world.random() < POWERUP_DROP_CHANCE) spawnPowerup(world, enemy.x, enemy.y);
  if (state.killsInWave >= state.waveQuota && state.waveState === 'fight') {
    state.waveState = 'clear';
    state.waveClearTimer = 2.4;
    const bonus = WAVE.clearBonus(state.wave);
    state.score += bonus;
    state.banner = `WAVE ${state.wave} CLEAR!  +${bonus}`;
    state.bannerTimer = 2.4;
    popup(world, FIELD.width / 2, 300, `WAVE BONUS +${bonus}`, '#4dff88');
    if (WAVE.extraLifeWaves.includes(state.wave) && state.lives < LIVES_MAX) {
      state.lives += 1;
      popup(world, FIELD.width / 2, 340, '+1 LIFE!', '#ff4d5e');
    }
    if (world.audio) world.audio.waveClear();
  }
}

function damagePlayer(world, cause) {
  const state = world.state;
  if (state.invulnerable > 0 || state.screen !== SCREEN_PLAY) return;
  if (state.shield) {
    state.shield = false;
    state.invulnerable = 1.2;
    state.enemyBullets.length = 0;
    popup(world, state.player.x, state.player.y - 44, 'SHIELD SAVED YOU!', '#7dffef');
    burst(world, state.player.x, state.player.y, '#7dffef', 18, 300);
    if (world.audio) world.audio.explode();
    return;
  }
  state.lives -= 1;
  state.combo = 0;
  state.multiplier = 1;
  state.comboTimer = 0;
  state.invulnerable = PLAYER.invulnerable;
  state.shake = 16;
  state.flash = 0.55;
  state.enemyBullets.length = 0;
  burst(world, state.player.x, state.player.y, '#ff4d5e', 26, 340);
  burst(world, state.player.x, state.player.y, '#ffd94d', 14, 220);
  if (world.audio) world.audio.hit();
  if (state.lives <= 0) {
    state.deathCause = cause;
    state.screen = SCREEN_OVER;
    state.overStats = {
      score: state.score, wave: state.wave, kills: state.kills,
      shards: state.shardsCollected, best: Math.max(state.best, state.score),
    };
    state.best = state.overStats.best;
    try { window.localStorage.setItem('star-harvest.best', String(state.best)); } catch { /* private mode */ }
    if (world.audio) { world.audio.stopMusic(); world.audio.gameOver(); }
  }
}

function stepWorld(world, dt, control) {
  const state = world.state;
  const step = dt || STEP;
  state.time += step;
  for (const star of state.stars) {
    star.y += star.speed * step;
    star.twinkle += step * 3;
    if (star.y > FIELD.height) { star.y = -2; star.x = world.random() * FIELD.width; }
  }
  updateParticles(world, step);
  updatePopups(world, step);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - step * 34);
  if (state.flash > 0) state.flash = Math.max(0, state.flash - step * 1.6);
  if (state.bannerTimer > 0) state.bannerTimer -= step;
  if (state.screen !== SCREEN_PLAY) return;

  const player = state.player;
  const slow = state.power.slow > 0 ? 0.55 : 1;
  if (state.power.triple > 0) state.power.triple -= step;
  if (state.power.magnet > 0) state.power.magnet -= step;
  if (state.power.slow > 0) state.power.slow -= step;
  if (state.invulnerable > 0) state.invulnerable -= step;
  if (state.comboTimer > 0) {
    state.comboTimer -= step;
    if (state.comboTimer <= 0) { state.combo = 0; state.multiplier = 1; }
  }

  // Steering: keys move the ship directly; the pointer glides it toward the cursor.
  let vx = 0;
  let vy = 0;
  if (control.usePointer) {
    const dx = control.px - player.x;
    const dy = control.py - player.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 6) {
      const speed = Math.min(PLAYER.speed, distance * 6);
      vx = (dx / distance) * speed;
      vy = (dy / distance) * speed;
    }
  } else {
    vx = (control.ax || 0) * PLAYER.speed;
    vy = (control.ay || 0) * PLAYER.speed;
    if (vx !== 0 && vy !== 0) { vx *= 0.7071; vy *= 0.7071; }
  }
  player.x = Math.min(FIELD.width - 26, Math.max(26, player.x + vx * step));
  player.y = Math.min(FIELD.height - 26, Math.max(92, player.y + vy * step));
  player.tilt = Math.max(-0.3, Math.min(0.3, vx * 0.0006));

  // Auto-fire: the ship always shoots, so the player's job is position, not mashing.
  player.fireTimer -= step;
  if (player.fireTimer <= 0) {
    player.fireTimer = PLAYER.fireInterval;
    state.shotsFired += 1;
    const triple = state.power.triple > 0;
    const shots = triple ? [-0.16, 0, 0.16] : [0];
    for (const angle of shots) {
      state.bullets.push({
        x: player.x, y: player.y - 22, vx: Math.sin(angle) * PLAYER.bulletSpeed, vy: -Math.cos(angle) * PLAYER.bulletSpeed,
      });
    }
    if (world.audio) world.audio.shoot();
  }

  // Spawning, faster and busier as the waves climb.
  if (state.waveState === 'fight') {
    state.spawnTimer -= step;
    if (state.spawnTimer <= 0) {
      spawnEnemy(world, pickKind(world));
      if (state.wave >= 4 && world.random() < 0.4) spawnEnemy(world, pickKind(world));
      state.spawnTimer = WAVE.spawnInterval(state.wave) * (0.75 + world.random() * 0.5);
    }
  } else {
    state.waveClearTimer -= step;
    if (state.waveClearTimer <= 0) {
      state.wave += 1;
      state.waveState = 'fight';
      state.killsInWave = 0;
      state.waveQuota = WAVE.quota(state.wave);
      state.banner = `WAVE ${state.wave}`;
      state.bannerTimer = 1.8;
      state.spawnTimer = 0.5;
    }
  }

  updateBullets(world, step);
  updateEnemies(world, step, slow);
  updateShards(world, step);
  updatePowerups(world, step);
  checkPlayerHits(world);
}

function updateParticles(world, step) {
  const state = world.state;
  for (let i = state.particles.length - 1; i >= 0; i -= 1) {
    const part = state.particles[i];
    part.life -= step;
    part.x += part.vx * step;
    part.y += part.vy * step;
    part.vx *= 0.98;
    part.vy *= 0.98;
    if (part.life <= 0) state.particles.splice(i, 1);
  }
}

function updatePopups(world, step) {
  const state = world.state;
  for (let i = state.popups.length - 1; i >= 0; i -= 1) {
    const pop = state.popups[i];
    pop.life -= step;
    pop.y -= 34 * step;
    if (pop.life <= 0) state.popups.splice(i, 1);
  }
}

function updateBullets(world, step) {
  const state = world.state;
  for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
    const bullet = state.bullets[i];
    bullet.x += bullet.vx * step;
    bullet.y += bullet.vy * step;
    if (bullet.y < -24 || bullet.x < -24 || bullet.x > FIELD.width + 24) { state.bullets.splice(i, 1); continue; }
    for (let j = state.enemies.length - 1; j >= 0; j -= 1) {
      const enemy = state.enemies[j];
      const dx = bullet.x - enemy.x;
      const dy = bullet.y - enemy.y;
      const reach = enemy.radius + BULLET.radius;
      if (dx * dx + dy * dy < reach * reach) {
        state.bullets.splice(i, 1);
        enemy.hp -= BULLET.damage;
        burst(world, bullet.x, bullet.y, '#4fc3f7', 3, 120);
        if (enemy.hp <= 0) killEnemy(world, enemy, j);
        break;
      }
    }
  }
  for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
    const bullet = state.enemyBullets[i];
    bullet.x += bullet.vx * step;
    bullet.y += bullet.vy * step;
    if (bullet.y > FIELD.height + 20 || bullet.x < -20 || bullet.x > FIELD.width + 20) state.enemyBullets.splice(i, 1);
  }
}

function updateEnemies(world, step, slow) {
  const state = world.state;
  const player = state.player;
  for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
    const enemy = state.enemies[i];
    enemy.phase += step * 2;
    const speed = enemy.speed * slow;
    if (enemy.kind === 'dart' || enemy.kind === 'weaver') {
      enemy.y += speed * step;
      enemy.x = enemy.baseX + Math.sin(enemy.phase) * enemy.sway;
    } else if (enemy.kind === 'hunter') {
      const dx = player.x - enemy.x;
      const dy = player.y - enemy.y;
      const distance = Math.hypot(dx, dy) || 1;
      enemy.x += (dx / distance) * speed * step;
      enemy.y += (dy / distance) * speed * step;
      enemy.shootTimer -= step;
      if (enemy.shootTimer <= 0 && enemy.y > 40 && enemy.y < FIELD.height - 100) {
        enemy.shootTimer = 2.6;
        const bulletSpeed = ENEMY_BULLET.speed * slow;
        state.enemyBullets.push({
          x: enemy.x, y: enemy.y + enemy.radius,
          vx: (dx / distance) * bulletSpeed, vy: (dy / distance) * bulletSpeed,
        });
      }
    } else {
      enemy.y += speed * step;
      enemy.x = enemy.baseX + Math.sin(enemy.phase * 0.6) * 14;
    }
    enemy.x = Math.min(FIELD.width - 10, Math.max(10, enemy.x));
    if (enemy.y > FIELD.height + 40) {
      state.enemies.splice(i, 1);
      state.escapes += 1;
    }
  }
}

function updateShards(world, step) {
  const state = world.state;
  const player = state.player;
  const magnet = state.power.magnet > 0;
  for (let i = state.shards.length - 1; i >= 0; i -= 1) {
    const shard = state.shards[i];
    const dx = player.x - shard.x;
    const dy = player.y - shard.y;
    const distance = Math.hypot(dx, dy);
    const pullRadius = magnet ? SHARD.magnetRadius : SHARD.pullRadius;
    if (distance < pullRadius && distance > 1) {
      const pull = magnet ? 520 : 260;
      shard.vx += (dx / distance) * pull * step;
      shard.vy += (dy / distance) * pull * step;
    }
    shard.x += shard.vx * step;
    shard.y += shard.vy * step;
    shard.vy = Math.min(shard.vy + 12 * step, SHARD.fallSpeed + 60);
    shard.spin += shard.spinSpeed * step;
    if (distance < SHARD.collectRadius + SHARD.radius) {
      state.shards.splice(i, 1);
      state.shardsCollected += 1;
      addCombo(world);
      const points = SHARD.value * state.multiplier;
      state.score += points;
      burst(world, shard.x, shard.y, '#ffd94d', 5, 140);
      if (world.audio) world.audio.pickup(state.combo);
      continue;
    }
    if (shard.y > FIELD.height + 20) state.shards.splice(i, 1);
  }
}

function updatePowerups(world, step) {
  const state = world.state;
  const player = state.player;
  for (let i = state.powerups.length - 1; i >= 0; i -= 1) {
    const powerup = state.powerups[i];
    powerup.y += powerup.vy * step;
    const dx = player.x - powerup.x;
    const dy = player.y - powerup.y;
    if (dx * dx + dy * dy < 34 * 34) {
      state.powerups.splice(i, 1);
      const def = powerup.def;
      if (powerup.kind === 'shield') {
        state.shield = true;
        popup(world, player.x, player.y - 44, 'SHIELD UP!', def.color);
      } else {
        state.power[powerup.kind] = def.seconds;
        popup(world, player.x, player.y - 44, def.label + '!', def.color);
      }
      burst(world, powerup.x, powerup.y, def.color, 10, 180);
      if (world.audio) world.audio.powerup();
      continue;
    }
    if (powerup.y > FIELD.height + 20) state.powerups.splice(i, 1);
  }
}

function checkPlayerHits(world) {
  const state = world.state;
  if (state.invulnerable > 0) return;
  const player = state.player;
  for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
    const enemy = state.enemies[i];
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const reach = enemy.radius + PLAYER.radius - 4;
    if (dx * dx + dy * dy < reach * reach) {
      state.enemies.splice(i, 1);
      burst(world, enemy.x, enemy.y, enemy.def.color, 12, 260);
      damagePlayer(world, `HIT BY ${enemy.def.label.toUpperCase()}!`);
      return;
    }
  }
  for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
    const bullet = state.enemyBullets[i];
    const dx = player.x - bullet.x;
    const dy = player.y - bullet.y;
    const reach = ENEMY_BULLET.radius + PLAYER.radius - 4;
    if (dx * dx + dy * dy < reach * reach) {
      state.enemyBullets.splice(i, 1);
      damagePlayer(world, 'HIT BY A VOID ORB!');
    }
  }
}

// Re-exported for the screenshot stager and the playtest harness.
export { randomInt };
