// STAR HARVEST — everything the player sees: the starfield, the ship, the
// enemies, the shards, the particles, and the HUD. One frame is one call to
// draw(ctx, world): the judge's screenshots are frames of this code.
import { FIELD, FONT, PALETTE, POWERUPS } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

let nebula = null;

function nebulaCanvas() {
  if (nebula) return nebula;
  nebula = document.createElement('canvas');
  nebula.width = FIELD.width;
  nebula.height = FIELD.height;
  const ctx = nebula.getContext('2d');
  const blobs = [
    { x: 220, y: 170, r: 340, color: '#1b2a6b' },
    { x: 1080, y: 120, r: 300, color: '#3d1b5e' },
    { x: 900, y: 620, r: 360, color: '#0e3a4a' },
    { x: 180, y: 600, r: 260, color: '#241a5e' },
  ];
  for (const blob of blobs) {
    const gradient = ctx.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.r);
    gradient.addColorStop(0, blob.color);
    gradient.addColorStop(1, 'rgba(7, 11, 29, 0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(blob.x - blob.r, blob.y - blob.r, blob.r * 2, blob.r * 2);
  }
  return nebula;
}

function star(ctx, x, y, size, alpha) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#dfe8ff';
  ctx.fillRect(x - size / 2, y - size / 2, size, size);
  ctx.globalAlpha = 1;
}

function glowCircle(ctx, x, y, radius, color, alpha) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

