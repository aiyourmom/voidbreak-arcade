// The player: one ship on a fixed orbit around the planet. It never steers
// with keys - it auto-orbits, always nose-out - so the whole game is timing:
// fire when the orbit lines the bolt up with an incoming enemy. A bolt flies
// straight out from the ship along the orbit's radius.

import { ORBIT, PLANET, SHIP } from './config.js';

export function createPlayer() {
  return {
    angle: -Math.PI / 2,
    cooldown: 0,
    invulnerable: 0,
    alive: true,
    respawnTimer: 0,
    fireFlash: 0,
  };
}

export function shipPosition(player) {
  return {
    x: PLANET.x + Math.cos(player.angle) * ORBIT.radius,
    y: PLANET.y + Math.sin(player.angle) * ORBIT.radius,
  };
}

// The ship's nose points away from the planet, along the orbit radius.
export function shipAim(player) {
  return { x: Math.cos(player.angle), y: Math.sin(player.angle) };
}

export function stepPlayer(player, dt) {
  player.angle += ORBIT.speed * dt;
  if (player.cooldown > 0) player.cooldown -= dt;
  if (player.invulnerable > 0) player.invulnerable -= dt;
  if (player.fireFlash > 0) player.fireFlash -= dt;
  if (!player.alive) {
    player.respawnTimer -= dt;
    if (player.respawnTimer <= 0) {
      player.alive = true;
      player.invulnerable = SHIP.invulnerable;
    }
  }
}

export function canFire(player) {
  return player.alive && player.cooldown <= 0;
}

// Fire a bolt from the ship's nose. Returns the bolt, or null on cooldown.
export function fireBolt(player) {
  if (!canFire(player)) return null;
  player.cooldown = SHIP.fireCooldown;
  player.fireFlash = 0.08;
  const pos = shipPosition(player);
  const aim = shipAim(player);
  return {
    x: pos.x + aim.x * (SHIP.size + 6),
    y: pos.y + aim.y * (SHIP.size + 6),
    vx: aim.x * SHIP.boltSpeed,
    vy: aim.y * SHIP.boltSpeed,
    life: 1.4,
    dead: false,
  };
}

// Fire the full fan: one bolt on the nose and one fanned out each side.
// Returns the bolts (empty when on cooldown).
export function fireSpread(player) {
  if (!canFire(player)) return [];
  const bolts = [];
  const pos = shipPosition(player);
  for (const offset of [-SHIP.spread, 0, SHIP.spread]) {
    const a = player.angle + offset;
    const ax = Math.cos(a);
    const ay = Math.sin(a);
    bolts.push({
      x: pos.x + ax * (SHIP.size + 6),
      y: pos.y + ay * (SHIP.size + 6),
      vx: ax * SHIP.boltSpeed,
      vy: ay * SHIP.boltSpeed,
      life: 1.4,
      dead: false,
    });
  }
  player.cooldown = SHIP.fireCooldown;
  player.fireFlash = 0.08;
  return bolts;
}

export function killPlayer(player) {
  player.alive = false;
  player.respawnTimer = SHIP.respawnDelay;
  player.cooldown = 0;
}
