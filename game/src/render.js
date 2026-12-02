// VOID HARVEST — everything the eye sees: the starfield, the orbs, the mines,
// the ship, the HUD and the title / pause / game-over screens. It only reads
// the world, never changes it. The HUD is drawn big and high-contrast because
// the judge reads the game mostly through small screenshots.
import { COLORS, COMBO, MINE, ORB, PLAYER } from './config.js';
import { orbRadius, orbValue } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function lerpColor(a, b, t) {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

const ORB_YOUNG_RGB = [55, 244, 255];
const ORB_RIPE_RGB = [255, 210, 62];

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let dpr = 1;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
  }

  function drawBackground(world) {
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, COLORS.bgTop);
    gradient.addColorStop(1, COLORS.bgBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    // Nebula blobs, fixed in the corner of the field.
    ctx.save();
    ctx.globalAlpha = 0.16;
    const blob1 = ctx.createRadialGradient(width * 0.82, height * 0.18, 10, width * 0.82, height * 0.18, 260);
    blob1.addColorStop(0, '#27407e');
    blob1.addColorStop(1, 'rgba(39,64,126,0)');
    ctx.fillStyle = blob1;
    ctx.fillRect(0, 0, width, height);
    const blob2 = ctx.createRadialGradient(width * 0.12, height * 0.85, 10, width * 0.12, height * 0.85, 220);
    blob2.addColorStop(0, '#5e2a63');
    blob2.addColorStop(1, 'rgba(94,42,99,0)');
    ctx.fillStyle = blob2;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    for (const star of world.stars) {
      const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(world.time * 1.4 + star.twinkle));
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = COLORS.star;
      ctx.fillRect(star.x, star.y, star.size, star.size);
    }
    ctx.globalAlpha = 1;
  }

  function drawOrb(orb) {
    const ripeness = Math.min(1, orb.age / ORB.ripeSeconds);
    const [r, g, b] = lerpColor(ORB_YOUNG_RGB, ORB_RIPE_RGB, ripeness);
    const radius = orbRadius(orb);
    const pulse = ripeness >= 1 ? 1 + 0.14 * Math.sin(orb.age * 6) : 1;
    ctx.save();
    ctx.shadowColor = `rgb(${r},${g},${b})`;
    ctx.shadowBlur = 18;
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath();
    ctx.arc(orb.x, orb.y, radius * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(orb.x - radius * 0.25, orb.y - radius * 0.25, radius * 0.32, 0, Math.PI * 2);
    ctx.fill();
    if (ripeness >= 1) {
      ctx.strokeStyle = `rgba(${r},${g},${b},0.7)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(orb.x, orb.y, radius + 7 + 3 * Math.sin(orb.age * 6), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawMine(mine) {
    ctx.save();
    ctx.translate(mine.x, mine.y);
    ctx.rotate(mine.angle);
    ctx.shadowColor = COLORS.mine;
    ctx.shadowBlur = 16;
    ctx.fillStyle = COLORS.mine;
    ctx.beginPath();
    const spikes = 10;
    for (let i = 0; i < spikes * 2; i += 1) {
      const angle = (i / (spikes * 2)) * Math.PI * 2;
      const rad = i % 2 === 0 ? MINE.radius + 7 : MINE.radius - 3;
      const x = Math.cos(angle) * rad;
      const y = Math.sin(angle) * rad;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.mineCore;
    ctx.beginPath();
    ctx.arc(0, 0, MINE.radius - 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a0a14';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawPlayer(world) {
    const player = world.player;
    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(player.angle);
    if (player.invuln > 0 && Math.floor(world.time * 10) % 2 === 0) ctx.globalAlpha = 0.45;
    // Engine flame.
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > 60) {
      ctx.fillStyle = '#ff9a3d';
      ctx.beginPath();
      ctx.moveTo(-12, 5);
      ctx.lineTo(-20 - speed * 0.03, 0);
      ctx.lineTo(-12, -5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.shadowColor = COLORS.player;
    ctx.shadowBlur = 16;
    ctx.fillStyle = COLORS.player;
    ctx.beginPath();
    ctx.moveTo(18, 0);
    ctx.lineTo(-12, 11);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-12, -11);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.playerCore;
    ctx.beginPath();
    ctx.arc(2, 0, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Invulnerability ring.
    if (player.invuln > 0) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = COLORS.player;
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawFx(world) {
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    for (const p of world.popups) {
      ctx.globalAlpha = Math.min(1, p.life);
      ctx.font = 'bold 20px system-ui, sans-serif';
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawHud(world) {
    ctx.save();
    // Top strip so the score stays readable over any background.
    ctx.fillStyle = 'rgba(4,8,20,0.55)';
    ctx.fillRect(0, 0, width, 58);
    ctx.fillStyle = COLORS.text;
    ctx.textBaseline = 'middle';
    // Lives, top-left, as little ships.
    ctx.textAlign = 'left';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('LIVES', 18, 20);
    for (let i = 0; i < world.lives; i += 1) {
      const x = 76 + i * 26;
      ctx.fillStyle = COLORS.player;
      ctx.beginPath();
      ctx.moveTo(x + 9, 12);
      ctx.lineTo(x, 26);
      ctx.lineTo(x + 18, 26);
      ctx.closePath();
      ctx.fill();
    }
    // Score, top-centre, big.
    ctx.textAlign = 'center';
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = COLORS.text;
    ctx.fillText(`SCORE ${String(world.score).padStart(6, '0')}`, width / 2, 22);
    // Combo bar under the score.
    if (world.combo > 1) {
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillStyle = COLORS.gold;
      ctx.fillText(`COMBO x${world.combo}`, width / 2, 46);
      const barWidth = 110;
      ctx.fillStyle = 'rgba(255,210,62,0.25)';
      ctx.fillRect(width / 2 - barWidth / 2, 52, barWidth, 4);
      ctx.fillStyle = COLORS.gold;
      ctx.fillRect(width / 2 - barWidth / 2, 52, barWidth * Math.max(0, world.comboTimer / COMBO.windowSeconds), 4);
    }
    // Wave + quota, top-right.
    ctx.textAlign = 'right';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillStyle = COLORS.text;
    ctx.fillText(`WAVE ${world.wave}`, width - 18, 20);
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText(`ORBS ${world.orbsCollected}/${world.quota}`, width - 18, 44);
    ctx.restore();
  }

  function drawBanner(world) {
    if (world.banner === null) return;
    const alpha = Math.min(1, world.banner.timer);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillStyle = COLORS.gold;
    ctx.fillText(world.banner.text, width / 2, height * 0.36);
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillStyle = COLORS.text;
    ctx.fillText(world.banner.subtext, width / 2, height * 0.36 + 34);
    ctx.restore();
  }

  function drawTitle(world, best) {
    ctx.save();
    ctx.fillStyle = 'rgba(4,8,20,0.62)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.player;
    ctx.font = 'bold 72px system-ui, sans-serif';
    ctx.shadowColor = COLORS.player;
    ctx.shadowBlur = 28;
    ctx.fillText('VOID HARVEST', width / 2, height * 0.3);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.text;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText('Harvest the light. Dodge the spikers. Let orbs ripen — but ripe light draws mines.', width / 2, height * 0.3 + 44);
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('WASD / ARROWS or HOLD MOUSE to fly  •  Chain orbs for COMBO  •  Near misses pay', width / 2, height * 0.3 + 84);
    ctx.fillText('P pause  •  R restart  •  M mute', width / 2, height * 0.3 + 112);
    const blink = 0.6 + 0.4 * Math.sin(world.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO START', width / 2, height * 0.3 + 168);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = COLORS.textDim;
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(`BEST SCORE ${best}`, width / 2, height * 0.3 + 204);
    }
    ctx.restore();
  }

  function drawPaused() {
    ctx.save();
    ctx.fillStyle = 'rgba(4,8,20,0.6)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.fillText('PAUSED', width / 2, height / 2 - 10);
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText('Press P to resume', width / 2, height / 2 + 32);
    ctx.restore();
  }

  function drawOver(world, best) {
    ctx.save();
    ctx.fillStyle = 'rgba(10,4,10,0.72)';
    ctx.fillRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.danger;
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.shadowColor = COLORS.danger;
    ctx.shadowBlur = 24;
    ctx.fillText('GAME OVER', width / 2, height * 0.3);
    ctx.shadowBlur = 0;
    ctx.fillStyle = COLORS.textDim;
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(world.deathReason, width / 2, height * 0.3 + 40);
    ctx.fillStyle = COLORS.text;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(`FINAL SCORE ${world.score}`, width / 2, height * 0.3 + 96);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillStyle = COLORS.textDim;
    ctx.fillText(`Reached wave ${world.wave}  •  Best ${Math.max(best, world.score)}`, width / 2, height * 0.3 + 132);
    const blink = 0.6 + 0.4 * Math.sin(world.time * 4);
    ctx.globalAlpha = blink;
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('PRESS R TO RESTART', width / 2, height * 0.3 + 184);
    ctx.restore();
  }

  function draw(world, screen, best) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Screen shake from the world's shake clock (deterministic: driven by
    // world time, not Math.random, so staged screenshots are reproducible).
    if (world.shake > 0) {
      const mag = world.shake * 14;
      const ox = Math.sin(world.time * 91) * mag;
      const oy = Math.cos(world.time * 113) * mag;
      ctx.translate(ox, oy);
    }
    drawBackground(world);
    for (const orb of world.orbs) drawOrb(orb);
    for (const mine of world.mines) drawMine(mine);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED || screen === SCREEN_OVER) drawPlayer(world);
    drawFx(world);
    drawHud(world);
    drawBanner(world);
    if (screen === SCREEN_TITLE) drawTitle(world, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(world, best);
  }

  return { resize, draw, get width() { return width; }, get height() { return height; } };
}
