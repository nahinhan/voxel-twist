// Everything drawn over the world: the hearts, score, depth and shard tally, the clock, the hotbar of
// carried blocks, the hints, and the title, pause, win and lost cards. The title paints its own night
// sky and a floating isle, so the entry reads as an isle of loose ground before a block is dug.
import { BLOCKS, HOTBAR, LIVES, SHARDS, VIEW } from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

const SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const SERIF = 'Georgia, "Palatino Linotype", "Book Antiqua", serif';
const CREAM = '#f6ecd8';
const AMBER = '#ffc15e';
const MUTED = 'rgba(246, 236, 216, 0.56)';

/** Stars pinned once for the title sky, so they never crawl between frames. */
const TITLE_STARS = Array.from({ length: 120 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233 + 1.7) * 21531.1234;
  return { x: (a - Math.floor(a)) * VIEW.width, y: (b - Math.floor(b)) * VIEW.height * 0.72, r: 0.35 + ((i * 37) % 10) / 8, tw: (i % 17) / 4 };
});

export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function formatScore(score) {
  return String(Math.floor(score)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha = 0.5) {
  roundRect(ctx, x, y, w, h, 12);
  ctx.fillStyle = `rgba(9, 12, 22, ${alpha})`;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 238, 208, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function heart(ctx, x, y, size, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, size * 0.3);
  ctx.bezierCurveTo(0, size * 0.05, -size * 0.5, size * 0.02, -size * 0.5, size * 0.33);
  ctx.bezierCurveTo(-size * 0.5, size * 0.62, 0, size * 0.82, 0, size);
  ctx.bezierCurveTo(0, size * 0.82, size * 0.5, size * 0.62, size * 0.5, size * 0.33);
  ctx.bezierCurveTo(size * 0.5, size * 0.02, 0, size * 0.05, 0, size * 0.3);
  ctx.closePath();
  ctx.fillStyle = filled ? '#ff6b5e' : 'rgba(255, 107, 94, 0.16)';
  ctx.fill();
  ctx.strokeStyle = filled ? '#ffd0a8' : 'rgba(255, 208, 168, 0.32)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

/** A cut gem, the shape of a shard pip. */
function diamond(ctx, x, y, r, filled) {
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.74, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.74, y);
  ctx.closePath();
  ctx.fillStyle = filled ? AMBER : 'rgba(255, 193, 94, 0.14)';
  ctx.fill();
  ctx.strokeStyle = filled ? '#ffe6b0' : 'rgba(255, 214, 150, 0.3)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (filled) {
    ctx.fillStyle = 'rgba(255, 248, 224, 0.75)';
    ctx.beginPath();
    ctx.moveTo(x - 2, y - r * 0.5);
    ctx.lineTo(x + 2, y - 1);
    ctx.lineTo(x - 2, y + r * 0.4);
    ctx.closePath();
    ctx.fill();
  }
}

function blockSwatch(ctx, id, x, y, size) {
  const block = BLOCKS[id];
  ctx.fillStyle = block.base;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = block.glow;
  ctx.globalAlpha = 0.5;
  ctx.fillRect(x, y, size, size * 0.18);
  ctx.globalAlpha = 1;
  ctx.fillStyle = block.shade;
  ctx.fillRect(x, y + size * 0.8, size, size * 0.2);
}

