import { describe, expect, it } from 'vitest';
import {
  MAX,
  MAX_GAMES,
  MIN,
  NUMBERS_PER_GAME,
  clampQuantity,
  fallbackGame,
  fallbackGames,
  formatResult,
  isValidGame,
  sortGame,
} from './mega';

describe('clampQuantity', () => {
  it('keeps valid values', () => {
    expect(clampQuantity(5)).toBe(5);
    expect(clampQuantity('3')).toBe(3);
  });

  it('floors to 1 for invalid or sub-one input', () => {
    expect(clampQuantity(0)).toBe(1);
    expect(clampQuantity(-4)).toBe(1);
    expect(clampQuantity('abc')).toBe(1);
    expect(clampQuantity(undefined)).toBe(1);
  });

  it('caps at MAX_GAMES', () => {
    expect(clampQuantity(999)).toBe(MAX_GAMES);
  });

  it('truncates fractional values', () => {
    expect(clampQuantity(3.9)).toBe(3);
  });
});

describe('sortGame', () => {
  it('sorts ascending without mutating input', () => {
    const input = [10, 3, 42, 1, 7, 60];
    expect(sortGame(input)).toEqual([1, 3, 7, 10, 42, 60]);
    expect(input[0]).toBe(10);
  });
});

describe('isValidGame', () => {
  it('accepts a proper game', () => {
    expect(isValidGame([1, 2, 3, 4, 5, 6])).toBe(true);
  });

  it('rejects wrong length', () => {
    expect(isValidGame([1, 2, 3])).toBe(false);
  });

  it('rejects duplicates', () => {
    expect(isValidGame([1, 1, 2, 3, 4, 5])).toBe(false);
  });

  it('rejects out-of-range numbers', () => {
    expect(isValidGame([0, 2, 3, 4, 5, 6])).toBe(false);
    expect(isValidGame([1, 2, 3, 4, 5, 61])).toBe(false);
  });
});

describe('fallbackGame / fallbackGames', () => {
  it('produces a single valid game', () => {
    expect(isValidGame(fallbackGame())).toBe(true);
  });

  it('builds a valid game from a custom rand source', () => {
    // A stepped sequence hits distinct buckets so the set fills deterministically.
    const seq = [0.05, 0.2, 0.4, 0.55, 0.75, 0.95, 0.4, 0.2];
    let i = 0;
    const rand = () => seq[i++ % seq.length];
    const game = fallbackGame(rand);
    expect(isValidGame(game)).toBe(true);
    expect(game).toEqual([...game].sort((a, b) => a - b));
  });

  it('respects quantity and clamping', () => {
    expect(fallbackGames(3)).toHaveLength(3);
    expect(fallbackGames(0)).toHaveLength(1);
    expect(fallbackGames(999)).toHaveLength(MAX_GAMES);
  });

  it('every generated game is valid and in range', () => {
    for (const game of fallbackGames(MAX_GAMES)) {
      expect(isValidGame(game)).toBe(true);
      expect(Math.min(...game)).toBeGreaterThanOrEqual(MIN);
      expect(Math.max(...game)).toBeLessThanOrEqual(MAX);
      expect(game).toHaveLength(NUMBERS_PER_GAME);
    }
  });
});

describe('formatResult', () => {
  it('renders zero-padded, sorted, human-readable text', () => {
    const text = formatResult([[6, 5, 4, 3, 2, 1]]);
    expect(text).toContain('Jogo 01: 01 · 02 · 03 · 04 · 05 · 06');
    expect(text).toContain('Boa sorte');
  });
});

describe('domain constants', () => {
  it('match the Mega-Sena rules', () => {
    expect(MIN).toBe(1);
    expect(MAX).toBe(60);
    expect(NUMBERS_PER_GAME).toBe(6);
  });
});
