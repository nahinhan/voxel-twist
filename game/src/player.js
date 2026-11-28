// The digger: a small hooded lantern-keeper whose box walks, jumps and falls through the block grid,
// stopped by solid blocks on each axis in turn. It also knows how to be shoved out of a pile that has
// just poured onto it, and how many lives it has left.
import { HURT_COOLDOWN, LIVES, PLAYER } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onGround: false, facing: 1 };
  const state = { lives: LIVES, hurt: 0, lastHurt: '', steps: 0, walked: 0 };

  function spawn(x, y) {
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = y - PLAYER.height - 0.01;
    body.vx = 0;
    body.vy = 0;
    body.onGround = false;
    body.facing = 1;
    state.lives = LIVES;
    state.hurt = 0;
    state.lastHurt = '';
    state.steps = 0;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    }
    return false;
  }

  /** Take a hit if the digger is not still reeling from the last one; true when a life was lost. */
  function takeHit(reason) {
    if (state.hurt > 0) return false;
    state.lives -= 1;
    state.hurt = HURT_COOLDOWN;
    state.lastHurt = reason;
    return true;
  }

  /**
   * Advance one step with `move` (-1, 0, 1) and `jump`. A one-block step up is climbed without a
   * jump, so rubble and a closing shaft can be walked out of.
   */
  function update(dt, move, jump) {
    if (state.hurt > 0) state.hurt = Math.max(0, state.hurt - dt);
    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;
    if (jump && body.onGround) body.vy = -PLAYER.jump;
    body.vy = Math.min(body.vy + PLAYER.gravity * dt, 34);

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) {
      body.x = nx;
      state.walked += Math.abs(body.vx * dt);
    } else if (body.onGround && !blocked(body.x + Math.sign(move) * 0.06, body.y - 1.02)) {
      body.y -= 1.02; // a single block of rubble is a step, not a wall
      body.x += Math.sign(move) * 0.06;
    } else body.vx = 0;

    const ny = body.y + body.vy * dt;
    body.onGround = false;
    if (!blocked(body.x, ny)) body.y = ny;
    else {
      if (body.vy > 0) {
        body.y = Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001;
        body.onGround = true;
        state.steps += 1;
      } else body.y = Math.ceil(ny);
      body.vy = 0;
    }
    if (body.x < -2 || body.x > world.width + 2) body.x = Math.max(-2, Math.min(world.width + 2, body.x));
  }

  /**
   * After the ground has poured, shove the digger out of any block that landed on it and take a hit
   * for the trouble. Being lifted by a pile is free; being packed in on both sides is not.
   */
  function settleOut() {
    if (!blocked(body.x, body.y)) return false;
    for (let lift = 0.08; lift <= 3; lift += 0.08) {
      if (!blocked(body.x, body.y - lift)) {
        body.y -= lift;
        body.vy = Math.min(0, body.vy);
        if (lift > 0.6) takeHit('crushed');
        return true;
      }
    }
    for (let sink = 0.08; sink <= 3; sink += 0.08) {
      if (!blocked(body.x, body.y + sink)) {
        body.y += sink;
        body.vy = 0;
        takeHit('crushed');
        return true;
      }
    }
    takeHit('buried');
    return false;
  }

  /** Whether a block is close enough to the digger's middle to touch. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** Whether a block would stand inside the digger's body. */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  /** The cells the digger's body holds, which falling ground may not pour into. */
  function occupies(cx, cy) {
    return overlaps(cx, cy);
  }

  /** The block in front of the digger's chest, for keyboard digging. */
  function frontCell() {
    const cx = Math.floor(body.x + PLAYER.width / 2 + body.facing * 0.9);
    const cy = Math.floor(body.y + PLAYER.height * 0.65);
    return { x: cx, y: cy };
  }

  /** The block under the digger's feet, for digging straight down by keyboard. */
  function footCell() {
    return { x: Math.floor(body.x + PLAYER.width / 2), y: Math.floor(body.y + PLAYER.height + 0.2) };
  }

  return { body, state, spawn, update, settleOut, takeHit, reaches, overlaps, occupies, frontCell, footCell, blocked };
}
