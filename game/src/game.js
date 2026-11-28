// The rules of a run: the isle, the digger, the blocks carried, the shards brought up, the clock and
// the score, and how a run ends (every shard dug, buried, or lost to the sky). One step pours the
// ground, moves the digger, and works the block under the mouse or in front of the pick.
import { BLOCKS, BLOOM, DIG_SCORE, HOTBAR, LOAM, SAND, SHARDS, SHARD, STONE, TILE, VIEW } from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';
import { createParticles } from './particles.js';
import { createAudio } from './audio.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export function createGame(random) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const particles = createParticles(random);
  const audio = createAudio();
  const camera = { x: 0, y: 0 };
  const run = {
    mode: MODE_TITLE,
    time: 0,
    score: 0,
    shards: 0,
    depth: 0,
    deepest: 0,
    slot: 0,
    carried: { [LOAM]: 12, [SAND]: 6, [STONE]: 0 },
    dug: 0,
    placed: 0,
    collapses: 0,
    shake: 0,
    toast: '',
    toastTime: 0,
    reason: '',
  };
  const dig = { x: -999, y: -999, progress: 0, active: false };
  let placeClock = 0;

  function toast(text, seconds = 1.6) {
    run.toast = text;
    run.toastTime = seconds;
  }

  /** Start a fresh isle: a new world from the same seeded generator, the digger on its crown. */
  function reset() {
    world.generate();
    const x = Math.floor(world.width / 2);
    player.spawn(x, world.topAt(x));
    particles.clear();
    Object.assign(run, {
      mode: MODE_TITLE,
      time: 0,
      score: 0,
      shards: 0,
      depth: 0,
      deepest: 0,
      slot: 0,
      carried: { [LOAM]: 12, [SAND]: 6, [STONE]: 0 },
      dug: 0,
      placed: 0,
      collapses: 0,
      shake: 0,
      toast: '',
      toastTime: 0,
      reason: '',
    });
    dig.x = -999;
    dig.y = -999;
    dig.progress = 0;
    dig.active = false;
    snapCamera();
  }

  /** Center the view on the digger at once (used on spawn and by the staged scenes). */
  function snapCamera() {
    const b = player.body;
    const tx = (b.x + 0.4) * TILE - VIEW.width / 2;
    const ty = (b.y + 0.8) * TILE - VIEW.height / 2;
    camera.x = clampX(tx);
    camera.y = clampY(ty);
  }

  function clampX(x) {
    return Math.max(0, Math.min(world.width * TILE - VIEW.width, x));
  }

  function clampY(y) {
    return Math.max(-VIEW.height * 0.25, Math.min(world.height * TILE - VIEW.height, y));
  }

  /** Ease the camera toward the digger, and let it lead a little in the direction of travel. */
  function follow(rate) {
    const b = player.body;
    const tx = clampX((b.x + 0.4) * TILE - VIEW.width / 2 + b.vx * 14);
    const ty = clampY((b.y + 0.8) * TILE - VIEW.height / 2);
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
  }

  /** The block under a point of the screen. */
  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  function addScore(amount) {
    run.score += amount;
  }

  /** Break a block the digger has finished working on; spends score and shards on the right block. */
  function breakAt(cx, cy) {
    const id = world.get(cx, cy);
    const block = BLOCKS[id];
    if (!block.solid || block.hardness === Infinity || !player.reaches(cx, cy)) return false;
    world.dig(cx, cy);
    run.dug += 1;
    particles.burst(cx, cy, block.glow ?? block.base, 8);
    if (id === SHARD) {
      const shard = world.shards.find((s) => s.x === cx && s.y === cy);
      if (shard && !shard.taken) {
        shard.taken = true;
        run.shards += 1;
        addScore(shard.value);
        particles.sparks(cx, cy, 26);
        audio.shard();
        if (run.shards >= SHARDS) win();
        else toast(`Emberglass ${run.shards} of ${SHARDS}`, 2);
      }
    } else {
      addScore(id === STONE ? DIG_SCORE.stone : DIG_SCORE.soft);
      if (id === BLOOM) run.carried[LOAM] += 1;
      else if (id in run.carried) run.carried[id] += 1;
      audio.digBreak(id);
    }
    return true;
  }

  /** Put the chosen block down, if it is carried, empty, empty-handed and not inside the digger. */
  function placeAt(cx, cy) {
    const id = HOTBAR[run.slot];
    if (run.carried[id] <= 0) {
      toast('No ' + BLOCKS[id].name.toLowerCase() + ' left', 1.1);
      return false;
    }
    if (!player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    particles.burst(cx, cy, BLOCKS[id].glow, 5);
    audio.place();
    return true;
  }

  /** Hold-to-dig: work the aimed block, or the one in front with F, and break it when it gives. */
  function updateDig(dt, controls) {
    let target = null;
    if (controls.mouseDig) target = cellAt(controls.mouse.x, controls.mouse.y);
    else if (controls.keyDig) target = player.frontCell();
    if (!target) {
      dig.active = false;
      dig.progress = 0;
      return;
    }
    const id = world.get(target.x, target.y);
    const block = BLOCKS[id];
    if (!block.solid || block.hardness === Infinity || !player.reaches(target.x, target.y)) {
      dig.active = false;
      dig.progress = 0;
      if (controls.mouseDig && block.hardness === Infinity) toast('Rimrock cannot be broken', 0.9);
      return;
    }
    if (dig.x !== target.x || dig.y !== target.y) {
      dig.x = target.x;
      dig.y = target.y;
      dig.progress = 0;
    }
    dig.active = true;
    dig.progress += dt;
    audio.digTick(block.hardness > 0.3);
    if (dig.progress >= block.hardness) {
      breakAt(target.x, target.y);
      dig.progress = 0;
    }
  }

  function updatePlace(dt, controls) {
    placeClock = Math.max(0, placeClock - dt);
    if (!controls.place || placeClock > 0) return;
    const target = controls.mousePlace ? cellAt(controls.mouse.x, controls.mouse.y) : player.frontCell();
    if (placeAt(target.x, target.y)) placeClock = 0.12;
  }

  function win() {
    run.mode = MODE_WON;
    run.deepest = Math.max(run.deepest, run.depth);
    audio.heartDone();
    setTimeout(() => audio.win(), 120);
  }

  function lose(reason) {
    run.mode = MODE_LOST;
    run.reason = reason;
    player.state.lives = Math.max(0, player.state.lives);
    audio.lose();
  }

  /** One step of play. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) {
      particles.update(dt);
      return;
    }
    run.time += dt;
    run.shake = Math.max(0, run.shake - dt * 4);
    if (run.toastTime > 0) run.toastTime -= dt;
    if (controls.slot >= 0) run.slot = controls.slot;

    const livesBefore = player.state.lives;
    const pour = world.settle(dt, (x, y) => player.occupies(x, y));
    const moved = pour.moved;
    if (moved > 0) {
      audio.pour(moved);
      run.shake = Math.max(run.shake, Math.min(4.5, moved * 0.22));
      if (moved > 8) run.collapses += 1;
      if (Math.random() < 0.35) {
        const b = player.body;
        particles.dust(Math.floor(b.x) - 1 + Math.random() * 3, Math.floor(b.y) - 1.2 + Math.random(), 2);
      }
    }
    if (pour.heavy > 0 && player.takeHit('struck')) {
      audio.hurt();
      run.shake = Math.max(run.shake, 5);
      particles.dust(player.body.x, player.body.y - 0.6, 10);
      toast('Struck by the fall', 1.4);
    }
    player.settleOut();
    if (player.state.lives < livesBefore) {
      audio.hurt();
      run.shake = 6;
      particles.dust(player.body.x, player.body.y, 12);
      toast('Buried!', 1.2);
      if (player.state.lives <= 0) {
        lose('Buried under the fall');
        return;
      }
    }

    player.update(dt, controls.move, controls.jump);
    particles.update(dt);
    updateDig(dt, controls);
    updatePlace(dt, controls);

    const column = Math.max(0, Math.min(world.width - 1, Math.floor(player.body.x + 0.4)));
    run.depth = Math.max(0, Math.floor(player.body.y + 0.8) - world.surface[column]);
    run.deepest = Math.max(run.deepest, run.depth);

    if (player.body.y > world.height + 1) {
      lose('Lost to the sky');
      return;
    }
    if (player.body.y < -3) player.body.y = -3;
    follow(0.16);
  }

  reset();
  return {
    world,
    player,
    run,
    camera,
    particles,
    audio,
    dig,
    reset,
    step,
    follow,
    snapCamera,
    cellAt,
    breakAt,
    placeAt,
    toast,
    /** Stage the game for a scene: the isle is already generated, the loop will not run it. */
    stage(mode) {
      run.mode = mode;
      snapCamera();
    },
  };
}
