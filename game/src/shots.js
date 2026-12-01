// Screenshot staging: ?shot=start|play|action|end with &seed=N paints one
// fixed scene instead of running the loop, twice, then sets
// window.__shotReady so a screenshot tool knows the frame is settled.
// Every scene is built from the same world code the player plays, with a
// fixed seed, so each shot is a real render of the game, never a mock-up.

import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE, startGame, stepWorld } from './world.js';
import { fireBolt, fireSpread, shipPosition } from './player.js';
import { spawnEdgeEnemy, spawnRing } from './enemies.js';
import { PLANET } from './config.js';

function simulate(world, seconds) {
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(world, 1 / 60);
    world.events.length = 0;
  }
}

export function stageShot(name, world) {
  if (name === 'start') {
    world.screen = SCREEN_TITLE;
    world.best = 12400;
    return { screen: SCREEN_TITLE, best: world.best };
  }
  if (name === 'end') {
    startGame(world);
    world.score = 18450;
    world.kills = 73;
    world.wave = 6;
    world.lives = 0;
    world.lastDeath = 'BREACH: drone hit the core';
    world.deathReason = world.lastDeath;
    world.best = 18450;
    world.screen = SCREEN_OVER;
    return { screen: SCREEN_OVER, best: world.best };
  }
  if (name === 'play') {
    startGame(world);
    // Wave 1, a few seconds in: the rule visible at a glance, banner still up.
    simulate(world, 2.4);
    // Pull the first wave in close and spread it across bearings that are
    // actually on screen, so several enemies are visible at once.
    const bearings = [-2.8, -2.2, -0.6, 0.3, 2.6];
    world.enemies.forEach((e, i) => {
      e.radius = 380 + (i % 4) * 30;
      e.angle = bearings[i % bearings.length];
    });
    world.waveBannerText = 'WAVE 1 - FIRST CONTACT';
    world.waveBanner = 1.8;
    return { screen: SCREEN_PLAY, best: world.best };
  }
  if (name === 'burst') {
    // High-intensity frame: wave 4, a kill bursting, a graze, a big combo.
    startGame(world);
    simulate(world, 1.0);
    world.enemies = [];
    world.spawnQueue = [];
    world.wave = 4;
    const ring = spawnRing(10, 4, world.rng);
    world.enemies.push(...ring);
    world.enemies.push(spawnEdgeEnemy('hunter', 4, world.rng));
    world.enemies.push(spawnEdgeEnemy('hunter', 4, world.rng));
    world.enemies.push(spawnEdgeEnemy('weaver', 4, world.rng));
    world.enemies.push(spawnEdgeEnemy('weaver', 4, world.rng));
    world.enemies.forEach((e, i) => {
      e.radius = 380 + (i % 5) * 26;
    });
    const near = world.enemies[0];
    near.radius = 240;
    near.angle = world.player.angle + 0.3;
    const near2 = world.enemies[1];
    near2.radius = 280;
    near2.angle = world.player.angle - 0.6;
    simulate(world, 0.3);
    // A full 3-bolt fan, as a real press fires it.
    world.bolts.push(...fireSpread(world.player));
    simulate(world, 0.1);
    // Drop any popups the simulation itself raised, so the two staged
    // callouts below never print on top of each other.
    world.popups.length = 0;
    // A kill bursting right where the bolt lands.
    const ship = shipPosition(world.player);
    for (let i = 0; i < 18; i += 1) {
      const a = world.rng.range(0, Math.PI * 2);
      const v = world.rng.range(60, 260);
      world.particles.push({
        x: ship.x + 150, y: ship.y - 60,
        vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 0.55, maxLife: 0.7, size: world.rng.range(2, 5), colour: '#ff3d81',
      });
    }
    world.score = 12100;
    world.kills = 48;
    world.combo = 9;
    world.comboTimer = 2.2;
    world.waveBannerText = 'WAVE 4 - WEAVER TIDE';
    world.waveBanner = 1.4;
    world.popups.push({
      x: ship.x + 150, y: ship.y - 90,
      text: 'POINT BLANK x2  +500', colour: '#ffd34d', life: 0.9, maxLife: 1.1,
    });
    // Fixed patch of empty sky, upper-left: never on top of the planet.
    world.popups.push({
      x: 300, y: 210,
      text: 'GRAZE +25', colour: '#19e3c2', life: 0.9, maxLife: 1.1,
    });
    return { screen: SCREEN_PLAY, best: world.best };
  }
  // action: wave 3, mid-fight, with a POINT BLANK popup and a combo live.
  startGame(world);
  simulate(world, 1.0);
  // Jump to wave 3 the way the game does: clear the field, open the ring.
  world.enemies = [];
  world.spawnQueue = [];
  world.wave = 3;
  const ring = spawnRing(9, 3, world.rng);
  world.enemies.push(...ring);
  world.enemies.push(spawnEdgeEnemy('hunter', 3, world.rng));
  world.enemies.push(spawnEdgeEnemy('weaver', 3, world.rng));
  world.enemies.push(spawnEdgeEnemy('weaver', 3, world.rng));
  // Pull the ring in close so the frame is full of threats, not empty space.
  world.enemies.forEach((e, i) => {
    if (e.radius > 500) e.radius = 390 + (i % 5) * 24;
  });
  world.enemies.push(spawnEdgeEnemy('weaver', 3, world.rng));
  // Pull two enemies close to the planet so the threat ring shows, and put
  // one on the ship's bearing for a point-blank frame.
  const near = world.enemies[0];
  near.radius = 250;
  near.angle = world.player.angle;
  const near2 = world.enemies[1];
  near2.radius = 290;
  near2.angle = world.player.angle + 0.5;
  simulate(world, 0.35);
  // Fire a bolt now so the frame has a live shot and muzzle flash.
  const bolt = fireBolt(world.player);
  if (bolt) world.bolts.push(bolt);
  simulate(world, 0.12);
  world.score = 7400;
  world.kills = 31;
  world.combo = 6;
  world.comboTimer = 2.0;
  world.waveBannerText = 'WAVE 3 - SWARM RING';
  world.waveBanner = 1.6;
  // A POINT BLANK popup, as awardKill would leave it.
  const ship = shipPosition(world.player);
  world.popups.push({
    x: ship.x + 120, y: ship.y - 90,
    text: 'POINT BLANK x2  +500', colour: '#ffd34d', life: 0.9, maxLife: 1.1,
  });
  world.popups.push({
    x: PLANET.x - 180, y: PLANET.y + 150,
    text: '+250', colour: '#ffe9a3', life: 0.7, maxLife: 1.1,
  });
  return { screen: SCREEN_PLAY, best: world.best };
}
