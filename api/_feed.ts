// The public list of latest games. Pure, so it can be unit-tested.

export interface Draw {
  /** ms since the epoch. */
  at: number;
  games: number[][];
}

export const FEED_SIZE = 5;

const SLOT_MS = 90_000;
/** Share of slots in which the site draws. Together: one every ~2 min. */
const SLOT_CHANCE = 0.7;
const MAX_SITE_GAMES = 6;
/** With this many visitor draws in the window, the site stops drawing. */
const BUSY_WINDOW_MS = 10 * 60_000;

/** One draw as a compact string: `<time in base 36>:040817233845,…`. */
export function encodeDraw({ at, games }: Draw): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${at.toString(36)}:${games.map((game) => game.map(pad).join('')).join(',')}`;
}

export function decodeDraw(line: string): Draw | null {
  const match = /^([0-9a-z]+):(\d{12}(?:,\d{12})*)$/.exec(line);
  if (!match) return null;
  return {
    at: parseInt(match[1], 36),
    games: match[2].split(',').map((game) => (game.match(/\d\d/g) ?? []).map(Number)),
  };
}

/** Mulberry32: small seeded generator, uniform in [0, 1). */
function seeded(seed: number): () => number {
  let state = Math.imul(seed, 0x9e3779b1) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

/**
 * Draws the site makes by itself, newest first. Seeded by the clock, so every
 * visitor sees the same ones and they never need to be stored.
 */
export function siteDraws(now: number, count = FEED_SIZE): Draw[] {
  const draws: Draw[] = [];
  for (let slot = Math.floor(now / SLOT_MS); draws.length < count; slot--) {
    const rand = seeded(slot);
    const at = slot * SLOT_MS + Math.floor(rand() * SLOT_MS);
    if (rand() >= SLOT_CHANCE || at > now) continue;
    const games = Array.from({ length: 1 + Math.floor(rand() * MAX_SITE_GAMES) }, () => {
      const game = new Set<number>();
      while (game.size < 6) game.add(1 + Math.floor(rand() * 60));
      return [...game].sort((a, b) => a - b);
    });
    draws.push({ at, games });
  }
  return draws;
}

/** Latest draws, newest first; the site's own fill in while visitors are few. */
export function buildFeed(visitors: Draw[], now: number): Draw[] {
  const recent = visitors.filter((draw) => now - draw.at < BUSY_WINDOW_MS);
  const pool = recent.length >= FEED_SIZE ? visitors : [...visitors, ...siteDraws(now)];
  return [...pool].sort((a, b) => b.at - a.at).slice(0, FEED_SIZE);
}
