// Text that starts scrambled and settles letter by letter, in random order.
// Pure, so it can be unit-tested.

const SCRAMBLED = /[\p{L}\p{N}]/u;

/**
 * When each character settles, in ms. Letters go in random order at an even
 * pace, so the last one always lands exactly at `duration`.
 */
export function settleTimes(
  text: string,
  duration: number,
  rand: () => number = Math.random,
): number[] {
  const chars = Array.from(text);
  const order = chars.flatMap((char, i) => (SCRAMBLED.test(char) ? [i] : []));
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const times = chars.map(() => 0);
  order.forEach((index, rank) => {
    times[index] = (duration * (rank + 1)) / order.length;
  });
  return times;
}

/**
 * The text as it looks at `elapsed` ms. Unsettled letters show another letter
 * of the same text; spaces and punctuation never move, so lines don't reflow.
 */
export function scrambleFrame(
  text: string,
  settleAt: number[],
  elapsed: number,
  rand: () => number = Math.random,
): string {
  const chars = Array.from(text);
  const letters = chars.filter((char) => SCRAMBLED.test(char));
  return chars
    .map((char, i) =>
      elapsed >= settleAt[i] || !SCRAMBLED.test(char)
        ? char
        : letters[Math.floor(rand() * letters.length)],
    )
    .join('');
}
