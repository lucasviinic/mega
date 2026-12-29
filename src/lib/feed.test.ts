import { describe, expect, it } from 'vitest';
import { FEED_SIZE, buildFeed, decodeDraw, encodeDraw, siteDraws } from '../../api/_feed';
import { isValidGame } from './mega';
import { agoLabel } from './recent';

const NOW = 1_798_500_000_000;
const visitor = (minutesAgo: number) => ({
  at: NOW - minutesAgo * 60_000,
  games: [[1, 2, 3, 4, 5, 60]],
});

describe('stored draws', () => {
  it('survive a round trip', () => {
    const draw = { at: NOW, games: [[4, 17, 23, 38, 45, 59], [1, 2, 3, 4, 5, 6]] };
    expect(decodeDraw(encodeDraw(draw))).toEqual(draw);
  });

  it('are ignored when malformed', () => {
    expect(decodeDraw('oi')).toBeNull();
    expect(decodeDraw('abc:0102')).toBeNull();
  });
});

describe('siteDraws', () => {
  it('gives everyone the same valid games, 1 to 6 per draw', () => {
    const draws = siteDraws(NOW, 300);
    expect(draws).toEqual(siteDraws(NOW, 300));
    expect(draws.flatMap((d) => d.games).every(isValidGame)).toBe(true);
    expect(new Set(draws.map((d) => d.games.length))).toEqual(new Set([1, 2, 3, 4, 5, 6]));
    expect(draws.every((d, i) => d.at <= (draws[i - 1]?.at ?? NOW))).toBe(true);
  });

  it('keeps past draws as time goes by', () => {
    const later = siteDraws(NOW + 60_000, 10).filter((d) => d.at <= NOW);
    expect(siteDraws(NOW, later.length)).toEqual(later);
  });
});

describe('buildFeed', () => {
  it('fills in with site draws while visitors are few', () => {
    const feed = buildFeed([visitor(0)], NOW);
    expect(feed).toHaveLength(FEED_SIZE);
    expect(feed[0]).toEqual(visitor(0));
  });

  it('shows only visitors when they are enough', () => {
    const visitors = [0, 1, 2, 3, 9].map(visitor);
    expect(buildFeed(visitors, NOW)).toEqual(visitors);
  });
});

describe('agoLabel', () => {
  it('drops the time once it is old', () => {
    expect([0, 3, 59, 60].map((m) => agoLabel(NOW - m * 60_000, NOW))).toEqual([
      'agora',
      'há 3 min',
      'há 59 min',
      '',
    ]);
  });
});
