// The isle's block grid: a floating lens of earth generated from a seed, reading and writing cells,
// digging and placing, and the twist. Every loose block with nothing under it pours down one block
// every FALL_PERIOD, so a hole you open fills itself from above and the way back closes.
import { AIR, BEDROCK, BLOOM, BLOCKS, FALL_PERIOD, ISLE, LOAM, SAND, SHARD, SHARD_SCORE, STONE, WORLD } from './config.js';

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  /** How far a block is still sliding down into its cell, 1 at the start of the drop, 0 when it rests. */
  const slide = new Float32Array(w * h);
  /** How many blocks a block has fallen in one unbroken drop, which is how hard it lands. */
  const drop = new Uint8Array(w * h);
  const surface = new Int16Array(w);
  const floor = new Int16Array(w);
  /** Cells the digger put down itself, so a prop reads as masonry and not as native rock. */
  const built = new Set();
  const shards = [];
  /** Each column gives way on its own slightly different beat, so a bank pours raggedly. */
  const columnClock = new Float32Array(w);
  const columnPeriod = new Float32Array(w);

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => {
    if (!inside(x, y)) return false;
    return BLOCKS[cells[index(x, y)]].solid;
  };
  const loose = (x, y) => inside(x, y) && BLOCKS[cells[index(x, y)]].loose;
  const hardness = (x, y) => (inside(x, y) ? BLOCKS[cells[index(x, y)]].hardness : Infinity);

  /** The top and the bottom block of the isle in a column. */
  function bounds(x) {
    const crown = Math.round(ISLE.crown + 2.4 * Math.sin(x * 0.21) + 1.5 * Math.sin(x * 0.071 + 1.4));
    const t = Math.min(1, Math.abs((x - (w - 1) / 2) / (w / 2)));
    const lens = Math.sqrt(Math.max(0, 1 - t * t));
    const wobble = 3.2 * Math.sin(x * 0.33 + 0.6) + 2.1 * Math.sin(x * 0.13);
    return { top: Math.max(6, Math.min(17, crown)), bottom: Math.min(h - 3, crown + Math.max(3, Math.round(ISLE.thickness * Math.pow(lens, 0.85) + wobble))) };
  }

  /** Paint a lens-shaped pocket of `id` over the stone, and returns the cells it claimed. */
  function pocket(cx, cy, rx, ry, id) {
    for (let dy = -ry; dy <= ry; dy += 1) {
      for (let dx = -rx; dx <= rx; dx += 1) {
        const taper = 1 - (dx * dx) / (rx * rx + 0.4) - (dy * dy) / (ry * ry + 0.4);
        if (taper <= 0 || random() > taper * 1.15) continue;
        if (get(cx + dx, cy + dy) === STONE) set(cx + dx, cy + dy, id);
      }
    }
  }

  /** Tunnel a wandering cave through the stone, one block tall and a block or two wide of a walk. */
  function cave(cx, cy, steps) {
    let x = cx;
    let y = cy;
    for (let i = 0; i < steps; i += 1) {
      const id = get(x, y);
      if (id === STONE || id === LOAM || id === SAND) set(x, y, AIR);
      if (get(x, y + 1) !== BEDROCK && random() < 0.35) set(x, y + 1, AIR);
      x += random() < 0.5 ? -1 : 1;
      y += random() < 0.42 ? 1 : random() < 0.2 ? -1 : 0;
      x = Math.max(4, Math.min(w - 5, x));
      const { top, bottom } = bounds(x);
      y = Math.max(top + 6, Math.min(bottom - 2, y));
    }
  }

  function generate() {
    cells.fill(AIR);
    slide.fill(0);
    drop.fill(0);
    built.clear();
    shards.length = 0;
    for (let x = 0; x < w; x += 1) {
      columnClock[x] = random() * FALL_PERIOD;
      columnPeriod[x] = FALL_PERIOD * (0.78 + random() * 0.55);
    }

    for (let x = 0; x < w; x += 1) {
      const { top, bottom } = bounds(x);
      surface[x] = top;
      floor[x] = bottom;
      for (let y = top; y <= bottom; y += 1) {
        const depth = y - top;
        let id;
        if (x < 2 || x >= w - 2) id = BEDROCK;
        else if (depth === 0) id = BLOOM;
        else if (depth < 3) id = LOAM;
        else if (depth < 9) id = random() < 0.55 ? LOAM : SAND;
        else id = STONE;
        set(x, y, id);
      }
    }

    // Beds of grit and pockets of loam lying between the stone, which pour when they are opened.
    for (let i = 0; i < 26; i += 1) {
      const x = random.int(4, w - 5);
      const { top, bottom } = bounds(x);
      if (bottom - top < 16) continue;
      const y = random.int(top + 9, bottom - 3);
      pocket(x, y, random.int(2, 5), random.int(1, 2), random() < 0.6 ? SAND : LOAM);
    }

    // Caves, hollowed out before the shards are set, so a shard's stone wall can close one off.
    for (let i = 0; i < 5; i += 1) {
      const x = random.int(8, w - 9);
      const { top, bottom } = bounds(x);
      cave(x, top + Math.round((bottom - top) * random.range(0.35, 0.7)), random.int(26, 52));
    }

    // The emberglass shards, one under the other with stone packed around them, deeper is richer.
    for (let i = 0; i < SHARD_SCORE.length; i += 1) {
      const x = Math.max(5, Math.min(w - 6, Math.round(((i + 0.5) / SHARD_SCORE.length) * w + random.range(-5, 5))));
      const { top, bottom } = bounds(x);
      const depth = Math.round((bottom - top - 4) * (0.32 + (i / SHARD_SCORE.length) * 0.62));
      const y = Math.max(top + 5, Math.min(bottom - 2, top + depth));
      for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) set(x + dx, y + dy, STONE);
      set(x, y, SHARD);
      shards.push({ x, y, value: SHARD_SCORE[i], taken: false });
      floor[x] = Math.max(floor[x], y + 1);
    }
  }

  /** Break a block; returns its id (air when the block cannot be broken or there is none). */
  function dig(x, y) {
    if (!inside(x, y)) return AIR;
    const id = cells[index(x, y)];
    const block = BLOCKS[id];
    if (!block.solid || block.hardness === Infinity) return AIR;
    set(x, y, AIR);
    drop[index(x, y)] = 0;
    built.delete(index(x, y));
    slide[index(x, y)] = 0;
    drop[index(x, y)] = 0;
    return id;
  }

  /** Put a block in an empty cell; false when the cell is taken or outside the world. */
  function place(x, y, id) {
    if (!inside(x, y) || cells[index(x, y)] !== AIR) return false;
    set(x, y, id);
    built.add(index(x, y));
    return true;
  }

  /**
   * The twist: one pass over the grid drops loose blocks into the air under them. Each column gives up
   * one block a pass, the lowest first, so a bank drains as a trickle of tumbling blocks instead of one
   * rigid slab. A block that would land on the digger stops where it is and piles on his head, so he can
   * sink through the pour; leave the shaft and the pile comes down behind him.
   */
  function pourColumn(x, blockedBy) {
    for (let y = h - 2; y >= 0; y -= 1) {
      const i = index(x, y);
      if (!BLOCKS[cells[i]].loose) continue;
      if (cells[i + w] !== AIR) continue;
      if (blockedBy && blockedBy(x, y + 1)) return { moved: 0, heavy: drop[i] + 1 >= 3 ? 1 : 0 };
      cells[i + w] = cells[i];
      cells[i] = AIR;
      slide[i + w] = 1;
      slide[i] = 0;
      drop[i + w] = Math.min(255, drop[i] + 1);
      drop[i] = 0;
      return { moved: 1, heavy: 0 };
    }
    return { moved: 0, heavy: 0 };
  }

  /**
   * Advance the pour clock and the slide of each block that fell. `blockedBy(x, y)` says a cell the
   * ground may not fall into, which is where the digger is. Returns how many moved and how many heavy
   * blocks stopped on the digger.
   */
  function settle(dt, blockedBy) {
    for (let i = 0; i < slide.length; i += 1) {
      if (slide[i] > 0) slide[i] = Math.max(0, slide[i] - dt / FALL_PERIOD);
    }
    let moved = 0;
    let heavy = 0;
    for (let x = 1; x < w - 1; x += 1) {
      columnClock[x] += dt;
      while (columnClock[x] >= columnPeriod[x]) {
        columnClock[x] -= columnPeriod[x];
        const pass = pourColumn(x, blockedBy);
        moved += pass.moved;
        heavy += pass.heavy;
      }
    }
    return { moved, heavy };
  }

  /** The first solid block of a column, from the sky down, or the world's floor. */
  function topAt(x) {
    for (let y = 0; y < h; y += 1) if (solid(x, y)) return y;
    return h - 1;
  }

  /** How many blocks the isle holds, and how many of them are still loose: used for the collapse warning. */
  function looseBlocks() {
    let count = 0;
    for (let i = 0; i < cells.length; i += 1) if (BLOCKS[cells[i]].loose) count += 1;
    return count;
  }

  generate();
  return {
    width: w,
    height: h,
    surface,
    floor,
    shards,
    cells,
    slide,
    drop,
    built,
    get,
    set,
    solid,
    loose,
    hardness,
    dig,
    place,
    settle,
    topAt,
    looseBlocks,
    generate,
    index,
    inBounds: inside,
  };
}
