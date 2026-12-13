// random.js: a tiny seeded RNG (mulberry32) so a run, a map and a screenshot
// stage are reproducible from one seed, and the game never touches Math.random
// for anything that shapes play.
export function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [min, max] inclusive. */
export function rollInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** One element of `items`, uniformly. */
export function pickOne(rng, items) {
  return items[Math.floor(rng() * items.length)];
}

/** A shuffled copy of `items` (Fisher-Yates, driven by the seeded rng). */
export function shuffle(rng, items) {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** `count` distinct elements of `items`, in shuffled order. */
export function pickDistinct(rng, items, count) {
  return shuffle(rng, items).slice(0, Math.min(count, items.length));
}
