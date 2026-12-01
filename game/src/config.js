// VOIDBREAK tuning: every number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to
// the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

// The planet sits dead centre. The ship orbits it; enemies spiral in from
// the edges and must never touch it.
export const PLANET = { x: 640, y: 360, radius: 80, coreRadius: 38 };

export const ORBIT = { radius: 176, speed: 1.15 };

export const SHIP = {
  size: 18,
  fireCooldown: 0.22,
  boltSpeed: 640,
  boltLength: 26,
  // One press fires a 3-bolt fan: the middle bolt on the nose, two more
  // fanned out, so timing the orbit pays instead of demanding a perfect
  // bearing every shot.
  spread: 0.13,
  invulnerable: 2.0,
  respawnDelay: 0.9,
};

export const BOLT = { radius: 5, life: 1.4 };

export const LIVES = 3;

// An enemy that gets this close to the planet's centre has breached it.
export const BREACH_RADIUS = PLANET.radius + 10;

// A kill closer than this to the planet pays double: risk pays.
export const POINT_BLANK_RADIUS = 300;

// A graze is an enemy passing this close to the ship without touching it.
export const GRAZE_RADIUS = 52;

export const ENEMY = {
  drifter: { radius: 15, hp: 1, radialSpeed: 42, spin: 0.22, points: 100 },
  weaver: { radius: 14, hp: 1, radialSpeed: 58, spin: 0.55, wobble: 0.9, points: 150 },
  hunter: { radius: 18, hp: 2, radialSpeed: 78, spin: 0.12, points: 250 },
  splitter: { radius: 20, hp: 1, radialSpeed: 40, spin: 0.18, points: 200 },
};

export const WAVE = {
  baseCount: 3,
  perWave: 3,
  spawnInterval: 0.85,
  intervalScale: 0.93,
  minInterval: 0.30,
  names: ['FIRST CONTACT', 'DRIFT LINE', 'SWARM RING', 'WEAVER TIDE', 'VOID STORM'],
};

export const COMBO = { window: 2.5, step: 0.1, max: 10 };

export const STEP = 1 / 60;

export const BEST_KEY = 'voidbreak.best';

export const COLOURS = {
  space: '#070312',
  spaceEdge: '#12082e',
  star: '#cfe8ff',
  planet: '#19e3c2',
  planetCore: '#0b8f7d',
  planetGlow: '#19e3c2',
  orbitRing: 'rgba(25, 227, 194, 0.28)',
  ship: '#ffb020',
  shipGlow: '#ffcf5e',
  bolt: '#ffe9a3',
  drifter: '#ff3d81',
  weaver: '#c44dff',
  hunter: '#ff5a2a',
  splitter: '#ff2e63',
  enemyCore: '#ffffff',
  threatRing: '#ffffff',
  text: '#f4f7ff',
  dimText: '#9fb2d8',
  danger: '#ff4d5e',
  gold: '#ffd34d',
  popup: '#ffe9a3',
};
