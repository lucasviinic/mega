import { describe, expect, it } from 'vitest';
import { CATRACA_HEIGHT, storyGrid, storySource, storyTitle } from './story';

const games = (n: number) => Array.from({ length: n }, () => [1, 2, 3, 4, 5, 6]);

describe('storyGrid', () => {
  it('splits a single game into two rows of three', () => {
    expect(storyGrid(games(1)).columns).toEqual([
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
    ]);
  });

  it('uses two columns past six games, without losing any', () => {
    expect(storyGrid(games(6)).columns.map((c) => c.length)).toEqual([6]);
    expect(storyGrid(games(7)).columns.map((c) => c.length)).toEqual([4, 3]);
  });

  it('leaves room for the header and footer at every quantity up to 20', () => {
    for (let n = 1; n <= 20; n++) {
      const { columns, size, gap } = storyGrid(games(n));
      const rows = columns[0].length;
      expect(columns.flat()).toHaveLength(n === 1 ? 2 : n);
      expect(gap).toBeGreaterThan(0);
      // The two texts leave about 855px between them.
      expect(rows * size * CATRACA_HEIGHT + (rows - 1) * gap).toBeLessThan(820);
    }
  });
});

describe('story texts', () => {
  it('agrees with the number of games', () => {
    expect(storyTitle(1)).toBe('meu jogo da Mega-Sena');
    expect(storyTitle(3)).toBe('meus 3 jogos da Mega-Sena');
    expect(storySource(1, 'random.org')[0]).toBe('sorteado pelo ruído da atmosfera');
  });

  it('does not claim atmospheric noise for a fallback draw', () => {
    expect(storySource(3, 'fallback')).toEqual(['gere os seus em']);
  });
});