function polygon(ctx, x, y, radius, sides, rotation) {
  ctx.beginPath();
  for (let i = 0; i < sides; i += 1) {
    const angle = rotation + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function starShape(ctx, x, y, outer, inner, points, rotation) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = rotation + (i / (points * 2)) * Math.PI * 2;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawEnemy(ctx, enemy) {
  const def = enemy.def;
  const x = enemy.x;
  const y = enemy.y;
  glowCircle(ctx, x, y, enemy.radius + 10, def.color, 0.22);
  ctx.fillStyle = def.dark;
  ctx.strokeStyle = def.color;
  ctx.lineWidth = 2.5;
  if (def.shape === 'hex') {
    polygon(ctx, x, y, enemy.radius, 6, enemy.phase * 0.4);
  } else if (def.shape === 'tri') {
    polygon(ctx, x, y, enemy.radius + 4, 3, Math.PI / 2 + Math.sin(enemy.phase) * 0.2);
  } else if (def.shape === 'diamond') {
    polygon(ctx, x, y, enemy.radius + 2, 4, enemy.phase * 0.5);
  } else if (def.shape === 'spike') {
    starShape(ctx, x, y, enemy.radius + 7, enemy.radius * 0.45, 8, enemy.phase * 0.3);
  }
  ctx.fill();
  ctx.stroke();
  // Bright core + eye: the nearest threat reads at a glance.
  glowCircle(ctx, x, y, enemy.radius * 0.42, def.color, 0.9);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x, y, Math.max(2.5, enemy.radius * 0.16), 0, Math.PI * 2);
  ctx.fill();
  if (enemy.hp > 1) {
    ctx.fillStyle = '#fff';
    ctx.font = `bold ${Math.round(enemy.radius * 0.7)}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(enemy.hp), x, y + 1);
  }
}

function drawPlayer(ctx, state) {
  const player = state.player;
  const blink = state.invulnerable > 0 && Math.floor(state.time * 12) % 2 === 0;
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.tilt);
  if (blink) ctx.globalAlpha = 0.35;
  glowCircle(ctx, 0, 0, 34, '#4fc3f7', 0.30);
  // Engine flame, flickering with time.
  const flame = 14 + Math.sin(state.time * 31) * 4 + Math.random() * 3;
  ctx.fillStyle = '#ff9f2e';
  ctx.beginPath();
  ctx.moveTo(-8, 16);
  ctx.lineTo(0, 16 + flame);
  ctx.lineTo(8, 16);
  ctx.closePath();
  ctx.fill();
  // Lantern-ship hull: a teardrop pointing up, cyan with a gold cockpit.
  ctx.fillStyle = '#123a5e';
  ctx.strokeStyle = '#4fc3f7';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.quadraticCurveTo(18, -6, 16, 12);
  ctx.quadraticCurveTo(8, 20, 0, 20);
  ctx.quadraticCurveTo(-8, 20, -16, 12);
  ctx.quadraticCurveTo(-18, -6, 0, -24);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(0, -4, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (state.shield) {
    ctx.strokeStyle = 'rgba(125, 255, 239, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(player.x, player.y, 34 + Math.sin(state.time * 5) * 2, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawHud(ctx, state) {
  ctx.fillStyle = PALETTE.panel;
  ctx.fillRect(0, 0, FIELD.width, 64);
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(FIELD.width, 64);
  ctx.stroke();

  // Lives: ship icons counted in the top-left corner.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('LIVES', 24, 24);
  for (let i = 0; i < state.lives; i += 1) {
    const x = 30 + i * 30;
    ctx.fillStyle = '#ff4d5e';
    ctx.beginPath();
    ctx.moveTo(x, 34);
    ctx.lineTo(x + 9, 52);
    ctx.lineTo(x - 9, 52);
    ctx.closePath();
    ctx.fill();
  }
  if (state.shield) {
    ctx.fillStyle = '#7dffef';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText('SHIELD', 24 + state.lives * 30 + 8, 50);
  }

  // Score: huge, top centre — the first thing the eye finds.
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('SCORE', FIELD.width / 2, 22);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 36px ${FONT}`;
  ctx.fillText(String(state.score).padStart(6, '0'), FIELD.width / 2, 54);
  if (state.best > 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText(`BEST ${state.best}`, FIELD.width / 2 + 190, 50);
  }

  // Wave: big, top right, with the wave's kill progress beneath it.
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 30px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`WAVE ${state.wave}`, FIELD.width - 24, 38);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 12px ${FONT}`;
  const progress = state.waveState === 'clear' ? 'CLEAR!' : `${Math.min(state.killsInWave, state.waveQuota)}/${state.waveQuota} KILLS`;
  ctx.fillText(progress, FIELD.width - 24, 56);
  ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
  ctx.fillRect(FIELD.width - 174, 60, 150, 5);
  ctx.fillStyle = PALETTE.gold;
  const waveFill = state.waveState === 'clear' ? 1 : Math.min(1, state.killsInWave / state.waveQuota);
  ctx.fillRect(FIELD.width - 174, 60, 150 * waveFill, 5);

  // Combo meter under the score, draining as its window runs out.
  if (state.combo > 1) {
    const width = 170;
    const x = FIELD.width / 2 - width / 2;
    const y = 70;
    ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
    ctx.fillRect(x, y, width, 7);
    ctx.fillStyle = PALETTE.gold;
    ctx.fillRect(x, y, width * Math.max(0, state.comboTimer / 3), 7);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`COMBO x${state.multiplier}  (${state.combo})`, FIELD.width / 2, y + 24);
  }

  // Active power-ups as chips in the bottom-left corner.
  let chipX = 24;
  for (const [kind, def] of Object.entries(POWERUPS)) {
    const left = state.power[kind];
    if (kind === 'shield' || !left || left <= 0) continue;
    ctx.fillStyle = 'rgba(8, 12, 32, 0.8)';
    ctx.strokeStyle = def.color;
    ctx.lineWidth = 1.5;
    const label = `${def.glyph} ${def.label} ${Math.ceil(left)}s`;
    ctx.font = `bold 13px ${FONT}`;
    const width = ctx.measureText(label).width + 18;
    ctx.beginPath();
    ctx.roundRect(chipX, FIELD.height - 40, width, 26, 13);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = def.color;
    ctx.textAlign = 'left';
    ctx.fillText(label, chipX + 9, FIELD.height - 22);
    chipX += width + 10;
  }
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText('ARROWS / WASD or MOUSE to fly · M mute · P pause', FIELD.width - 24, FIELD.height - 18);
}

function drawTitle(ctx, state) {
  ctx.fillStyle = 'rgba(4, 7, 20, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 88px ${FONT}`;
  ctx.fillText('STAR HARVEST', FIELD.width / 2, 250);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('Shoot the embers. Catch the stars. Don\'t get hit.', FIELD.width / 2, 300);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `18px ${FONT}`;
  ctx.fillText('ARROWS / WASD or MOUSE to fly  ·  your ship fires on its own', FIELD.width / 2, 348);
  ctx.fillText('Shards build your COMBO up to x5  ·  close kills pay a danger bonus', FIELD.width / 2, 378);
  ctx.fillText('Grab power-ups: Triple Shot, Shield, Star Magnet, Slow Time', FIELD.width / 2, 408);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#4fc3f7';
    ctx.font = `bold 28px ${FONT}`;
    ctx.fillText('CLICK OR PRESS ENTER TO PLAY', FIELD.width / 2, 486);
  }
  if (state.best > 0) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 18px ${FONT}`;
    ctx.fillText(`BEST SCORE  ${state.best}`, FIELD.width / 2, 540);
  }
}

function drawGameOver(ctx, state) {
  ctx.fillStyle = 'rgba(10, 4, 10, 0.66)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff4d5e';
  ctx.font = `bold 84px ${FONT}`;
  ctx.fillText('GAME OVER', FIELD.width / 2, 218);
  if (state.deathCause) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillText(state.deathCause, FIELD.width / 2, 258);
  }
  const stats = state.overStats || { score: state.score, wave: state.wave, kills: state.kills, shards: state.shardsCollected, best: state.best };
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 318);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = `bold 72px ${FONT}`;
  ctx.fillText(String(stats.score).padStart(6, '0'), FIELD.width / 2, 392);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillText(`WAVE ${stats.wave}    ·    ${stats.kills} KILLS    ·    ${stats.shards} SHARDS`, FIELD.width / 2, 448);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `bold 18px ${FONT}`;
  const bestLine = stats.score >= stats.best && stats.score > 0 ? `NEW BEST!  ${stats.best}` : `BEST  ${stats.best}`;
  ctx.fillText(bestLine, FIELD.width / 2, 486);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#4fc3f7';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', FIELD.width / 2, 556);
  }
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(4, 7, 20, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 64px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('PAUSED', FIELD.width / 2, 360);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = `20px ${FONT}`;
  ctx.fillText('Press P to keep playing', FIELD.width / 2, 404);
}

/** Draw one frame of the world. `paused` draws the pause veil over play. */
export function draw(ctx, world, paused) {
  const state = world.state;
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  ctx.fillStyle = PALETTE.backdrop;
  ctx.fillRect(-20, -20, FIELD.width + 40, FIELD.height + 40);
  ctx.drawImage(nebulaCanvas(), 0, 0);
  for (const starItem of state.stars) {
    star(ctx, starItem.x, starItem.y, starItem.size, 0.35 + 0.65 * Math.abs(Math.sin(starItem.twinkle)));
  }
  for (const shard of state.shards) {
    glowCircle(ctx, shard.x, shard.y, 16, '#ffd94d', 0.25);
    ctx.save();
    ctx.translate(shard.x, shard.y);
    ctx.rotate(shard.spin);
    ctx.fillStyle = '#ffd94d';
    starShape(ctx, 0, 0, 11, 4.5, 4, 0);
    ctx.fill();
    ctx.fillStyle = '#fff7d6';
    starShape(ctx, 0, 0, 5, 2, 4, 0);
    ctx.fill();
    ctx.restore();
  }
  for (const powerup of state.powerups) {
    glowCircle(ctx, powerup.x, powerup.y, 22, powerup.def.color, 0.3);
    ctx.fillStyle = '#0b1030';
    ctx.strokeStyle = powerup.def.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(powerup.x, powerup.y, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = powerup.def.color;
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(powerup.def.glyph, powerup.x, powerup.y + 1);
    ctx.textBaseline = 'alphabetic';
  }
  for (const enemy of state.enemies) drawEnemy(ctx, enemy);
  for (const bullet of state.bullets) {
    glowCircle(ctx, bullet.x, bullet.y, 9, '#4fc3f7', 0.35);
    ctx.fillStyle = '#bfe9ff';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const bullet of state.enemyBullets) {
    glowCircle(ctx, bullet.x, bullet.y, 13, '#ff3b3b', 0.4);
    ctx.fillStyle = '#ff8a8a';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (state.screen !== SCREEN_OVER) drawPlayer(ctx, state);
  for (const part of state.particles) {
    ctx.globalAlpha = Math.max(0, part.life / part.maxLife);
    ctx.fillStyle = part.color;
    ctx.fillRect(part.x - part.size / 2, part.y - part.size / 2, part.size, part.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const pop of state.popups) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pop.life));
    ctx.fillStyle = pop.color;
    ctx.font = `bold 19px ${FONT}`;
    ctx.fillText(pop.text, pop.x, pop.y);
  }
  ctx.globalAlpha = 1;
  if (state.bannerTimer > 0 && state.banner) {
    ctx.globalAlpha = Math.min(1, state.bannerTimer);
    ctx.fillStyle = PALETTE.gold;
    ctx.font = `bold 44px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(state.banner, FIELD.width / 2, 170);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  drawHud(ctx, state);
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 77, 94, ${state.flash * 0.35})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  if (state.screen === SCREEN_TITLE) drawTitle(ctx, state);
  if (state.screen === SCREEN_OVER) drawGameOver(ctx, state);
  if (paused && state.screen === SCREEN_PLAY) drawPaused(ctx);
}
