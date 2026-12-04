// Starfall Survey — deterministic randomness: one small seeded generator, so the
// same seed always builds the same star map, the same finds and the same frames.

/** Mulberry32: a tiny seeded PRNG with a full 32-bit period for our map sizes. */
export function makeRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A stable 32-bit hash of a short string, for turning a seed word into a number. */
export function hashSeed(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** A number in [min, max) from a random function. */
export function range(rand, min, max) {
  return min + rand() * (max - min);
}

/** An integer in [min, max] from a random function. */
export function rangeInt(rand, min, max) {
  return min + Math.floor(rand() * (max - min + 1));
}

/** A shuffled copy of an array (Fisher-Yates), driven by the given random function. */
export function shuffled(rand, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** One element of an array, chosen by the given random function. */
export function pick(rand, items) {
  return items[Math.floor(rand() * items.length)];
}
