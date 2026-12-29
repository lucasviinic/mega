import { isValidGame, sortGame } from './mega';

export interface RecentDraw {
  at: number;
  games: number[][];
}

/** Latest games generated on the site. Null when they can't be loaded. */
export async function fetchRecent(): Promise<RecentDraw[] | null> {
  try {
    const res = await fetch('/api/recent');
    if (!res.ok) return null;
    const { draws } = (await res.json()) as { draws: RecentDraw[] };
    return draws
      .map(({ at, games }) => ({ at, games: games.filter(isValidGame).map(sortGame) }))
      .filter(({ at, games }) => Number.isFinite(at) && games.length > 0);
  } catch {
    return null;
  }
}

/** "agora", "há 3 min"; empty after an hour, when the time stops being news. */
export function agoLabel(at: number, now: number): string {
  const minutes = Math.floor((now - at) / 60_000);
  if (minutes < 1) return 'agora';
  return minutes < 60 ? `há ${minutes} min` : '';
}
