// A small seeded random number generator (mulberry32): one seed gives one isle, and the same seed
// always gives the same one, which is what makes the screenshot scenes repeatable.

export function createRandom(seed) {
  let a = seed | 0;
  function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  random.range = (lo, hi) => lo + random() * (hi - lo);
  random.int = (lo, hi) => Math.floor(lo + random() * (hi - lo + 1));
  random.pick = (list) => list[Math.floor(random() * list.length)];
  return random;
}

/** A stable 0 to 1 value for a cell, so a block's speckles never flicker. */
export function cellNoise(x, y) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
