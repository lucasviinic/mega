// Text that starts scrambled and settles letter by letter, in random order.
// Pure, so it can be unit-tested.

const SCRAMBLED = /[\p{L}\p{N}]/u;

/** A random settling time for each character, in ms, up to `duration`. */
export function settleTimes(
  text: string,
  duration: number,
  rand: () => number = Math.random,
): number[] {
  return Array.from(text, () => rand() * duration);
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