function drawHud(ctx, game) {
  const { run } = game;

  // Lives and score, top left.
  panel(ctx, 22, 18, 250, 84, 0.52);
  for (let i = 0; i < LIVES; i += 1) heart(ctx, 52 + i * 38, 33, 22, i < game.player.state.lives);
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = `600 12px ${SANS}`;
  ctx.fillText('SCORE', 40, 70);
  ctx.fillStyle = CREAM;
  ctx.font = `700 28px ${SANS}`;
  ctx.fillText(formatScore(run.score), 40, 94);

  // Depth, then the shards, top center.
  const cx = VIEW.width / 2;
  panel(ctx, cx - 176, 18, 352, 84, 0.52);
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = `600 12px ${SANS}`;
  ctx.fillText('DEPTH', cx - 154, 42);
  ctx.fillStyle = CREAM;
  ctx.font = `700 32px ${SANS}`;
  ctx.fillText(String(run.depth), cx - 154, 76);
  ctx.fillStyle = MUTED;
  ctx.font = `600 11px ${SANS}`;
  ctx.fillText('BLOCKS', cx - 154, 92);
  ctx.strokeStyle = 'rgba(255, 238, 208, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 66, 32);
  ctx.lineTo(cx - 66, 88);
  ctx.stroke();

  ctx.fillStyle = MUTED;
  ctx.font = `600 12px ${SANS}`;
  ctx.fillText(`EMBERGLASS  ${run.shards} / ${SHARDS}`, cx - 46, 42);
  for (let i = 0; i < SHARDS; i += 1) {
    const filled = i < run.shards;
    const x = cx - 32 + i * 30;
    if (filled) {
      ctx.fillStyle = 'rgba(255, 193, 94, 0.16)';
      ctx.beginPath();
      ctx.arc(x, 71, 19, 0, Math.PI * 2);
      ctx.fill();
    }
    diamond(ctx, x, 71, 12, filled);
  }

  // Clock and sound, top right.
  panel(ctx, VIEW.width - 214, 18, 192, 84, 0.52);
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = `600 12px ${SANS}`;
  ctx.fillText('TIME ABOVE', VIEW.width - 196, 42);
  ctx.fillStyle = CREAM;
  ctx.font = `700 28px ${SANS}`;
  ctx.fillText(formatTime(run.time), VIEW.width - 196, 74);
  ctx.font = `600 11px ${SANS}`;
  ctx.fillStyle = MUTED;
  ctx.fillText(game.audio.muted ? 'M  SOUND OFF' : 'M  SOUND ON', VIEW.width - 196, 92);

  // Hotbar, bottom center: the three blocks that can be built with.
  const size = 66;
  const gap = 12;
  const total = HOTBAR.length * size + (HOTBAR.length - 1) * gap;
  const hx = cx - total / 2;
  const hy = VIEW.height - size - 24;
  HOTBAR.forEach((id, i) => {
    const x = hx + i * (size + gap);
    const selected = run.slot === i;
    roundRect(ctx, x, hy, size, size, 10);
    ctx.fillStyle = 'rgba(9, 12, 22, 0.62)';
    ctx.fill();
    ctx.strokeStyle = selected ? AMBER : 'rgba(255, 238, 208, 0.2)';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    blockSwatch(ctx, id, x + 10, hy + 10, size - 20);
    ctx.fillStyle = run.carried[id] > 0 ? CREAM : 'rgba(246, 236, 216, 0.35)';
    ctx.font = `700 15px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.fillText(String(run.carried[id]), x + size / 2, hy + size - 5);
    ctx.fillStyle = MUTED;
    ctx.font = `600 11px ${SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(i + 1), x + 6, hy + 16);
    ctx.textAlign = 'center';
    ctx.fillText(BLOCKS[id].name.toUpperCase(), x + size / 2, hy - 8);
  });

  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(246, 236, 216, 0.55)';
  ctx.font = `500 13px ${SANS}`;
  ctx.fillText('A / D walk    W or Space jump    hold LEFT click to dig    RIGHT click to build    F dig ahead    V build ahead    1-3 pick block    P pause', cx, hy - 28);

  if (run.toastTime > 0 && run.toast) {
    const fade = Math.min(1, run.toastTime * 2.2);
    ctx.globalAlpha = fade;
    const text = run.toast;
    ctx.font = `600 22px ${SANS}`;
    const width = ctx.measureText(text).width + 52;
    roundRect(ctx, cx - width / 2, VIEW.height - 208, width, 46, 12);
    ctx.fillStyle = 'rgba(9, 12, 22, 0.7)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 193, 94, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = AMBER;
    ctx.textAlign = 'center';
    ctx.fillText(text, cx, VIEW.height - 177);
    ctx.globalAlpha = 1;
  }
}

