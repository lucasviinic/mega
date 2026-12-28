import { describe, expect, it } from 'vitest';
import { scrambleFrame, settleTimes } from './scramble';

const TEXT = 'Ruído, de 01 a 60.';

describe('settleTimes', () => {
  it('spreads the letters evenly and always ends at the duration', () => {
    const times = settleTimes('MEGA', 2600);
    expect([...times].sort((a, b) => a - b)).toEqual([650, 1300, 1950, 2600]);
  });

  it('ignores spaces and punctuation', () => {
    expect(settleTimes('a :)', 1000)).toEqual([1000, 0, 0, 0]);
  });
});

describe('scrambleFrame', () => {
  it('keeps length, spaces and punctuation while scrambled', () => {
    const settleAt = settleTimes(TEXT, 1000, () => 0.5);
    const frame = scrambleFrame(TEXT, settleAt, 0);
    expect(frame).toHaveLength(TEXT.length);
    expect(frame.replace(/[\p{L}\p{N}]/gu, 'x')).toBe('xxxxx, xx xx x xx.');
  });

  it('only borrows letters from the text itself', () => {
    const frame = scrambleFrame(TEXT, settleTimes(TEXT, 1000, () => 0.5), 0);
    for (const char of frame) expect(TEXT).toContain(char);
  });

  it('settles each letter at its own time', () => {
    expect(scrambleFrame('abc', [0, 500, 1000], 500, () => 0)).toBe('aba');
  });

  it('ends as the original text', () => {
    expect(scrambleFrame(TEXT, settleTimes(TEXT, 1000), 1000)).toBe(TEXT);
  });
});
