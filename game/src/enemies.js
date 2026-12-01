// Enemy kinds and how each wave is built. Every enemy is a point in polar
// coordinates around the planet: it spirals inward (radius falls, angle
// drifts) until it is shot or it breaches the core. Patterns are readable:
// a wave announces its shape in its banner, then spawns it.

import { ENEMY, FIELD, PLANET, WAVE } from './config.js';

export const KIND_DRIFTER = 'drifter';
export const KIND_WEAVER = 'weaver';
export const KIND_HUNTER = 'hunter';
export const KIND_SPLITTER = 'splitter';

const SPAWN_RADIUS = 560;

export function waveName(wave) {
  const names = WAVE.names;
  if (wave <= names.length) return names[wave - 1];
  return 'VOID STORM ' + (wave - names.length + 1);
}

export function waveSize(wave) {
  return WAVE.baseCount + WAVE.perWave * wave;
}

// Pick the mix for a wave: drifters first, weavers from wave 2, hunters
// from wave 3, splitters from wave 4. Later waves skew harder.
export function waveMix(wave, rng) {
  const count = waveSize(wave);
  const kinds = [];
  for (let i = 0; i < count; i += 1) {
    const roll = rng.next();
    let kind = KIND_DRIFTER;
    if (wave >= 4 && roll < 0.14) kind = KIND_SPLITTER;
    else if (wave >= 3 && roll < 0.38) kind = KIND_HUNTER;
    else if (wave >= 2 && roll < 0.62) kind = KIND_WEAVER;
    kinds.push(kind);
  }
  return kinds;
}

export function makeEnemy(kind, angle, radius, wave, rng) {
  const spec = ENEMY[kind];
  // Wave 1 drifts in gently so a new player learns the timing; later waves
  // close in faster.
  const speedBoost = 0.8 * Math.pow(1.08, wave - 1);
  return {
    kind,
    angle,
    radius,
    spin: spec.spin * (rng.next() < 0.5 ? -1 : 1),
    radialSpeed: spec.radialSpeed * speedBoost * rng.range(0.9, 1.15),
    wobblePhase: rng.range(0, Math.PI * 2),
    wobble: spec.wobble ?? 0,
    hp: spec.hp,
    maxHp: spec.hp,
    points: spec.points,
    size: spec.radius,
    grazed: false,
    flash: 0,
    dead: false,
  };
}

// Spawn one enemy at the edge, at a random bearing.
export function spawnEdgeEnemy(kind, wave, rng) {
  const angle = rng.range(0, Math.PI * 2);
  return makeEnemy(kind, angle, SPAWN_RADIUS, wave, rng);
}

// Spawn a ring of drifters, evenly spaced, all at once: the wave 3 signature.
export function spawnRing(count, wave, rng) {
  const out = [];
  const offset = rng.range(0, Math.PI * 2);
  for (let i = 0; i < count; i += 1) {
    const angle = offset + (i / count) * Math.PI * 2;
    out.push(makeEnemy(KIND_DRIFTER, angle, SPAWN_RADIUS, wave, rng));
  }
  return out;
}

// Spawn a line of weavers along one bearing, staggered in radius.
export function spawnLine(count, wave, rng) {
  const out = [];
  const angle = rng.range(0, Math.PI * 2);
  for (let i = 0; i < count; i += 1) {
    out.push(makeEnemy(KIND_WEAVER, angle, SPAWN_RADIUS + i * 46, wave, rng));
  }
  return out;
}

// Advance one enemy one step. Returns its screen position.
export function stepEnemy(enemy, dt, time) {
  enemy.angle += enemy.spin * dt;
  enemy.radius -= enemy.radialSpeed * dt;
  if (enemy.flash > 0) enemy.flash -= dt;
  const wobble = enemy.wobble * Math.sin(time * 2.2 + enemy.wobblePhase) * 26;
  const r = enemy.radius + wobble * 0.35;
  return {
    x: PLANET.x + Math.cos(enemy.angle) * r,
    y: PLANET.y + Math.sin(enemy.angle) * r,
  };
}

export function enemyPosition(enemy, time) {
  const wobble = enemy.wobble * Math.sin(time * 2.2 + enemy.wobblePhase) * 26;
  const r = enemy.radius + wobble * 0.35;
  return {
    x: PLANET.x + Math.cos(enemy.angle) * r,
    y: PLANET.y + Math.sin(enemy.angle) * r,
  };
}

// Screen position of a polar point around the planet.
export function polarToXY(angle, radius) {
  return {
    x: PLANET.x + Math.cos(angle) * radius,
    y: PLANET.y + Math.sin(angle) * radius,
  };
}

export function fieldContains(x, y) {
  return x > -80 && x < FIELD.width + 80 && y > -80 && y < FIELD.height + 80;
}
