// The painter: everything on the canvas, one draw per frame. Neon void look:
// deep indigo field, a glowing teal planet, an amber ship on a visible orbit
// ring, hot-magenta enemies. The enemy nearest the planet wears a pulsing
// white warning ring, so the eye always lands on the danger that matters.

import { COLOURS, FIELD, ORBIT, PLANET, SHIP } from './config.js';
import { enemyPosition } from './enemies.js';
import { shipPosition } from './player.js';
import { nearestThreat, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { drawGameOver, drawHud, drawPaused, drawPlanetLabel, drawTitle } from './hud.js';

const ENEMY_COLOURS = {
  drifter: COLOURS.drifter,
  weaver: COLOURS.weaver,
  hunter: COLOURS.hunter,
  splitter: COLOURS.splitter,
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }
  resize();
  window.addEventListener('resize', resize);

  function drawBackground(world) {
    const g = ctx.createRadialGradient(
      FIELD.width / 2, FIELD.height / 2, 60,
      FIELD.width / 2, FIELD.height / 2, 720,
    );
    g.addColorStop(0, '#1a0b3d');
    g.addColorStop(0.55, COLOURS.spaceEdge);
    g.addColorStop(1, COLOURS.space);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of world.starfield) {
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(star.twinkle));
      ctx.globalAlpha = tw;
      ctx.fillStyle = COLOURS.star;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawPlanet(world, showLabel) {
    const pulse = 1 + 0.05 * Math.sin(world.time * 2.4);
    const glow = ctx.createRadialGradient(
      PLANET.x, PLANET.y, PLANET.coreRadius * 0.4,
      PLANET.x, PLANET.y, PLANET.radius * 2.1,
    );
    glow.addColorStop(0, 'rgba(25, 227, 194, 0.45)');
    glow.addColorStop(0.5, 'rgba(25, 227, 194, 0.12)');
    glow.addColorStop(1, 'rgba(25, 227, 194, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(PLANET.x, PLANET.y, PLANET.radius * 2.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLOURS.planet;
    ctx.beginPath();
    ctx.arc(PLANET.x, PLANET.y, PLANET.radius * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = COLOURS.planetCore;
    ctx.beginPath();
    ctx.arc(PLANET.x, PLANET.y, PLANET.coreRadius * pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(244, 247, 255, 0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(PLANET.x, PLANET.y, PLANET.radius * pulse - 6, 0, Math.PI * 2);
    ctx.stroke();

    // Core ring: the orbit the ship rides.
    ctx.strokeStyle = COLOURS.orbitRing;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(PLANET.x, PLANET.y, ORBIT.radius, 0, Math.PI * 2);
    ctx.stroke();

    if (showLabel) drawPlanetLabel(ctx);
  }

  function drawShip(world) {
    const player = world.player;
    if (!player.alive) return;
    if (player.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0) return;
    const pos = shipPosition(player);
    const aim = Math.atan2(pos.y - PLANET.y, pos.x - PLANET.x);
    ctx.save();
    ctx.translate(pos.x, pos.y);
    ctx.rotate(aim + Math.PI / 2);
    if (player.fireFlash > 0) {
      ctx.fillStyle = 'rgba(255, 207, 94, 0.5)';
      ctx.beginPath();
      ctx.arc(0, 0, SHIP.size + 12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = COLOURS.ship;
    ctx.strokeStyle = COLOURS.shipGlow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -SHIP.size - 6);
    ctx.lineTo(SHIP.size * 0.75, SHIP.size * 0.7);
    ctx.lineTo(0, SHIP.size * 0.3);
    ctx.lineTo(-SHIP.size * 0.75, SHIP.size * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff3c4';
    ctx.beginPath();
    ctx.arc(0, -2, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBolts(world) {
    ctx.strokeStyle = COLOURS.bolt;
    ctx.lineCap = 'round';
    for (const bolt of world.bolts) {
      const len = Math.hypot(bolt.vx, bolt.vy) || 1;
      const nx = bolt.vx / len;
      const ny = bolt.vy / len;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(bolt.x - nx * 34, bolt.y - ny * 34);
      ctx.lineTo(bolt.x, bolt.y);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(bolt.x, bolt.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawEnemies(world) {
    const threat = nearestThreat(world);
    for (const enemy of world.enemies) {
      const pos = enemyPosition(enemy, world.time);
      const colour = ENEMY_COLOURS[enemy.kind] || COLOURS.drifter;
      const flash = enemy.flash > 0;
      // Nearest threat: pulsing white ring, impossible to miss.
      if (enemy === threat) {
        const pulse = 1 + 0.18 * Math.sin(world.time * 8);
        ctx.strokeStyle = COLOURS.threatRing;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, (enemy.size + 10) * pulse, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(enemy.angle * 0.6);
      ctx.fillStyle = flash ? '#ffffff' : colour;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 1.5;
      const s = enemy.size;
      if (enemy.kind === 'weaver') {
        // Diamond.
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.8, 0);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.8, 0);
        ctx.closePath();
      } else if (enemy.kind === 'hunter') {
        // Arrowhead, nose toward the planet.
        ctx.beginPath();
        ctx.moveTo(-s, -s * 0.7);
        ctx.lineTo(s, 0);
        ctx.lineTo(-s, s * 0.7);
        ctx.lineTo(-s * 0.45, 0);
        ctx.closePath();
      } else if (enemy.kind === 'splitter') {
        // Hexagon.
        ctx.beginPath();
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * Math.PI * 2;
          const px = Math.cos(a) * s;
          const py = Math.sin(a) * s;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      } else {
        // Drifter: spiked circle.
        ctx.beginPath();
        for (let i = 0; i < 8; i += 1) {
          const a = (i / 8) * Math.PI * 2;
          const r = i % 2 === 0 ? s : s * 0.62;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = COLOURS.enemyCore;
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(3, s * 0.28), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Hunter health: a second hit leaves a crack ring.
      if (enemy.maxHp > 1 && enemy.hp < enemy.maxHp) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, enemy.size + 4, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  function drawParticles(world) {
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.colour;
      ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  function draw(state, screen, best) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = COLOURS.space;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    if (state.shake > 0) {
      const mag = state.shake * 14;
      ctx.translate((Math.sin(state.time * 61) * mag), (Math.cos(state.time * 53) * mag));
    }
    drawBackground(state);
    // Title and game-over screens hide the planet label: it would collide
    // with the text printed over the planet.
    drawPlanet(state, screen !== SCREEN_TITLE && screen !== SCREEN_OVER);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER) {
      drawEnemies(state);
      drawBolts(state);
      // The ship rests on game over: it is gone, only the field is left.
      if (screen !== SCREEN_OVER) drawShip(state);
      drawParticles(state);
    }
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) {
      drawHud(ctx, state);
    }
    if (state.flash > 0) {
      ctx.fillStyle = 'rgba(255, 77, 94, ' + (state.flash * 0.55).toFixed(3) + ')';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    }
    if (screen === SCREEN_TITLE) drawTitle(ctx, state);
    else if (screen === SCREEN_PAUSED) drawPaused(ctx);
    else if (screen === SCREEN_OVER) drawGameOver(ctx, state);
  }

  return { draw, resize };
}
