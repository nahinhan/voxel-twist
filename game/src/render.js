// The scene: a dusk sky of stars, moon and drifting clouds over a floating isle of blocks, the block
// faces drawn from their colours with a bevel, grain and their own marks, the falling blocks sliding
// into place, the lantern-keeper, the sparks, and the dark that the lantern cuts through.
import { AIR, BEDROCK, BLOOM, BLOCKS, PLAYER, SHARD, STONE, TILE, VIEW } from './config.js';
import { cellNoise } from './random.js';
import { MODE_PLAY } from './game.js';

const SKY_STOPS = ['#0b1020', '#1c2a4a', '#3d4a72', '#8a6d84', '#e0a077'];
const CLOUD = 'rgba(246, 205, 178, 0.16)';
const CLOUD_FAR = 'rgba(190, 176, 208, 0.12)';

export function createRenderer(canvas, random) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');
  const dark = document.createElement('canvas');
  dark.width = VIEW.width;
  dark.height = VIEW.height;
  const dctx = dark.getContext('2d');

  const stars = [];
  for (let i = 0; i < 150; i += 1) {
    stars.push({ x: random() * VIEW.width, y: random() * VIEW.height * 0.75, r: 0.4 + random() * 1.3, a: 0.25 + random() * 0.6, t: random() * 6.28 });
  }
  const farIsles = [];
  for (let i = 0; i < 4; i += 1) farIsles.push({ x: random() * VIEW.width * 1.6, y: 120 + random() * 260, w: 90 + random() * 190, h: 26 + random() * 46 });
  const clouds = [];
  for (let i = 0; i < 9; i += 1) clouds.push({ x: random() * VIEW.width * 1.8, y: 40 + random() * 340, w: 120 + random() * 260, h: 18 + random() * 26, v: 3 + random() * 7 });

  function drawSky(time) {
    const sky = g.createLinearGradient(0, 0, 0, VIEW.height);
    SKY_STOPS.forEach((color, i) => sky.addColorStop(i / (SKY_STOPS.length - 1), color));
    g.fillStyle = sky;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    for (const star of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * 1.4 + star.t);
      g.globalAlpha = star.a * twinkle;
      g.fillStyle = '#fdf4e3';
      g.beginPath();
      g.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    const moonX = VIEW.width * 0.78;
    const moonY = 120;
    const halo = g.createRadialGradient(moonX, moonY, 20, moonX, moonY, 190);
    halo.addColorStop(0, 'rgba(255, 235, 210, 0.28)');
    halo.addColorStop(1, 'rgba(255, 235, 210, 0)');
    g.fillStyle = halo;
    g.fillRect(moonX - 190, moonY - 190, 380, 380);
    g.fillStyle = '#f7e8cf';
    g.beginPath();
    g.arc(moonX, moonY, 44, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(200, 178, 160, 0.35)';
    g.beginPath();
    g.arc(moonX - 14, moonY - 8, 10, 0, Math.PI * 2);
    g.arc(moonX + 15, moonY + 12, 7, 0, Math.PI * 2);
    g.fill();
  }

  function drawClouds(camera, time) {
    for (const cloud of clouds) {
      const x = ((cloud.x - camera.x * 0.12 + time * cloud.v) % (VIEW.width + 520)) - 260;
      const y = cloud.y - ((camera.y * 0.05) % VIEW.height);
      g.fillStyle = CLOUD;
      for (let i = 0; i < 4; i += 1) {
        g.beginPath();
        g.ellipse(x + i * cloud.w * 0.22, y + Math.sin(i * 1.7) * 6, cloud.w * (0.34 - i * 0.03), cloud.h * (1 - i * 0.12), 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  }

  function drawFarIsles(camera) {
    for (const isle of farIsles) {
      const x = isle.x - camera.x * 0.22;
      const y = isle.y - camera.y * 0.1;
      g.fillStyle = CLOUD_FAR;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + isle.w, y);
      g.lineTo(x + isle.w * 0.7, y + isle.h);
      g.lineTo(x + isle.w * 0.32, y + isle.h * 0.8);
      g.closePath();
      g.fill();
    }
  }

  /** The face of one block: its colour, a lit top and shaded bottom where they are exposed, and marks. */
  function drawBlock(id, x, y, sx, sy, isBuilt) {
    const block = BLOCKS[id];
    g.fillStyle = block.base;
    g.fillRect(sx, sy, TILE, TILE);

    g.fillStyle = block.glow;
    g.globalAlpha = 0.5;
    g.fillRect(sx, sy, TILE, 3);
    g.globalAlpha = 1;
    g.fillStyle = block.shade;
    g.fillRect(sx, sy + TILE - 4, TILE, 4);

    if (id === STONE) {
      const n = cellNoise(x, y);
      g.strokeStyle = 'rgba(24, 30, 44, 0.45)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(sx + 4 + n * 18, sy + 3);
      g.lineTo(sx + 10 + n * 12, sy + 13 + n * 8);
      g.lineTo(sx + 6 + n * 20, sy + TILE - 4);
      if (n > 0.5) {
        g.moveTo(sx + TILE - 5, sy + 8 + n * 10);
        g.lineTo(sx + 13 + n * 8, sy + 17 + n * 6);
      }
      g.stroke();
      g.fillStyle = 'rgba(190, 205, 230, 0.16)';
      g.fillRect(sx + 3, sy + 6, 5, 3);
    } else if (id === BLOOM) {
      g.fillStyle = block.base;
      g.fillRect(sx, sy + 5, TILE, TILE - 5);
      g.fillStyle = block.glow;
      for (let i = 0; i < 3; i += 1) {
        const n = cellNoise(x * 3 + i, y);
        g.fillRect(sx + 3 + n * 24, sy + 2 + n * 2, 2.5, 6 + n * 3);
      }
      g.fillStyle = '#efe6c8';
      const flower = cellNoise(x + 7, y + 3);
      if (flower > 0.55) g.fillRect(sx + 6 + flower * 18, sy - 3, 3, 3);
    } else if (id === SHARD) {
      const pulse = 0.6 + 0.4 * Math.sin(performance.now() * 0.004 + x);
      g.fillStyle = '#2c2338';
      g.fillRect(sx, sy, TILE, TILE);
      const glow = g.createRadialGradient(sx + TILE / 2, sy + TILE / 2, 2, sx + TILE / 2, sy + TILE / 2, TILE * 1.3);
      glow.addColorStop(0, `rgba(255, 190, 100, ${0.5 * pulse})`);
      glow.addColorStop(1, 'rgba(255, 150, 60, 0)');
      g.fillStyle = glow;
      g.fillRect(sx - TILE, sy - TILE, TILE * 3, TILE * 3);
      g.fillStyle = block.base;
      g.beginPath();
      g.moveTo(sx + TILE / 2, sy + 3);
      g.lineTo(sx + TILE - 5, sy + TILE / 2 + 2);
      g.lineTo(sx + TILE / 2 + 2, sy + TILE - 3);
      g.lineTo(sx + 5, sy + TILE / 2 - 1);
      g.closePath();
      g.fill();
      g.strokeStyle = block.glow;
      g.lineWidth = 1.5;
      g.stroke();
      g.fillStyle = 'rgba(255, 248, 220, 0.85)';
      g.beginPath();
      g.moveTo(sx + TILE / 2, sy + 8);
      g.lineTo(sx + TILE / 2 + 5, sy + TILE / 2);
      g.lineTo(sx + TILE / 2, sy + TILE - 10);
      g.closePath();
      g.fill();
    } else if (id === BEDROCK) {
      g.fillStyle = 'rgba(120, 108, 140, 0.35)';
      g.fillRect(sx + 4, sy + 5, 6, 4);
      g.fillRect(sx + 18, sy + 17, 8, 5);
      g.strokeStyle = 'rgba(8, 6, 12, 0.6)';
      g.beginPath();
      g.moveTo(sx + 2, sy + 2);
      g.lineTo(sx + TILE - 3, sy + TILE - 2);
      g.stroke();
    } else {
      const n = cellNoise(x, y);
      g.fillStyle = block.shade;
      g.globalAlpha = 0.55;
      g.beginPath();
      g.arc(sx + 5 + n * 20, sy + 8 + n * 14, 1.6 + n * 1.6, 0, Math.PI * 2);
      g.arc(sx + 20 - n * 12, sy + 22 - n * 10, 1.2 + n, 0, Math.PI * 2);
      g.fill();
      g.globalAlpha = 1;
      g.fillStyle = id === 3 ? 'rgba(250, 236, 200, 0.5)' : 'rgba(210, 160, 110, 0.35)';
      g.fillRect(sx + 3 + n * 8, sy + 6 + n * 8, 2, 2);
    }

    // A block the digger set down has mortar at its edges, so a built prop reads apart from the rock.
    if (isBuilt) {
      g.strokeStyle = 'rgba(255, 233, 198, 0.34)';
      g.lineWidth = 2;
      g.strokeRect(sx + 2, sy + 2, TILE - 4, TILE - 4);
      g.fillStyle = 'rgba(255, 233, 198, 0.3)';
      g.fillRect(sx + 5, sy + 5, 4, 4);
      g.fillRect(sx + TILE - 9, sy + TILE - 9, 4, 4);
    }
  }

  /** The dark rock behind every hollow in the isle, so a carved room is a cave and not a hole to the sky. */
  function drawCaveBack(game) {
    const { world, camera } = game;
    const x0 = Math.max(0, Math.floor(camera.x / TILE));
    const x1 = Math.min(world.width - 1, Math.ceil((camera.x + VIEW.width) / TILE));
    const far = camera.y + VIEW.height + TILE;
    for (let x = x0; x <= x1; x += 1) {
      const top = world.surface[x] * TILE - camera.y;
      const bottom = world.floor[x] * TILE - camera.y;
      if (bottom < 0 || top > VIEW.height) continue;
      const sx = Math.round(x * TILE - camera.x);
      const grad = g.createLinearGradient(0, top, 0, Math.min(far, bottom));
      grad.addColorStop(0, '#2a2433');
      grad.addColorStop(0.4, '#1e1b2a');
      grad.addColorStop(1, '#12111c');
      g.fillStyle = grad;
      g.fillRect(sx, Math.max(0, top), TILE, Math.min(VIEW.height, bottom) - Math.max(0, top) + 2);
    }
  }

  function drawWorld(game) {
    const { world, camera } = game;
    const x0 = Math.max(0, Math.floor(camera.x / TILE));
    const y0 = Math.max(0, Math.floor(camera.y / TILE));
    const x1 = Math.min(world.width - 1, Math.ceil((camera.x + VIEW.width) / TILE));
    const y1 = Math.min(world.height - 1, Math.ceil((camera.y + VIEW.height) / TILE));
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const i = y * world.width + x;
        const id = world.cells[i];
        if (id === AIR) {
          // Rough rock behind the hollows, so a carved room reads as stone and not as a void.
          if (y > world.surface[x] && y < world.floor[x]) {
            const n = cellNoise(x, y + 91);
            if (n > 0.45) {
              g.fillStyle = `rgba(78, 68, 96, ${0.1 + n * 0.16})`;
              g.beginPath();
              g.ellipse(Math.round(x * TILE - camera.x) + n * TILE, Math.round(y * TILE - camera.y) + (1 - n) * TILE, 4 + n * 9, 2 + n * 5, n * 3, 0, Math.PI * 2);
              g.fill();
            }
          }
          continue;
        }
        const slide = world.slide[i];
        const sx = Math.round(x * TILE - camera.x);
        const sy = Math.round((y - slide) * TILE - camera.y);
        const above = world.get(x, y - 1);
        if (slide > 0) {
          // A short smear over a block on its way down: motion reads at a glance.
          g.fillStyle = BLOCKS[id].glow;
          g.globalAlpha = 0.18 * slide;
          g.fillRect(sx + 5, sy - TILE * 0.85, TILE - 10, TILE * 0.85);
          g.globalAlpha = 0.3 * slide;
          g.fillRect(sx + 5, sy - TILE * 0.45, TILE - 10, TILE * 0.45);
          g.globalAlpha = 1;
        }
        drawBlock(id, x, y, sx, sy, world.built.has(i));
        if (slide > 0 && above !== AIR) {
          g.fillStyle = 'rgba(20, 14, 10, 0.22)';
          g.fillRect(sx, sy - 4, TILE, 4);
        }
      }
      // A soft edge of dust where the isle's surface meets the sky.
      for (let x = x0; x <= x1; x += 1) {
        if (world.get(x, y) === AIR || world.get(x, y - 1) !== AIR) continue;
        if (!BLOCKS[world.get(x, y)].solid) continue;
        g.fillStyle = 'rgba(255, 226, 190, 0.1)';
        g.fillRect(Math.round(x * TILE - camera.x), Math.round(y * TILE - camera.y) - 2, TILE, 2);
      }
    }
  }

  function drawCracks(game) {
    const { dig, camera } = game;
    if (!dig.active || dig.progress <= 0) return;
    const block = BLOCKS[game.world.get(dig.x, dig.y)];
    if (!block.solid || !Number.isFinite(block.hardness)) return;
    const p = Math.min(1, dig.progress / block.hardness);
    const sx = dig.x * TILE - camera.x;
    const sy = dig.y * TILE - camera.y;
    g.strokeStyle = `rgba(16, 12, 18, ${0.25 + p * 0.55})`;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(sx + TILE * 0.5, sy + TILE * (0.5 - p * 0.2));
    g.lineTo(sx + TILE * (0.5 + p * 0.3), sy + TILE * 0.7);
    g.lineTo(sx + TILE * (0.35 - p * 0.1), sy + TILE * (0.85 + p * 0.1));
    g.moveTo(sx + TILE * (0.5 - p * 0.3), sy + TILE * 0.45);
    g.lineTo(sx + TILE * 0.28, sy + TILE * 0.35);
    if (p > 0.5) {
      g.moveTo(sx + TILE * 0.5, sy + TILE * 0.55);
      g.lineTo(sx + TILE * 0.8, sy + TILE * 0.4);
    }
    g.stroke();
  }

  function drawAim(game, mouse) {
    const cell = game.cellAt(mouse.x, mouse.y);
    const id = game.world.get(cell.x, cell.y);
    const block = BLOCKS[id];
    const reachable = game.player.reaches(cell.x, cell.y);
    g.save();
    g.setLineDash([6, 4]);
    g.lineWidth = 2;
    g.strokeStyle = block.hardness === Infinity ? 'rgba(255, 120, 110, 0.75)' : reachable && block.solid ? 'rgba(255, 246, 220, 0.9)' : 'rgba(255, 246, 220, 0.28)';
    g.strokeRect(cell.x * TILE - game.camera.x + 1.5, cell.y * TILE - game.camera.y + 1.5, TILE - 3, TILE - 3);
    g.restore();
  }

  function drawPlayer(game) {
    const b = game.player.body;
    const px = b.x * TILE - game.camera.x;
    const py = b.y * TILE - game.camera.y;
    const w = PLAYER.width * TILE;
    const h = PLAYER.height * TILE;
    const bob = b.onGround ? Math.sin(game.player.state.walked * 7) * 1.2 : 0;
    const face = b.facing >= 0 ? 1 : -1;
    const hurtFlash = game.player.state.hurt > 0 && Math.floor(game.player.state.hurt * 12) % 2 === 0;

    // Lantern light around the keeper.
    const lampX = px + w / 2 + face * 13;
    const lampY = py + h * 0.5;
    const glow = g.createRadialGradient(lampX, lampY, 4, lampX, lampY, 210);
    glow.addColorStop(0, 'rgba(255, 196, 110, 0.30)');
    glow.addColorStop(0.45, 'rgba(255, 168, 90, 0.10)');
    glow.addColorStop(1, 'rgba(255, 150, 70, 0)');
    g.fillStyle = glow;
    g.fillRect(lampX - 210, lampY - 210, 420, 420);

    g.save();
    g.translate(px + w / 2, py + h / 2 + bob);
    g.scale(face, 1);

    // Cloak.
    g.fillStyle = hurtFlash ? '#b8553f' : '#206f6b';
    g.beginPath();
    g.moveTo(-w / 2 + 1, h / 2);
    g.lineTo(-w / 2 - 2, h / 2 - h * 0.36);
    g.quadraticCurveTo(-w / 2 + w * 0.2, -h / 2 + 3, w / 2 - 3, -h / 2 + 5);
    g.lineTo(w / 2 - 1, h / 2);
    g.closePath();
    g.fill();
    g.fillStyle = hurtFlash ? '#d97a5e' : '#2f938c';
    g.fillRect(-w / 2 + 2, h / 2 - h * 0.34, w * 0.42, h * 0.3);

    // Legs and boots.
    const stride = b.onGround && Math.abs(b.vx) > 0.1 ? Math.sin(game.player.state.walked * 7) * 3 : 0;
    g.fillStyle = '#153f42';
    g.fillRect(-7 + stride, h / 2 - 6, 6, 6);
    g.fillRect(1 - stride, h / 2 - 6, 6, 6);

    // Hood and face.
    g.fillStyle = '#e6d7b4';
    g.beginPath();
    g.arc(1, -h * 0.24, 11, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#1a1f2a';
    g.beginPath();
    g.arc(3, -h * 0.23, 7.5, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ffd27a';
    g.fillRect(4, -h * 0.24 - 3, 3, 3);
    g.fillRect(9, -h * 0.24 - 3, 2, 3);

    // Lantern on a short arm.
    g.strokeStyle = '#153f42';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(w / 2 - 5, -2);
    g.lineTo(w / 2 + 8, 2);
    g.stroke();
    g.fillStyle = '#2c2a33';
    g.fillRect(w / 2 + 5, -1, 10, 12);
    g.fillStyle = '#ffcf7d';
    g.fillRect(w / 2 + 7, 2, 6, 7);
    g.restore();
  }

  function drawParticles(game) {
    for (const p of game.particles.list) {
      const a = Math.max(0, p.life / p.max);
      g.globalAlpha = Math.min(1, a * 1.3);
      g.fillStyle = p.color;
      const sx = p.x * TILE - game.camera.x;
      const sy = p.y * TILE - game.camera.y;
      g.fillRect(sx - p.size / 2, sy - p.size / 2, p.size, p.size);
    }
    g.globalAlpha = 1;
  }

  /** The dark of the deep, with the keeper's lantern and every shard burning a hole in it. */
  function drawLight(game) {
    const { camera, world } = game;
    const row = (camera.y + VIEW.height / 2) / TILE;
    const depth = Math.max(0, Math.min(1, (row - 16) / 44));
    const alpha = 0.04 + depth * 0.3;
    dctx.clearRect(0, 0, VIEW.width, VIEW.height);
    dctx.globalCompositeOperation = 'source-over';
    dctx.fillStyle = `rgba(5, 8, 18, ${alpha})`;
    dctx.fillRect(0, 0, VIEW.width, VIEW.height);

    dctx.globalCompositeOperation = 'destination-out';
    const b = game.player.body;
    const lx = (b.x + PLAYER.width / 2) * TILE - camera.x;
    const ly = (b.y + PLAYER.height / 2) * TILE - camera.y;
    const reach = TILE * 14;
    const lamp = dctx.createRadialGradient(lx, ly, 10, lx, ly, reach);
    lamp.addColorStop(0, 'rgba(0,0,0,1)');
    lamp.addColorStop(0.4, 'rgba(0,0,0,0.9)');
    lamp.addColorStop(0.72, 'rgba(0,0,0,0.45)');
    lamp.addColorStop(1, 'rgba(0,0,0,0)');
    dctx.fillStyle = lamp;
    dctx.fillRect(lx - reach, ly - reach, reach * 2, reach * 2);

    for (const shard of world.shards) {
      if (shard.taken) continue;
      const sx = shard.x * TILE - camera.x + TILE / 2;
      const sy = shard.y * TILE - camera.y + TILE / 2;
      if (sx < -120 || sx > VIEW.width + 120 || sy < -120 || sy > VIEW.height + 120) continue;
      const spot = dctx.createRadialGradient(sx, sy, 2, sx, sy, TILE * 3.2);
      spot.addColorStop(0, 'rgba(0,0,0,0.85)');
      spot.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = spot;
      dctx.fillRect(sx - TILE * 3.2, sy - TILE * 3.2, TILE * 6.4, TILE * 6.4);
    }
    dctx.globalCompositeOperation = 'source-over';
    g.drawImage(dark, 0, 0);

    const vignette = g.createRadialGradient(VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.35, VIEW.width / 2, VIEW.height / 2, VIEW.width * 0.72);
    vignette.addColorStop(0, 'rgba(0,0,0,0)');
    vignette.addColorStop(1, 'rgba(4, 6, 12, 0.42)');
    g.fillStyle = vignette;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    if (game.player.state.hurt > 0) {
      g.fillStyle = `rgba(150, 20, 20, ${0.22 * (game.player.state.hurt / 1.4)})`;
      g.fillRect(0, 0, VIEW.width, VIEW.height);
    }
  }

  /** Paint the world for `game` at time `time`, aimed at `mouse`. HUD and screens are drawn after. */
  function draw(game, mouse, time) {
    g.save();
    if (game.run.shake > 0.05) {
      const s = game.run.shake;
      g.translate(Math.sin(time * 61) * s, Math.cos(time * 47) * s * 0.7);
    }
    drawSky(time);
    drawClouds(game.camera, time);
    drawFarIsles(game.camera);
    drawCaveBack(game);
    drawWorld(game);
    drawCracks(game);
    drawParticles(game);
    drawPlayer(game);
    if (game.run.mode === MODE_PLAY) drawAim(game, mouse);
    g.restore();
    drawLight(game);
  }

  return { draw };
}
