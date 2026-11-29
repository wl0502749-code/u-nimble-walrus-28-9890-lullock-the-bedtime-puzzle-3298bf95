// A small seeded random source (mulberry32) so a session can be replayed exactly:
// the same seed always shuffles the rings the same way, which is how the screenshots
// are staged and how a played-through session can be checked.
export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** An integer in [0, count) from `rand`. */
export function pickInt(rand, count) {
  return Math.floor(rand() * count);
}

/** A fresh array of `count` slots shuffled with `rand` (Fisher-Yates). */
export function shuffledRange(rand, count) {
  const items = Array.from({ length: count }, (_, index) => index);
  for (let index = items.length - 1; index > 0; index -= 1) {
    const other = pickInt(rand, index + 1);
    [items[index], items[other]] = [items[other], items[index]];
  }
  return items;
}
