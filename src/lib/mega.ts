// Core domain logic for Mega-Sena game generation.
// Pure, framework-agnostic and fully unit-testable.

export const MIN = 1;
export const MAX = 60;
export const NUMBERS_PER_GAME = 6;
export const MAX_GAMES = 20;

export type RandomSource = 'random.org' | 'fallback';

export interface GenerateResult {
  games: number[][];
  source: RandomSource;
  at: number;
}

/** Clamp any user input to a valid game quantity (1..MAX_GAMES). */
export function clampQuantity(input: unknown): number {
  const n = Math.floor(Number(input));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, MAX_GAMES);
}

/** Return a new ascending-sorted copy of a game. */
export function sortGame(game: number[]): number[] {
  return [...game].sort((a, b) => a - b);
}

/** A game must be exactly 6 unique integers within [MIN, MAX]. */
export function isValidGame(game: number[]): boolean {
  if (!Array.isArray(game) || game.length !== NUMBERS_PER_GAME) return false;
  const seen = new Set(game);
  if (seen.size !== NUMBERS_PER_GAME) return false;
  return game.every((n) => Number.isInteger(n) && n >= MIN && n <= MAX);
}

/** Uniform float in [0, 1) backed by the platform CSPRNG. */
export function secureRandom(): number {
  const buf = new Uint32Array(1);
  globalThis.crypto.getRandomValues(buf);
  return buf[0] / 2 ** 32;
}

/** Build a single valid game using the given random source. */
export function fallbackGame(rand: () => number = secureRandom): number[] {
  const pool = new Set<number>();
  while (pool.size < NUMBERS_PER_GAME) {
    pool.add(Math.floor(rand() * (MAX - MIN + 1)) + MIN);
  }
  return sortGame([...pool]);
}

/** Build `quantity` games locally (cryptographically-secure fallback). */
export function fallbackGames(quantity: number, rand: () => number = secureRandom): number[][] {
  const q = clampQuantity(quantity);
  return Array.from({ length: q }, () => fallbackGame(rand));
}

/** Format a result as shareable plain text. */
export function formatResult(games: number[][]): string {
  const lines = games.map(
    (game, i) =>
      `Jogo ${String(i + 1).padStart(2, '0')}: ${sortGame(game)
        .map((n) => String(n).padStart(2, '0'))
        .join(' · ')}`,
  );
  return ['Mega-Sena — numeros aleatorios verdadeiros', ...lines, 'Boa sorte! :)'].join('\n');
}
