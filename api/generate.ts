import type { VercelRequest, VercelResponse } from '@vercel/node';
import { saveDraw } from './_store.js';

const MIN = 1;
const MAX = 60;
const LENGTH = 6;
const MAX_GAMES = 20;

const RANDOM_ORG_ENDPOINT = 'https://api.random.org/json-rpc/2/invoke';

function clampQuantity(value: unknown): number {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(n, MAX_GAMES);
}

/** Local cryptographically-secure fallback, mirroring the client logic. */
function fallbackGames(quantity: number): number[][] {
  return Array.from({ length: quantity }, () => {
    const pool = new Set<number>();
    while (pool.size < LENGTH) {
      const buf = new Uint32Array(1);
      globalThis.crypto.getRandomValues(buf);
      pool.add((buf[0] % (MAX - MIN + 1)) + MIN);
    }
    return [...pool].sort((a, b) => a - b);
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const quantity = clampQuantity((req.body as { quantity?: unknown })?.quantity);
  const apiKey = process.env.RANDOM_ORG_KEY;

  if (apiKey) {
    try {
      const upstream = await fetch(RANDOM_ORG_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          method: 'generateIntegerSequences',
          params: {
            apiKey,
            n: quantity,
            length: LENGTH,
            min: MIN,
            max: MAX,
            replacement: false,
            base: 10,
          },
          id: 1,
        }),
      });

      const payload = (await upstream.json()) as {
        result?: { random?: { data?: number[][] } };
      };
      const data = payload?.result?.random?.data;

      if (Array.isArray(data) && data.length === quantity) {
        await saveDraw({ at: Date.now(), games: data });
        res.status(200).json({ games: data, source: 'random.org' });
        return;
      }
    } catch {
      // fall through to the local fallback below
    }
  }

  const games = fallbackGames(quantity);
  await saveDraw({ at: Date.now(), games });
  res.status(200).json({ games, source: 'fallback' });
}
