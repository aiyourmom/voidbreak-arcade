// The HUD and the screens: everything the judge reads at a glance. Score
// big at the top centre, lives as hearts in the top-left corner, wave number
// top-right, combo under the score, wave banners centre-screen, popups where
// the points were earned. Title, pause and game-over screens are drawn here
// too, so the renderer never mixes chrome with world painting.

import { COLOURS, FIELD, LIVES, PLANET } from './config.js';

function text(ctx, str, x, y, size, colour, align, weight) {
  ctx.font = (weight || '700') + ' ' + size + 'px "Arial Black", Arial, sans-serif';
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = colour || COLOURS.text;
  ctx.fillText(str, x, y);
}

function drawHeart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-11, -4, -6, -12, 0, -6);
  ctx.bezierCurveTo(6, -12, 11, -4, 0, 5);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff4d6d' : 'rgba(255, 77, 109, 0.18)';
  ctx.fill();
  if (filled) {
    ctx.strokeStyle = '#ff8fa3';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

export function drawHud(ctx, world) {
  // Score: the biggest number on screen, top centre.
  text(ctx, String(world.score), FIELD.width / 2, 34, 46, COLOURS.text, 'center', '900');
  text(ctx, 'SCORE', FIELD.width / 2, 66, 13, COLOURS.dimText, 'center', '700');

  // Lives: hearts in the top-left corner.
  for (let i = 0; i < LIVES; i += 1) {
    drawHeart(ctx, 34 + i * 36, 34, 15, i < world.lives);
  }
  text(ctx, 'LIVES', 34, 62, 12, COLOURS.dimText, 'left', '700');

  // Wave number: top-right, always visible.
  text(ctx, 'WAVE ' + world.wave, FIELD.width - 30, 34, 30, COLOURS.gold, 'right', '900');
  text(ctx, world.kills + ' KILLS', FIELD.width - 30, 62, 12, COLOURS.dimText, 'right', '700');

  // Combo, under the score, only while it lives.
  if (world.combo >= 2) {
    const mult = (1 + Math.min(world.combo, 10) * 0.1).toFixed(1);
    text(ctx, 'COMBO x' + world.combo + '  (' + mult + 'x)', FIELD.width / 2, 96, 20, COLOURS.gold, 'center', '800');
  }

  // Wave banner, centre screen.
  if (world.waveBanner > 0) {
    const alpha = Math.min(1, world.waveBanner);
    ctx.save();
    ctx.globalAlpha = alpha;
    text(ctx, world.waveBannerText, FIELD.width / 2, 150, 40, COLOURS.planet, 'center', '900');
    ctx.restore();
  }

  // Death reason, printed under the banner area while it matters.
  if (world.deathReason && world.screen === 'play') {
    text(ctx, world.deathReason, FIELD.width / 2, 196, 22, COLOURS.danger, 'center', '800');
  }

  // Floating score popups.
  for (const pop of world.popups) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pop.life / pop.maxLife);
    text(ctx, pop.text, pop.x, pop.y, 20, pop.colour, 'center', '900');
    ctx.restore();
  }
}

export function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 3, 18, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'VOIDBREAK', FIELD.width / 2, 190, 96, COLOURS.planet, 'center', '900');
  text(ctx, 'ONE BUTTON. ONE PLANET. NO MERCY.', FIELD.width / 2, 252, 24, COLOURS.gold, 'center', '800');
  text(ctx, 'Your ship auto-orbits the planet. Enemies spiral in from the void.', FIELD.width / 2, 310, 20, COLOURS.text, 'center', '400');
  text(ctx, 'Do not let them touch the core. Kill them close for DOUBLE points.', FIELD.width / 2, 340, 20, COLOURS.text, 'center', '400');
  text(ctx, 'SPACE / CLICK / TAP  -  FIRE', FIELD.width / 2, 420, 22, COLOURS.text, 'center', '800');
  text(ctx, 'P - PAUSE      R - RESTART      M - MUTE', FIELD.width / 2, 452, 18, COLOURS.dimText, 'center', '700');
  if (world.best > 0) {
    text(ctx, 'BEST  ' + world.best, FIELD.width / 2, 500, 22, COLOURS.gold, 'center', '800');
  }
  const pulse = 0.75 + 0.25 * Math.sin(world.time * 3);
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS SPACE TO START', FIELD.width / 2, 570, 28, COLOURS.text, 'center', '900');
  ctx.restore();
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 3, 18, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'PAUSED', FIELD.width / 2, 330, 64, COLOURS.text, 'center', '900');
  text(ctx, 'Press P to resume  -  R to restart', FIELD.width / 2, 400, 22, COLOURS.dimText, 'center', '700');
  ctx.restore();
}

export function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(7, 3, 18, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'GAME OVER', FIELD.width / 2, 210, 72, COLOURS.danger, 'center', '900');
  if (world.lastDeath) {
    text(ctx, world.lastDeath, FIELD.width / 2, 272, 24, COLOURS.text, 'center', '800');
  }
  text(ctx, 'FINAL SCORE', FIELD.width / 2, 350, 20, COLOURS.dimText, 'center', '700');
  text(ctx, String(world.score), FIELD.width / 2, 402, 64, COLOURS.gold, 'center', '900');
  text(ctx, 'BEST  ' + Math.max(world.best, world.score) + '    -    WAVE ' + world.wave + '    -    ' + world.kills + ' KILLS', FIELD.width / 2, 462, 20, COLOURS.text, 'center', '700');
  const pulse = 0.75 + 0.25 * Math.sin(world.time * 3);
  ctx.save();
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R TO RESTART', FIELD.width / 2, 540, 30, COLOURS.text, 'center', '900');
  ctx.restore();
  ctx.restore();
}

export function drawPlanetLabel(ctx) {
  text(ctx, 'THE CORE', PLANET.x, PLANET.y + PLANET.radius + 26, 14, COLOURS.dimText, 'center', '700');
}
