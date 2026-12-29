// Keeps every draw, newest first, in a capped Redis list (Upstash, over REST).
// Without the database, or if it fails, the site keeps working without it.

const KEY = 'draws';
const MAX_DRAWS = 100_000;
const TIMEOUT_MS = 1000;

/** One draw as a compact string: `<time in base 36>:040817233845,…`. */
export function encodeDraw(at: number, games: number[][]): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${at.toString(36)}:${games.map((game) => game.map(pad).join('')).join(',')}`;
}

export async function saveDraw(games: number[][]): Promise<void> {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) return;
  try {
    const res = await fetch(`${url}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify([
        ['LPUSH', KEY, encodeDraw(Date.now(), games)],
        ['LTRIM', KEY, 0, MAX_DRAWS - 1],
      ]),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`redis ${res.status}`);
  } catch (error) {
    console.error('saveDraw failed', error);
  }
}
