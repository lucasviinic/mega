import {
  clampQuantity,
  fallbackGames,
  isValidGame,
  sortGame,
  type GenerateResult,
} from './mega';

/**
 * Request games from the serverless proxy (which talks to random.org).
 * If the request fails or returns invalid data, fall back to the local
 * CSPRNG so the UI always produces a valid, honest result.
 */
export async function generateGames(quantity: number): Promise<GenerateResult> {
  const q = clampQuantity(quantity);

  try {
    const res = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity: q }),
    });

    if (!res.ok) throw new Error(`status ${res.status}`);

    const data: unknown = await res.json();
    const rawGames = (data as { games?: unknown }).games;
    if (!Array.isArray(rawGames) || rawGames.length === 0) throw new Error('empty payload');

    const games = (rawGames as number[][]).map(sortGame);
    if (!games.every(isValidGame)) throw new Error('invalid games');

    const source = (data as { source?: string }).source === 'fallback' ? 'fallback' : 'random.org';
    return { games, source, at: Date.now() };
  } catch {
    return { games: fallbackGames(q), source: 'fallback', at: Date.now() };
  }
}
