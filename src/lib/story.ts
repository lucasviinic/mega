// Content and layout of the shareable story image. Pure, so it can be unit-tested.

import type { RandomSource } from './mega';

export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

/** Height of a catraca, in em. */
export const CATRACA_HEIGHT = 2.5667;

/** Height that more than ten games shrink to fit, clear of the header and footer. */
const MAX_GRID_HEIGHT = 770;

/** Digit size and space between rows, in px, for up to six games. */
const FIT: Record<number, [size: number, gap: number]> = {
  1: [130, 40],
  2: [78, 48],
  3: [78, 40],
  4: [70, 30],
  5: [56, 24],
  6: [46, 20],
};

/** Small enough to keep the six numbers of a half-width row visibly apart. */
const TWO_COLUMNS: [size: number, gap: number] = [32, 40];

export interface StoryGrid {
  /** Columns of rows of numbers. */
  columns: number[][][];
  size: number;
  gap: number;
}

export function storyGrid(games: number[][]): StoryGrid {
  const [size, gap] = FIT[games.length] ?? TWO_COLUMNS;
  if (games.length === 1) {
    const [game] = games;
    return { columns: [[game.slice(0, 3), game.slice(3)]], size, gap };
  }
  if (games.length <= 6) return { columns: [games], size, gap };

  const half = Math.ceil(games.length / 2);
  const columns = [games.slice(0, half), games.slice(half)];
  // Past ten games the rows shrink to stay within the block.
  const fitted = Math.min(size, Math.floor(MAX_GRID_HEIGHT / half / (CATRACA_HEIGHT + 0.5)));
  const spare = (MAX_GRID_HEIGHT - half * fitted * CATRACA_HEIGHT) / (half - 1);
  return { columns, size: fitted, gap: Math.min(gap, spare) };
}

export function storyTitle(games: number): string {
  return games === 1 ? 'meu jogo da Mega-Sena' : `meus ${games} jogos da Mega-Sena`;
}

/** Only claims atmospheric noise when that is where the numbers came from. */
export function storySource(games: number, source: RandomSource): string[] {
  const invite = 'gere os seus em';
  if (source === 'fallback') return [invite];
  return [`${games === 1 ? 'sorteado' : 'sorteados'} pelo ruído da atmosfera`, invite];
}
