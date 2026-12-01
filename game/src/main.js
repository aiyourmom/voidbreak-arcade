// VOIDBREAK boot and the one loop: input is drained every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast
// one), and the renderer paints what is there. The game moves between four
// screens: title, play, paused and game over.
//
// ?seed=N fixes the wave pattern. ?shot=start|play|action|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice
// and sets window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import {
  EVENT_BREACH, EVENT_GRAZE, EVENT_KILL, EVENT_OVER, EVENT_RAM, EVENT_WAVE,
  applyAction, createWorld, readBest, saveBest, stepWorld,
} from './world.js';
import { ACTION_MUTE, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : 1337;

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
world.best = readBest();
// Debug handle for automated playtests (read-only state inspection).
window.__voidbreak = world;
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();

function announce(text) {
  status.textContent = text;
}

function playEventSounds() {
  for (const event of world.events) {
    if (event === EVENT_KILL) audio.kill(false);
    else if (event === EVENT_GRAZE) audio.graze();
    else if (event === EVENT_BREACH) audio.breach();
    else if (event === EVENT_RAM) audio.ram();
    else if (event === EVENT_WAVE) audio.wave();
    else if (event === EVENT_OVER) audio.over();
  }
  world.events.length = 0;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function frame(now) {
  const dt = Math.min((now - frame.last) / 1000 || 0, MAX_FRAME);
  frame.last = now;
  for (const action of input.drain()) {
    if (action === ACTION_MUTE) {
      audio.setMuted(!audio.isMuted());
      world.muted = audio.isMuted();
      continue;
    }
    audio.unlock();
    const before = world.screen;
    applyAction(world, action);
    if (before === 'title' && world.screen === 'play') {
      announce('Wave 1. Protect the core. Space to fire.');
    }
  }
  let acc = frame.acc + dt;
  while (acc >= STEP) {
    stepWorld(world, STEP);
    acc -= STEP;
  }
  frame.acc = acc;
  playEventSounds();
  if (world.screen === 'over' && world.score > world.best) {
    world.best = world.score;
    saveBest(world.best);
  }
  renderer.draw(world, world.screen, world.best);
  requestAnimationFrame(frame);
}
frame.last = 0;
frame.acc = 0;

if (shot) runShot(shot);
else requestAnimationFrame(frame);
