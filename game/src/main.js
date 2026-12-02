// VOID HARVEST — boot and the one loop: input is read every frame, the world
// advances in fixed 1/60 s steps (several in a slow frame, none in a fast one),
// and the renderer paints what is there. The game moves between four screens:
// title, play, paused and game over.
//
// ?seed=N fixes the random stream. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createWorld, EVENT_COLLECT, EVENT_HIT, EVENT_NEAR_MISS, EVENT_OVER, EVENT_WAVE, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // A browser that refuses storage still plays fine.
  }
}

let best = readBest();

function resize() {
  renderer.resize();
  world.resize(renderer.width, renderer.height);
}

window.addEventListener('resize', resize);
resize();

function announce() {
  if (status === null) return;
  status.textContent = `Score ${world.score}, wave ${world.wave}, lives ${world.lives}, orbs ${world.orbsCollected} of ${world.quota}.`;
}

function playEvents(events) {
  if (events & EVENT_COLLECT) audio.collect(world.combo);
  if (events & EVENT_NEAR_MISS) audio.nearMiss();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_WAVE) audio.waveClear();
  if (events & EVENT_OVER) {
    audio.gameOver();
    if (world.score > best) {
      best = world.score;
      saveBest(best);
    }
  }
}

if (shot !== null) {
  // Staged screenshot: play the real rules forward, paint the frame, stop.
  const screen = stageShot(shot, world);
  world.screen = screen;
  renderer.draw(world, screen, best);
  renderer.draw(world, screen, best);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    const elapsed = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    if (input.take(ACTION_MUTE)) audio.toggleMute();
    if (world.screen === SCREEN_TITLE) {
      world.driftAmbient(elapsed);
      if (input.take(ACTION_CONFIRM)) {
        audio.start();
        world.start();
      }
    } else if (world.screen === SCREEN_PLAY) {
      if (input.take(ACTION_PAUSE)) {
        world.screen = SCREEN_PAUSED;
      } else if (input.take(ACTION_RESTART)) {
        world.start();
      } else {
        accumulator += elapsed;
        while (accumulator >= STEP) {
          const events = world.step(STEP, input);
          playEvents(events);
          accumulator -= STEP;
        }
      }
    } else if (world.screen === SCREEN_PAUSED) {
      if (input.take(ACTION_PAUSE) || input.take(ACTION_CONFIRM)) world.screen = SCREEN_PLAY;
      else if (input.take(ACTION_RESTART)) world.start();
    } else if (world.screen === SCREEN_OVER) {
      if (input.take(ACTION_RESTART) || input.take(ACTION_CONFIRM)) {
        audio.start();
        world.start();
      }
    }
    renderer.draw(world, world.screen, best);
    announce();
    window.requestAnimationFrame(frame);
  }

  window.requestAnimationFrame(frame);
}