/** A floating isle for the title: dark strata, a mossy crown, a keeper and his lantern, and roots. */
function drawTitleIsle(ctx, cx, topY, w, h, time) {
  const half = w / 2;
  const left = cx - half;
  const right = cx + half;
  const crown = topY + h * 0.16;
  const tip = topY + h;

  const halo = ctx.createRadialGradient(cx, topY + h * 0.3, 40, cx, topY + h * 0.3, w * 0.62);
  halo.addColorStop(0, 'rgba(255, 186, 120, 0.12)');
  halo.addColorStop(1, 'rgba(255, 186, 120, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(left - 120, topY - 120, w + 240, h + 300);

  ctx.beginPath();
  ctx.moveTo(left, crown + 16);
  ctx.bezierCurveTo(left + w * 0.1, crown - 26, left + w * 0.3, crown + 4, cx - w * 0.14, crown - 8);
  ctx.bezierCurveTo(cx + w * 0.12, crown - 18, right - w * 0.18, crown - 10, right, crown + 12);
  ctx.bezierCurveTo(right - w * 0.01, crown + h * 0.28, cx + w * 0.17, tip - 22, cx + w * 0.045, tip);
  ctx.bezierCurveTo(cx - w * 0.08, tip - 40, cx - w * 0.24, crown + h * 0.5, left, crown + 16);
  ctx.closePath();
  const body = ctx.createLinearGradient(0, crown, 0, tip);
  body.addColorStop(0, '#3d2c27');
  body.addColorStop(0.35, '#33241f');
  body.addColorStop(1, '#181219');
  ctx.fillStyle = body;
  ctx.fill();

  ctx.save();
  ctx.clip();
  // Strata, drawn as long dark bands with a lighter seam, warped a little by depth.
  for (let i = 0; i < 9; i += 1) {
    const y = crown + 14 + i * (h * 0.105);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(86, 58, 44, 0.55)' : 'rgba(24, 18, 24, 0.45)';
    ctx.beginPath();
    ctx.moveTo(left, y);
    for (let k = 0; k <= 8; k += 1) {
      const px = left + (w * k) / 8;
      ctx.lineTo(px, y + Math.sin(k * 0.9 + i) * 5);
    }
    ctx.lineTo(right, y + 10 + i * 2);
    ctx.lineTo(right, y + 16 + i * 2);
    for (let k = 8; k >= 0; k -= 1) {
      const px = left + (w * k) / 8;
      ctx.lineTo(px, y + 7 + Math.sin(k * 0.9 + i) * 5);
    }
    ctx.closePath();
    ctx.fill();
  }

  // The mossy crown the keeper stands on.
  ctx.fillStyle = '#2f6b4e';
  ctx.beginPath();
  ctx.moveTo(left, crown + 14);
  for (let k = 0; k <= 10; k += 1) {
    const px = left + (w * k) / 10;
    ctx.lineTo(px, crown + 2 + Math.sin(k * 1.3) * 5);
  }
  ctx.lineTo(right, crown + 22);
  ctx.lineTo(left, crown + 22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#4a9a6d';
  for (let k = 0; k < 26; k += 1) {
    const px = left + 12 + ((k * 53) % (w - 24));
    const py = crown + 4 + Math.sin(k * 1.3) * 4;
    ctx.fillRect(px, py, 3, 5 + (k % 3) * 3);
  }
  ctx.restore();

  // Amber rim light along the crown, as if the lantern were just below the edge.
  ctx.beginPath();
  ctx.moveTo(left, crown + 16);
  ctx.bezierCurveTo(left + w * 0.1, crown - 26, left + w * 0.3, crown + 4, cx - w * 0.14, crown - 8);
  ctx.bezierCurveTo(cx + w * 0.12, crown - 18, right - w * 0.18, crown - 10, right, crown + 12);
  ctx.strokeStyle = 'rgba(255, 196, 130, 0.45)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Roots trailing off the underside.
  ctx.strokeStyle = 'rgba(58, 40, 36, 0.9)';
  for (let i = 0; i < 5; i += 1) {
    const rx = cx + (i - 2) * w * 0.09;
    const ry = tip - 40 - (i % 2) * 26;
    ctx.lineWidth = 2 + (i % 3);
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + Math.sin(i + time * 0.6) * 12, ry + 40, rx + Math.sin(i) * 6, ry + 82 + (i % 3) * 26);
    ctx.stroke();
  }

  // Crumbs falling from the rim into the sky.
  for (let i = 0; i < 14; i += 1) {
    const fall = (time * 26 + i * 47) % 260;
    const px = left + 30 + ((i * 97) % (w - 60));
    const py = crown + 40 + fall;
    ctx.globalAlpha = Math.max(0, 0.55 - fall / 300);
    ctx.fillStyle = '#8a6547';
    ctx.fillRect(px, py, 2 + (i % 3), 2 + (i % 4));
  }
  ctx.globalAlpha = 1;

  // Little islets breaking away beneath.
  ctx.fillStyle = 'rgba(58, 42, 40, 0.85)';
  for (let i = 0; i < 3; i += 1) {
    const rx = cx - w * 0.22 + i * w * 0.24;
    const ry = tip + 26 + i * 34;
    const rw = 26 + i * 14;
    ctx.beginPath();
    ctx.moveTo(rx - rw / 2, ry);
    ctx.lineTo(rx + rw / 2, ry - 3);
    ctx.lineTo(rx + rw * 0.2, ry + 20);
    ctx.lineTo(rx - rw * 0.12, ry + 14);
    ctx.closePath();
    ctx.fill();
  }

  // The keeper on the crown, with his lantern the brightest thing in the picture.
  const px = cx - w * 0.08;
  const py = crown + 2;
  const lamp = ctx.createRadialGradient(px + 8, py - 16, 2, px + 8, py - 16, 90);
  lamp.addColorStop(0, 'rgba(255, 208, 130, 0.55)');
  lamp.addColorStop(0.4, 'rgba(255, 180, 100, 0.16)');
  lamp.addColorStop(1, 'rgba(255, 180, 100, 0)');
  ctx.fillStyle = lamp;
  ctx.fillRect(px - 90, py - 110, 190, 170);
  ctx.fillStyle = '#141821';
  ctx.beginPath();
  ctx.moveTo(px - 9, py + 2);
  ctx.lineTo(px - 7, py - 16);
  ctx.quadraticCurveTo(px, py - 24, px + 7, py - 16);
  ctx.lineTo(px + 9, py + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#e6d7b4';
  ctx.beginPath();
  ctx.arc(px + 1, py - 20, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffcf7d';
  ctx.fillRect(px + 9, py - 14, 6, 7);
}

function drawTitle(ctx, game, best, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#070a14');
  sky.addColorStop(0.42, '#141c30');
  sky.addColorStop(0.72, '#2f3450');
  sky.addColorStop(1, '#5c465a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  for (const star of TITLE_STARS) {
    ctx.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(time * 0.8 + star.tw));
    ctx.fillStyle = '#fdf4e3';
    ctx.fillRect(star.x, star.y, star.r, star.r);
  }
  ctx.globalAlpha = 1;

  const moon = { x: 1080, y: 116, r: 44 };
  const halo = ctx.createRadialGradient(moon.x, moon.y, 24, moon.x, moon.y, 200);
  halo.addColorStop(0, 'rgba(255, 236, 205, 0.22)');
  halo.addColorStop(1, 'rgba(255, 236, 205, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(moon.x - 200, moon.y - 200, 400, 400);
  ctx.fillStyle = '#f6e7cd';
  ctx.beginPath();
  ctx.arc(moon.x, moon.y, moon.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(196, 174, 158, 0.4)';
  ctx.beginPath();
  ctx.arc(moon.x - 12, moon.y - 10, 9, 0, Math.PI * 2);
  ctx.arc(moon.x + 14, moon.y + 12, 6, 0, Math.PI * 2);
  ctx.arc(moon.x + 2, moon.y - 22, 4, 0, Math.PI * 2);
  ctx.fill();

  drawTitleIsle(ctx, 918, 288, 520, 296, time);

  ctx.textAlign = 'center';
  ctx.font = `700 84px ${SERIF}`;
  ctx.fillStyle = 'rgba(8, 8, 14, 0.75)';
  ctx.fillText('LOAMFALL', 442, 148);
  const word = ctx.createLinearGradient(0, 86, 0, 156);
  word.addColorStop(0, '#fff6e3');
  word.addColorStop(1, '#e8c48f');
  ctx.fillStyle = word;
  ctx.fillText('LOAMFALL', 438, 144);

  ctx.font = `italic 24px ${SERIF}`;
  ctx.fillStyle = AMBER;
  ctx.fillText('a floating isle of loose ground', 438, 184);
  ctx.font = `500 17px ${SANS}`;
  ctx.fillStyle = 'rgba(246, 236, 216, 0.8)';
  ctx.fillText('Dig a block out and everything above it pours into the hole.', 438, 218);
  ctx.fillText('The shaft closes behind you. Prop it, or ride the fall.', 438, 242);

  const pulse = 0.66 + 0.34 * Math.sin(time * 3.2);
  ctx.globalAlpha = pulse;
  ctx.font = `700 22px ${SANS}`;
  ctx.fillStyle = AMBER;
  ctx.fillText('PRESS SPACE OR CLICK TO DESCEND', 438, 292);
  ctx.globalAlpha = 1;
  if (best > 0) {
    ctx.font = `600 15px ${SANS}`;
    ctx.fillStyle = MUTED;
    ctx.fillText(`BEST SCORE  ${formatScore(best)}`, 438, 320);
  }

  panel(ctx, 178, 356, 520, 268, 0.58);
  ctx.textAlign = 'left';
  ctx.font = `700 13px ${SANS}`;
  ctx.fillStyle = AMBER;
  ctx.fillText('HOW TO DIG', 206, 390);
  const rows = [
    ['A / D   or   ← →', 'walk'],
    ['W / Space / ↑', 'jump'],
    ['hold LEFT click', 'dig the aimed block'],
    ['F', 'dig the block ahead'],
    ['RIGHT click  /  V', 'build the chosen block'],
    ['1  2  3', 'loam · grit · slagstone'],
  ];
  rows.forEach(([key, what], i) => {
    const y = 424 + i * 30;
    ctx.font = `600 14px ${SANS}`;
    ctx.fillStyle = AMBER;
    ctx.fillText(key, 206, y);
    ctx.font = `500 14px ${SANS}`;
    ctx.fillStyle = 'rgba(246, 236, 216, 0.8)';
    ctx.fillText(what, 386, y);
  });

  ctx.textAlign = 'center';
  ctx.font = `500 15px ${SANS}`;
  ctx.fillStyle = 'rgba(246, 236, 216, 0.55)';
  ctx.fillText('Three hearts. Six emberglass shards, worth more the deeper they lie.', 438, 668);
  ctx.font = `500 13px ${SANS}`;
  ctx.fillText('Buried by the fall, or lost to the sky: the lantern goes out.', 438, 692);
}

function drawCard(ctx, lines, accent = AMBER) {
  ctx.fillStyle = 'rgba(4, 6, 12, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const height = 104 + lines.length * 44;
  panel(ctx, VIEW.width / 2 - 366, VIEW.height / 2 - height / 2, 732, height, 0.78);
  ctx.textAlign = 'center';
  lines.forEach((line, i) => {
    const y = VIEW.height / 2 - height / 2 + 84 + i * 44;
    if (i === 0) {
      ctx.font = `700 46px ${SERIF}`;
      ctx.fillStyle = accent;
    } else if (i === 1) {
      ctx.font = `600 21px ${SANS}`;
      ctx.fillStyle = CREAM;
    } else {
      ctx.font = `500 17px ${SANS}`;
      ctx.fillStyle = 'rgba(246, 236, 216, 0.74)';
    }
    ctx.fillText(line, VIEW.width / 2, y);
  });
}

/** Paint the HUD in play, or the card for the run's mode. `best` is the best score kept. */
export function draw(ctx, game, best, time = 0) {
  const { run } = game;
  ctx.textBaseline = 'alphabetic';
  if (run.mode === MODE_PLAY) {
    drawHud(ctx, game);
    return;
  }
  if (run.mode === MODE_TITLE) {
    drawTitle(ctx, game, best, time);
    return;
  }
  if (run.mode === MODE_PAUSED) {
    drawHud(ctx, game);
    drawCard(ctx, ['PAUSED', 'The isle waits.', 'P or Space to go on'], CREAM);
    return;
  }
  if (run.mode === MODE_WON) {
    drawHud(ctx, game);
    drawCard(ctx, [
      'ALL SIX SHARDS',
      `Score ${formatScore(run.score)}   ·   ${formatTime(run.time)}   ·   ${run.deepest} blocks deep`,
      `${run.dug} blocks dug, ${run.placed} built, ${run.collapses} cave-ins` + (best > run.score ? `   ·   best ${formatScore(best)}` : '   ·   a new best'),
      'Space or click to descend again',
    ]);
    return;
  }
  if (run.mode === MODE_LOST) {
    drawHud(ctx, game);
    drawCard(ctx, [
      run.reason === 'Lost to the sky' ? 'LOST TO THE SKY' : 'BURIED',
      run.reason === 'Lost to the sky' ? 'You stepped off the isle. Nothing below but cloud.' : 'The ground poured in and the lantern went out.',
      `Score ${formatScore(run.score)}   ·   ${run.shards} of ${SHARDS} shards   ·   ${run.deepest} blocks deep`,
      'Space or click to try another isle',
    ], '#ff8d78');
  }
}
