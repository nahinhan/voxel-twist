// The staged scenes behind ?shot=title|collapse|depths|won. Each one builds a real moment on the real
// isle with the real rules — a room in the stone, a ceiling of grit giving way, props already stood up
// — then leaves the game paused on that frame for a screenshot.
import { AIR, BEDROCK, LOAM, SAND, SHARD, SHARD_SCORE, STONE, STEP, PLAYER } from './config.js';
import { MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

const IDLE = { move: 0, jump: false, slot: -1, mouseDig: false, keyDig: false, place: false, mousePlace: false, mouse: { x: 0, y: 0 } };

/** Run real play for a number of seconds with the given controls. */
function play(game, seconds, controls = {}) {
  for (let t = 0; t < seconds; t += STEP) game.step(STEP, { ...IDLE, ...controls });
}

/** Hollow a room out of the isle, leaving rimrock where it stands. */
function carve(game, cx, cy, halfW, halfH) {
  for (let y = cy - halfH; y <= cy + halfH; y += 1) {
    for (let x = cx - halfW; x <= cx + halfW; x += 1) {
      if (game.world.get(x, y) !== BEDROCK) game.world.set(x, y, AIR);
    }
  }
}

/** Pack stone back around a staged room, so the frame shows one room and not a dozen chance pockets. */
function shore(game, cx, cy, halfW, halfH) {
  for (let y = cy - halfH - 8; y <= cy + halfH + 8; y += 1) {
    for (let x = cx - halfW - 8; x <= cx + halfW + 8; x += 1) {
      const inRoom = y >= cy - halfH && y <= cy + halfH && x >= cx - halfW && x <= cx + halfW;
      if (!inRoom && game.world.get(x, y) === AIR) game.world.set(x, y, STONE);
    }
  }
}

/** Stand the digger on a block rather than dropping it in. */
function stand(game, x, y) {
  const b = game.player.body;
  b.x = x + 0.5 - PLAYER.width / 2;
  b.y = y - PLAYER.height - 0.001;
  b.vx = 0;
  b.vy = 0;
  b.onGround = true;
  b.facing = 1;
}

/** A shard that can be seen and picked, set in stone at a spot the room's maker chose. */
function setShard(game, x, y, index) {
  game.world.set(x, y, SHARD);
  const existing = game.world.shards.find((s) => s.x === x && s.y === y);
  if (existing) existing.taken = false;
  else game.world.shards.push({ x, y, value: SHARD_SCORE[index], taken: false });
}

/** Snap the view on the digger, then lift it so the room's roof and the pour are both in frame. */
function frame(game, lift = 0) {
  game.snapCamera();
  game.camera.y = Math.max(-140, game.camera.y - lift);
}

/** How deep a column of the isle can go before the sky below it. */
function roomDepth(game, x, want) {
  const top = game.world.surface[Math.max(0, Math.min(game.world.width - 1, x))];
  const bottom = game.world.floor[Math.max(0, Math.min(game.world.width - 1, x))];
  return Math.max(top + 6, Math.min(bottom - 4, top + want));
}

/**
 * Set `game` to the named scene, returning the best score the screen shows. Any other name is the
 * title, which is also what a plain visit shows.
 */
export function stageShot(name, game) {
  game.reset();
  const run = game.run;
  const cx = Math.floor(game.world.width / 2);

  if (name === 'collapse') {
    const cy = roomDepth(game, cx, 19);
    carve(game, cx, cy, 6, 4);
    shore(game, cx, cy, 6, 4);
    for (let x = cx - 6; x <= cx + 6; x += 1) {
      game.world.set(x, cy + 5, STONE);
      game.world.set(x, cy - 5, STONE);
      for (let y = cy - 12; y <= cy - 6; y += 1) game.world.set(x, y, SAND);
    }
    // A slagstone prop the keeper built on the left holds the roof up over his own dig.
    for (let y = cy + 4; y >= cy - 4; y -= 1) game.world.place(cx - 5, y, STONE);
    for (let y = cy + 4; y >= cy - 1; y -= 1) game.world.place(cx - 4, y, STONE);
    // A shard set in the right wall, stone-packed so it reads as buried and not floating.
    for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) game.world.set(cx + 6 + dx, cy + 1 + dy, STONE);
    setShard(game, cx + 6, cy + 2, 3);
    stand(game, cx - 2, cy + 5);
    run.mode = MODE_PLAY;
    run.time = 96;
    run.score = 1870;
    run.shards = 2;
    run.deepest = cy - game.world.surface[cx];
    run.depth = run.deepest;
    run.carried[LOAM] = 9;
    run.carried[SAND] = 3;
    run.carried[STONE] = 4;
    run.slot = 2;
    run.dug = 128;
    run.placed = 17;
    // The keeper has broken the roof into the grit bed above: it is pouring through the hole.
    for (let x = cx; x <= cx + 4; x += 1) game.world.dig(x, cy - 5);
    for (let i = 0; i < 14; i += 1) game.particles.dust(cx + 2, cy - 5, 3);
    play(game, 0.34);
    // The blocks that have already come down, heaped under the hole.
    game.world.set(cx + 1, cy + 4, SAND);
    game.world.set(cx + 2, cy + 4, SAND);
    game.world.set(cx + 3, cy + 4, SAND);
    game.world.set(cx + 2, cy + 3, SAND);
    run.depth = cy - game.world.surface[cx];
    run.deepest = Math.max(run.deepest, run.depth);
    game.toast('Emberglass 2 of 6', 3);
    frame(game, 92);
    return 0;
  }

  if (name === 'depths') {
    const cy = roomDepth(game, cx, 34);
    carve(game, cx, cy, 7, 5);
    shore(game, cx, cy, 7, 5);
    for (let x = cx - 7; x <= cx + 7; x += 1) {
      game.world.set(x, cy + 6, STONE);
      game.world.set(x, cy - 6, STONE);
      for (let y = cy - 13; y <= cy - 7; y += 1) game.world.set(x, y, SAND);
    }
    // Props the keeper built: slagstone pillars either side of the pour, and a stair up the left wall.
    for (const px of [cx - 3, cx + 4]) {
      for (let y = cy + 5; y >= cy - 5; y -= 1) game.world.place(px, y, STONE);
    }
    for (let i = 0; i < 4; i += 1) {
      game.world.place(cx - 7 + i, cy + 5 - i, STONE);
      if (i < 3) game.world.place(cx - 7 + i, cy + 4 - i, LOAM);
    }
    // The roof is open between the props and the grit bed above is pouring through.
    for (let x = cx; x <= cx + 3; x += 1) game.world.dig(x, cy - 6);
    for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) game.world.set(cx + 6 + dx, cy + 4 + dy, STONE);
    setShard(game, cx + 6, cy + 4, 5);
    for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) game.world.set(cx - 6 + dx, cy + 4 + dy, STONE);
    setShard(game, cx - 6, cy + 4, 4);
    stand(game, cx - 2, cy + 6);
    run.mode = MODE_PLAY;
    run.time = 214;
    run.score = 3260;
    run.shards = 4;
    run.deepest = cy - game.world.surface[cx];
    run.depth = run.deepest;
    run.carried[LOAM] = 14;
    run.carried[SAND] = 1;
    run.carried[STONE] = 7;
    run.slot = 2;
    run.dug = 246;
    run.placed = 41;
    for (let i = 0; i < 8; i += 1) game.particles.dust(cx + 0.5, cy - 6, 3);
    game.toast('Emberglass 4 of 6', 3);
    play(game, 0.42);
    game.world.set(cx, cy + 5, SAND);
    game.world.set(cx + 1, cy + 5, SAND);
    game.world.set(cx, cy + 4, SAND);
    game.world.set(cx + 3, cy + 5, SAND);
    run.depth = cy - game.world.surface[cx];
    game.toast('Emberglass 4 of 6', 3);
    game.player.state.lives = 3;
    game.player.state.hurt = 0;
    frame(game, 100);
    return 0;
  }

  if (name === 'won') {
    const cy = roomDepth(game, cx, 30);
    carve(game, cx, cy, 7, 3);
    shore(game, cx, cy, 7, 3);
    for (let x = cx - 7; x <= cx + 7; x += 1) game.world.set(x, cy + 4, STONE);
    stand(game, cx - 1, cy + 4);
    run.mode = MODE_WON;
    run.time = 338;
    run.score = 5480;
    run.shards = 6;
    run.deepest = cy - game.world.surface[cx] + 6;
    run.depth = run.deepest;
    run.dug = 388;
    run.placed = 52;
    run.collapses = 9;
    frame(game, 30);
    return 5120;
  }

  run.mode = MODE_TITLE;
  game.snapCamera();
  return 4380;
}
