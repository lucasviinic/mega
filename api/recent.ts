import type { VercelRequest, VercelResponse } from '@vercel/node';
import { FEED_SIZE, buildFeed } from './_feed.js';
import { latestDraws } from './_store.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }
  const draws = buildFeed(await latestDraws(FEED_SIZE), Date.now());
  // Shared by all visitors, so the database is read a few times a minute at most.
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=15, stale-while-revalidate=30');
  res.status(200).json({ draws });
}
