// A tiny seeded RNG (mulberry32) so a screenshot seed always stages the
// same scene, and so the game never depends on Math.random for its layout.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number in [min, max) from the seeded stream. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one element of an array from the seeded stream. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
