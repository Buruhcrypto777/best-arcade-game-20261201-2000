// VOID HARVEST — the world: one harvester drone, glowing orbs that ripen,
// spiker mines that hunt the light, and the waves that keep coming.
// Pure state + fixed-step update; it knows nothing about the canvas or sound.
// The loop reads the events it returns and plays the matching sound.
import { COLORS, COMBO, FIELD, LIVES, MINE, ORB, PLAYER, STEP, WAVES } from './config.js';
import { range } from './random.js';

export const EVENT_COLLECT = 1;
export const EVENT_NEAR_MISS = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;
export const EVENT_WAVE = 16;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Orb value grows as it ripens: patience pays, but ripe orbs draw mines. */
export function orbValue(orb) {
  const ripeness = Math.min(1, orb.age / ORB.ripeSeconds);
  return Math.round(ORB.baseValue + (ORB.ripeValue - ORB.baseValue) * ripeness);
}

export function orbRadius(orb) {
  const ripeness = Math.min(1, orb.age / ORB.ripeSeconds);
  return ORB.radiusYoung + (ORB.radiusRipe - ORB.radiusYoung) * ripeness;
}

export function createWorld(random) {
  const world = {
    random,
    width: 960,
    height: 540,
    time: 0,
    screen: SCREEN_TITLE,
    score: 0,
    best: 0,
    wave: 1,
    lives: LIVES,
    combo: 1,
    comboTimer: 0,
    orbsCollected: 0,
    quota: WAVES.baseQuota,
    deathReason: '',
    shake: 0,
    banner: null,
    player: { x: 480, y: 300, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 0, trail: 0 },
    orbs: [],
    mines: [],
    particles: [],
    popups: [],
    mineTimer: 0,
    stars: [],
  };

  function makeStars() {
    world.stars = [];
    for (let i = 0; i < 110; i += 1) {
      world.stars.push({
        x: random() * world.width,
        y: random() * world.height,
        size: 0.6 + random() * 1.8,
        twinkle: random() * Math.PI * 2,
        speed: 4 + random() * 10,
      });
    }
  }

  function farFromPlayer(x, y, distance) {
    const dx = x - world.player.x;
    const dy = y - world.player.y;
    return dx * dx + dy * dy > distance * distance;
  }

  function spawnOrb() {
    let x = 0;
    let y = 0;
    for (let tries = 0; tries < 12; tries += 1) {
      x = 40 + random() * (world.width - 80);
      y = 70 + random() * (world.height - 110);
      if (farFromPlayer(x, y, 130)) break;
    }
    const angle = random() * Math.PI * 2;
    world.orbs.push({
      x,
      y,
      vx: Math.cos(angle) * ORB.drift,
      vy: Math.sin(angle) * ORB.drift,
      age: random() * 1.5,
    });
  }

  function spawnMine() {
    const edge = Math.floor(random() * 4);
    let x = 0;
    let y = 0;
    if (edge === 0) { x = 30; y = 80 + random() * (world.height - 140); }
    else if (edge === 1) { x = world.width - 30; y = 80 + random() * (world.height - 140); }
    else if (edge === 2) { x = 60 + random() * (world.width - 120); y = 70; }
    else { x = 60 + random() * (world.width - 120); y = world.height - 40; }
    const angle = random() * Math.PI * 2;
    const speed = MINE.baseSpeed + MINE.speedPerWave * (world.wave - 1) * (0.8 + random() * 0.4);
    world.mines.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      spin: range(random, -1.6, 1.6),
      angle: random() * Math.PI * 2,
      nearMissReady: true,
    });
  }

  function mineTarget() {
    return Math.min(MINE.maxCount, MINE.baseCount + (world.wave - 1) * MINE.countPerWave);
  }

  function burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i += 1) {
      const angle = random() * Math.PI * 2;
      const v = speed * (0.3 + random() * 0.7);
      world.particles.push({
        x, y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: 0.5 + random() * 0.4,
        maxLife: 0.9,
        color,
        size: 2 + random() * 3,
      });
    }
  }

  function popup(x, y, text, color) {
    world.popups.push({ x, y, text, life: 1.1, color });
  }

  function startWave() {
    world.quota = WAVES.baseQuota + WAVES.quotaPerWave * (world.wave - 1);
    world.orbsCollected = 0;
    while (world.mines.length < mineTarget()) spawnMine();
  }

  function reset() {
    world.time = 0;
    world.score = 0;
    world.wave = 1;
    world.lives = LIVES;
    world.combo = 1;
    world.comboTimer = 0;
    world.orbsCollected = 0;
    world.deathReason = '';
    world.shake = 0;
    world.banner = null;
    world.player = { x: world.width / 2, y: world.height * 0.62, vx: 0, vy: 0, angle: -Math.PI / 2, invuln: 0, trail: 0 };
    world.orbs = [];
    world.mines = [];
    world.particles = [];
    world.popups = [];
    world.mineTimer = 0;
    makeStars();
    for (let i = 0; i < ORB.targetCount; i += 1) spawnOrb();
    startWave();
  }

  function resize(width, height) {
    world.width = Math.max(FIELD.minWidth, width);
    world.height = Math.max(FIELD.minHeight, height);
    world.player.x = Math.min(Math.max(world.player.x, 20), world.width - 20);
    world.player.y = Math.min(Math.max(world.player.y, 60), world.height - 20);
    makeStars();
  }

  function updateFx(dt) {
    for (let i = world.particles.length - 1; i >= 0; i -= 1) {
      const p = world.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.98;
      p.vy *= 0.98;
      p.life -= dt;
      if (p.life <= 0) world.particles.splice(i, 1);
    }
    for (let i = world.popups.length - 1; i >= 0; i -= 1) {
      const p = world.popups[i];
      p.y -= 34 * dt;
      p.life -= dt;
      if (p.life <= 0) world.popups.splice(i, 1);
    }
    if (world.banner !== null) {
      world.banner.timer -= dt;
      if (world.banner.timer <= 0) world.banner = null;
    }
    if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 2.2);
  }

  function driftAmbient(dt) {
    // The title screen's living backdrop: orbs and mines drift, nothing scores.
    // Time still advances so stars twinkle and the start prompt breathes.
    world.time += dt;
    for (const orb of world.orbs) {
      orb.age += dt;
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      if (orb.x < 20 || orb.x > world.width - 20) orb.vx *= -1;
      if (orb.y < 60 || orb.y > world.height - 20) orb.vy *= -1;
    }
    for (const mine of world.mines) {
      mine.angle += mine.spin * dt;
      mine.x += mine.vx * dt;
      mine.y += mine.vy * dt;
      if (mine.x < 20 || mine.x > world.width - 20) mine.vx *= -1;
      if (mine.y < 60 || mine.y > world.height - 20) mine.vy *= -1;
    }
    for (const star of world.stars) {
      star.y += star.speed * dt;
      if (star.y > world.height) {
        star.y = 0;
        star.x = random() * world.width;
      }
    }
    updateFx(dt);
  }

  /** One fixed step of live play. Returns an events bitmask for sounds. */
  function step(dt, input) {
    let events = 0;
    world.time += dt;
    const player = world.player;

    if (player.invuln > 0) player.invuln -= dt;
    if (world.comboTimer > 0) {
      world.comboTimer -= dt;
      if (world.comboTimer <= 0) world.combo = 1;
    }

    // Steering: keys push, a held mouse pulls the ship toward the pointer.
    const axis = input.axis();
    let ax = axis.x * PLAYER.accel;
    let ay = axis.y * PLAYER.accel;
    const pointer = input.pointer;
    if (pointer.down && pointer.inside) {
      const dx = pointer.x - player.x;
      const dy = pointer.y - player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 12) {
        ax += (dx / dist) * PLAYER.accel;
        ay += (dy / dist) * PLAYER.accel;
      }
    }
    player.vx += ax * dt;
    player.vy += ay * dt;
    if (axis.x === 0 && axis.y === 0 && !(pointer.down && pointer.inside)) {
      player.vx *= Math.pow(PLAYER.drag, dt / STEP);
      player.vy *= Math.pow(PLAYER.drag, dt / STEP);
    }
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER.maxSpeed) {
      player.vx = (player.vx / speed) * PLAYER.maxSpeed;
      player.vy = (player.vy / speed) * PLAYER.maxSpeed;
    }
    player.x = Math.min(Math.max(player.x + player.vx * dt, PLAYER.radius), world.width - PLAYER.radius);
    player.y = Math.min(Math.max(player.y + player.vy * dt, 56 + PLAYER.radius), world.height - PLAYER.radius);
    if (speed > 40) player.angle = Math.atan2(player.vy, player.vx);

    player.trail -= dt;
    if (speed > 60 && player.trail <= 0) {
      player.trail = PLAYER.trailEvery;
      world.particles.push({
        x: player.x - Math.cos(player.angle) * 16,
        y: player.y - Math.sin(player.angle) * 16,
        vx: -player.vx * 0.12,
        vy: -player.vy * 0.12,
        life: 0.35, maxLife: 0.35,
        color: COLORS.player, size: 2.5,
      });
    }

    // Orbs drift, bounce, ripen.
    for (const orb of world.orbs) {
      orb.age += dt;
      orb.x += orb.vx * dt;
      orb.y += orb.vy * dt;
      if (orb.x < 20 || orb.x > world.width - 20) orb.vx *= -1;
      if (orb.y < 60 || orb.y > world.height - 20) orb.vy *= -1;
    }
    while (world.orbs.length < ORB.targetCount) spawnOrb();

    // Mines drift and steer toward the ripest orb they can see.
    for (const mine of world.mines) {
      mine.angle += mine.spin * dt;
      let ripe = null;
      let ripeAge = ORB.ripeSeconds;
      for (const orb of world.orbs) {
        if (orb.age < ripeAge) continue;
        const dx = orb.x - mine.x;
        const dy = orb.y - mine.y;
        if (dx * dx + dy * dy < MINE.lureRadius * MINE.lureRadius) {
          ripe = orb;
          ripeAge = orb.age;
        }
      }
      if (ripe !== null) {
        const dx = ripe.x - mine.x;
        const dy = ripe.y - mine.y;
        const dist = Math.hypot(dx, dy) || 1;
        mine.vx += (dx / dist) * MINE.lureAccel * dt;
        mine.vy += (dy / dist) * MINE.lureAccel * dt;
      }
      const mSpeed = Math.hypot(mine.vx, mine.vy);
      const cap = MINE.baseSpeed + MINE.speedPerWave * (world.wave - 1) + 60;
      if (mSpeed > cap) {
        mine.vx = (mine.vx / mSpeed) * cap;
        mine.vy = (mine.vy / mSpeed) * cap;
      }
      mine.x += mine.vx * dt;
      mine.y += mine.vy * dt;
      if (mine.x < 20 || mine.x > world.width - 20) mine.vx *= -1;
      if (mine.y < 60 || mine.y > world.height - 20) mine.vy *= -1;
    }
    world.mineTimer -= dt;
    if (world.mineTimer <= 0 && world.mines.length < mineTarget()) {
      spawnMine();
      world.mineTimer = 4;
    }

    // Collect orbs.
    for (let i = world.orbs.length - 1; i >= 0; i -= 1) {
      const orb = world.orbs[i];
      const dx = orb.x - player.x;
      const dy = orb.y - player.y;
      const hit = orbRadius(orb) + PLAYER.radius;
      if (dx * dx + dy * dy < hit * hit) {
        const value = orbValue(orb);
        const gained = value * world.combo;
        world.score += gained;
        world.orbsCollected += 1;
        burst(orb.x, orb.y, orb.age >= ORB.ripeSeconds ? COLORS.orbRipe : COLORS.orbYoung, 12, 130);
        popup(orb.x, orb.y - 14, `+${gained}`, world.combo > 1 ? COLORS.gold : COLORS.text);
        world.combo = Math.min(world.combo + 1, COMBO.max);
        world.comboTimer = COMBO.windowSeconds;
        world.orbs.splice(i, 1);
        events |= EVENT_COLLECT;
      }
    }

    // Mines: near-miss pays, a touch costs a life.
    for (const mine of world.mines) {
      const dx = mine.x - player.x;
      const dy = mine.y - player.y;
      const dist = Math.hypot(dx, dy);
      const touch = mine.radius + PLAYER.radius - 2;
      if (dist < touch) {
        if (player.invuln <= 0) {
          world.lives -= 1;
          world.combo = 1;
          world.comboTimer = 0;
          player.invuln = PLAYER.invulnSeconds;
          world.shake = 0.45;
          world.deathReason = 'Struck by a spiker mine';
          burst(player.x, player.y, COLORS.mine, 26, 240);
          burst(player.x, player.y, COLORS.player, 14, 160);
          popup(player.x, player.y - 30, 'HIT!', COLORS.danger);
          events |= EVENT_HIT;
          if (world.lives <= 0) {
            world.screen = SCREEN_OVER;
            events |= EVENT_OVER;
          }
        }
      } else if (dist < touch + MINE.nearMissRadius && mine.nearMissReady) {
        mine.nearMissReady = false;
        const bonus = MINE.nearMissBonus * world.combo;
        world.score += bonus;
        popup(player.x, player.y - 30, `NEAR MISS +${bonus}`, COLORS.gold);
        events |= EVENT_NEAR_MISS;
      } else if (dist > touch + MINE.nearMissRadius + 60) {
        mine.nearMissReady = true;
      }
    }

    // Wave cleared: bonus, banner, next wave, more mines.
    if (world.orbsCollected >= world.quota && world.screen === SCREEN_PLAY) {
      const bonus = WAVES.clearBonusPerWave * world.wave;
      world.score += bonus;
      world.wave += 1;
      world.banner = { text: `WAVE ${world.wave}`, subtext: `Clear bonus +${bonus}`, timer: 2 };
      startWave();
      events |= EVENT_WAVE;
    }

    for (const star of world.stars) {
      star.y += star.speed * dt;
      if (star.y > world.height) {
        star.y = 0;
        star.x = random() * world.width;
      }
    }
    updateFx(dt);
    return events;
  }

  function start() {
    reset();
    world.screen = SCREEN_PLAY;
  }

  // Return the live state object itself (not a copy): the loop reads score,
  // lives, wave and screen from it every frame, so it must stay the same
  // object the step function mutates.
  world.reset = reset;
  world.resize = resize;
  world.start = start;
  world.step = step;
  world.driftAmbient = driftAmbient;
  world.startWave = startWave;
  reset();
  return world;
}
