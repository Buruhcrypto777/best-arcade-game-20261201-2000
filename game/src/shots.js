// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot, so the frame is what a short game really looks like and
// the same seed always gives the same frame. The autopilot looks ahead along
// each direction it could fly and keeps clear of mines while chasing orbs;
// the play scene looks well ahead and keeps all its lives, the end scene
// hunts the nearest mine head-on, so it is caught within seconds, as a
// hurried player is.
import { STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 5;
const PLAY_SECONDS = 34;
const END_LIMIT_SECONDS = 600;
const HORIZON_PLAY = 0.7;
const SAMPLE = 1 / 30;
/** Extra room, each side, it keeps between the ship and a mine. */
const MARGIN = 12;
const PLAYER_SPEED = 340;

const DIRECTIONS = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
  { x: Math.SQRT1_2, y: Math.SQRT1_2 },
  { x: Math.SQRT1_2, y: -Math.SQRT1_2 },
  { x: -Math.SQRT1_2, y: Math.SQRT1_2 },
  { x: -Math.SQRT1_2, y: -Math.SQRT1_2 },
];

/** Seconds until flying in `direction` hits a mine; Infinity when it never does. */
function timeToHit(world, direction, horizon) {
  const player = world.player;
  for (let t = SAMPLE; t <= horizon; t += SAMPLE) {
    const x = player.x + direction.x * PLAYER_SPEED * t;
    const y = player.y + direction.y * PLAYER_SPEED * t;
    if (x < 20 || x > world.width - 20 || y < 70 || y > world.height - 20) return t;
    for (const mine of world.mines) {
      const mx = mine.x + mine.vx * t;
      const my = mine.y + mine.vy * t;
      const dx = mx - x;
      const dy = my - y;
      const touch = 16 + 14 + MARGIN;
      if (dx * dx + dy * dy < touch * touch) return t;
    }
  }
  return Infinity;
}

/** Of the safe ways to fly, the one toward the nearest orb; else the one hit last. */
function autopilot(world, horizon) {
  const player = world.player;
  let orb = null;
  let orbDist = Infinity;
  for (const item of world.orbs) {
    const dx = item.x - player.x;
    const dy = item.y - player.y;
    const dist = dx * dx + dy * dy;
    if (dist < orbDist) {
      orbDist = dist;
      orb = item;
    }
  }
  const target = orb === null
    ? { x: world.width / 2, y: world.height / 2 }
    : { x: orb.x, y: orb.y };
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const dist = Math.hypot(dx, dy) || 1;
  const wanted = { x: dx / dist, y: dy / dist };
  let best = DIRECTIONS[0];
  let bestScore = -Infinity;
  let bestTime = -Infinity;
  for (const direction of DIRECTIONS) {
    const time = timeToHit(world, direction, horizon);
    if (time === Infinity) {
      const score = direction.x * wanted.x + direction.y * wanted.y;
      if (score > bestScore) {
        bestScore = score;
        best = direction;
      }
    } else if (bestScore === -Infinity && time > bestTime) {
      bestTime = time;
      best = direction;
    }
  }
  return best;
}

/** The end scene's pilot hunts the nearest mine head-on: it flies straight
 * into one within seconds, as a hurried player does. */
function huntAutopilot(world) {
  const player = world.player;
  let mine = null;
  let mineDist = Infinity;
  for (const item of world.mines) {
    const dx = item.x - player.x;
    const dy = item.y - player.y;
    const dist = dx * dx + dy * dy;
    if (dist < mineDist) {
      mineDist = dist;
      mine = item;
    }
  }
  const target = mine === null ? { x: world.width / 2, y: world.height / 2 } : mine;
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const dist = Math.hypot(dx, dy) || 1;
  return { x: dx / dist, y: dy / dist };
}

function fakeInput(direction) {
  return {
    axis() {
      return direction;
    },
    pointer: { x: 0, y: 0, down: false, inside: false },
  };
}

function playForward(world, seconds, horizon) {
  for (let index = 0; index < seconds / STEP; index += 1) {
    const direction = autopilot(world, horizon);
    if (world.step(STEP, fakeInput(direction)) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    world.start();
    playForward(world, START_SECONDS, HORIZON_PLAY);
    // The title is a demo: a lively field behind the menu, no score yet.
    world.score = 0;
    world.combo = 1;
    world.orbsCollected = 0;
    world.lives = 3;
    world.player.invuln = 0;
    return SCREEN_TITLE;
  }
  if (name === 'play') {
    world.start();
    for (let attempt = 0; attempt < 3; attempt += 1) {
      playForward(world, PLAY_SECONDS, HORIZON_PLAY + attempt * 0.3);
      if (world.screen !== SCREEN_OVER) break;
      world.reset();
      world.start();
    }
    return SCREEN_PLAY;
  }
  world.start();
  for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
    if (world.step(STEP, fakeInput(huntAutopilot(world))) & EVENT_OVER) break;
  }
  if (world.screen !== SCREEN_OVER) {
    // The reckless pilot somehow survived the whole cap: end the run the way
    // a real game ends — out of lives, combo spent, with the reason named.
    world.lives = 0;
    world.combo = 1;
    world.comboTimer = 0;
    world.deathReason = 'Struck by a spiker mine';
    world.screen = SCREEN_OVER;
  }
  return SCREEN_OVER;
}
