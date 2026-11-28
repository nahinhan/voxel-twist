// Every tuning number of Loamfall in one place: the size of the sky and the isle, the block kinds
// and how each behaves, the digger's body and reach, and how fast the ground gives way.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface in pixels; the canvas is scaled to fit the window. */
export const VIEW = { width: 1280, height: 720 };
/** One block on screen, in pixels. */
export const TILE = 32;
/** The world in blocks: the sky above, the isle in the middle, the void below. */
export const WORLD = { width: 78, height: 92 };
/** How long a loose block takes to drop one block. */
export const FALL_PERIOD = 0.085;
/** The digger's body and how it moves, in blocks and seconds. */
export const PLAYER = { width: 0.8, height: 1.6, speed: 6.4, jump: 12.6, gravity: 34, reach: 4.8 };
/** Lives, and how long a hit leaves the digger untouchable. */
export const LIVES = 3;
export const HURT_COOLDOWN = 1.4;
/** How many emberglass shards an isle hides, and their score by depth rank. */
export const SHARDS = 6;
export const SHARD_SCORE = [150, 250, 350, 450, 600, 800];
/** Score for breaking a block, by how much work it took. */
export const DIG_SCORE = { soft: 2, stone: 6 };
export const BEST_KEY = 'loamfall-best';

export const AIR = 0;
export const BLOOM = 1;
export const LOAM = 2;
export const SAND = 3;
export const STONE = 4;
export const SHARD = 5;
export const BEDROCK = 6;

/**
 * Each block: its name, the colours its face is drawn from, whether it blocks movement, whether it
 * pours down when nothing holds it up, how long it takes to dig out, and whether it can be placed.
 */
export const BLOCKS = [
  { id: AIR, name: 'Air', base: null, shade: null, glow: null, solid: false, loose: false, hardness: 0, place: false },
  { id: BLOOM, name: 'Bloom', base: '#4e9464', shade: '#2f6647', glow: '#8ed6a2', solid: true, loose: true, hardness: 0.1, place: false },
  { id: LOAM, name: 'Loam', base: '#8a5734', shade: '#5f3a22', glow: '#b47a4c', solid: true, loose: true, hardness: 0.12, place: true },
  { id: SAND, name: 'Grit', base: '#cbae74', shade: '#a4864f', glow: '#e8d29a', solid: true, loose: true, hardness: 0.1, place: true },
  { id: STONE, name: 'Slagstone', base: '#59647d', shade: '#3b4457', glow: '#7c8aa6', solid: true, loose: false, hardness: 0.42, place: true },
  { id: SHARD, name: 'Emberglass', base: '#ff9f43', shade: '#b85f16', glow: '#ffd694', solid: true, loose: false, hardness: 0.34, place: false },
  { id: BEDROCK, name: 'Rimrock', base: '#3b3350', shade: '#241e33', glow: '#5c5178', solid: true, loose: false, hardness: Infinity, place: false },
];

/** The blocks the digger can put down, in hotbar order. */
export const HOTBAR = [LOAM, SAND, STONE];

/** How deep the isle is at its thickest, and where its crown sits. */
export const ISLE = { thickness: 58, crown: 12 };
