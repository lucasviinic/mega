// Every visitor draw, newest first, in a capped Redis list (Upstash, over REST).
// Without the database, or if it fails, the site keeps working without it.
import { decodeDraw, encodeDraw, type Draw } from './_feed.js';

const KEY = 'draws';
const MAX_DRAWS = 100_000;
const TIMEOUT_MS = 1000;

async function redis(...commands: (string | number)[][]): Promise<unknown[]> {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) return [];
  const res = await fetch(`${url}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`redis ${res.status}`);
  return ((await res.json()) as { result?: unknown }[]).map((reply) => reply.result);
}

export async function saveDraw(draw: Draw): Promise<void> {
  try {
    await redis(['LPUSH', KEY, encodeDraw(draw)], ['LTRIM', KEY, 0, MAX_DRAWS - 1]);
  } catch (error) {
    console.error('saveDraw failed', error);
  }
}

export async function latestDraws(count: number): Promise<Draw[]> {
  try {
    const [lines] = await redis(['LRANGE', KEY, 0, count - 1]);
    if (!Array.isArray(lines)) return [];
    return lines.flatMap((line) => decodeDraw(String(line)) ?? []);
  } catch (error) {
    console.error('latestDraws failed', error);
    return [];
  }
}
