/** Repeatable pseudo-random floats in [0, 1): for decoration only, never for draws. */
export function seededRandom(seed: number): () => number {
  let state = seed;
  const next = () => (state = (state * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) next();
  return next;
}
