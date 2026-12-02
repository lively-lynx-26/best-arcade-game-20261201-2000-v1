// STAR HARVEST — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it
// to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const PLAYER = {
  radius: 18,
  speed: 430,
  fireInterval: 0.14,
  bulletSpeed: 860,
  invulnerable: 2.0,
  startX: 640,
  startY: 580,
};

export const LIVES_START = 3;
export const LIVES_MAX = 5;

/** Star shards: what a killed enemy bursts into and what the player harvests. */
export const SHARD = {
  value: 25,
  radius: 11,
  fallSpeed: 70,
  magnetRadius: 190,
  collectRadius: 30,
  pullRadius: 80,
};

/** Combo: each shard or kill adds one; the meter drains after COMBO_WINDOW seconds. */
export const COMBO = {
  window: 3.0,
  perLevel: 8,
  maxMultiplier: 5,
};

/** A kill close to the ship pays a danger bonus on top of its score. */
export const DANGER = { radius: 130, bonus: 0.5 };

export const BULLET = { radius: 6, damage: 1 };

export const ENEMY_BULLET = { radius: 7, speed: 190 };

/** One entry per enemy kind: shape, toughness, speed, score and shards. */
export const ENEMIES = {
  ember: {
    label: 'Ember', shape: 'hex', radius: 16, hp: 1, speed: 95, score: 10, shards: 1,
    color: '#ff9f2e', dark: '#b35c00', minWave: 1, weight: 10,
  },
  dart: {
    label: 'Dart', shape: 'tri', radius: 12, hp: 1, speed: 210, score: 20, shards: 1,
    color: '#ff4fd8', dark: '#a1007a', minWave: 1, weight: 6,
  },
  weaver: {
    label: 'Weaver', shape: 'diamond', radius: 18, hp: 2, speed: 95, score: 30, shards: 2,
    color: '#4dff88', dark: '#0a8a3a', minWave: 2, weight: 5,
  },
  splitter: {
    label: 'Splitter', shape: 'hex', radius: 23, hp: 2, speed: 62, score: 40, shards: 2,
    color: '#b46bff', dark: '#5b1fb0', minWave: 2, weight: 4,
  },
  hunter: {
    label: 'Hunter', shape: 'spike', radius: 18, hp: 3, speed: 135, score: 60, shards: 3,
    color: '#ff3b3b', dark: '#8f0000', minWave: 3, weight: 3, shoots: true,
  },
};

/** Power-ups: what they do, how long they last, their colour and glyph. */
export const POWERUPS = {
  triple: { label: 'TRIPLE SHOT', seconds: 12, color: '#4fc3f7', glyph: 'T' },
  shield: { label: 'SHIELD', seconds: 0, color: '#7dffef', glyph: 'S' },
  magnet: { label: 'STAR MAGNET', seconds: 10, color: '#ffd94d', glyph: 'M' },
  slow: { label: 'SLOW TIME', seconds: 6, color: '#c9a7ff', glyph: 'Z' },
};

export const POWERUP_DROP_CHANCE = 0.12;

/** Waves: kills needed to clear, and how spawn pace grows. */
export const WAVE = {
  quota: (wave) => 8 + wave * 5,
  spawnInterval: (wave) => Math.max(0.26, 0.95 * Math.pow(0.9, wave - 1)),
  speedScale: (wave) => 1 + (wave - 1) * 0.07,
  clearBonus: (wave) => 250 * wave,
  extraLifeWaves: [3, 6, 9],
};

export const PALETTE = {
  backdrop: '#070b1d',
  deep: '#0b1030',
  nebulaA: '#1b2a6b',
  nebulaB: '#3d1b5e',
  nebulaC: '#0e3a4a',
  panel: 'rgba(8, 12, 32, 0.72)',
  panelEdge: '#2a3a6e',
  text: '#f4f7ff',
  muted: '#9aa7d6',
  gold: '#ffd94d',
  cyan: '#4fc3f7',
  danger: '#ff4d5e',
  green: '#4dff88',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'star-harvest.best';
