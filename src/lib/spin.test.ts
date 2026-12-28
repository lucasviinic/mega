import { describe, expect, it } from 'vitest';
import { BRAKE_MS, FIRST_LAND_MS, firstLand, gameStagger, spinDuration } from './spin';

describe('gameStagger', () => {
  it('is zero for a single game', () => {
    expect(gameStagger(1)).toBe(0);
  });

  it('leaves 400ms between the last lock of a game and the next one', () => {
    expect(gameStagger(2)).toBe(1170);
  });

  it('shrinks so the last lock never goes past 8s', () => {
    for (const n of [6, 10, 20]) {
      expect(FIRST_LAND_MS + gameStagger(n) * (n - 1) + 770).toBeLessThanOrEqual(8000.001);
    }
  });
});

describe('firstLand', () => {
  it('discounts the time already spent waiting for the numbers', () => {
    expect(firstLand(0)).toBe(1400);
    expect(firstLand(300)).toBe(1100);
  });

  it('always leaves room for a full brake', () => {
    expect(firstLand(5000)).toBe(BRAKE_MS);
  });
});

describe('spinDuration', () => {
  it('covers every lock plus the settling time', () => {
    expect(spinDuration(1, 1400, false)).toBe(1400 + 770 + 500);
    expect(spinDuration(2, 1400, false)).toBe(1400 + 1170 + 770 + 500);
  });

  it('is just the fade under reduced motion', () => {
    expect(spinDuration(20, 1400, true)).toBe(260);
  });
});
