import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateGames } from './randomClient';
import { isValidGame } from './mega';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mockFetch(impl: () => Promise<Response> | Response) {
  vi.stubGlobal('fetch', vi.fn(impl));
}

describe('generateGames', () => {
  it('returns random.org games when the proxy responds well', async () => {
    mockFetch(
      () =>
        new Response(
          JSON.stringify({ games: [[6, 5, 4, 3, 2, 1]], source: 'random.org' }),
          { status: 200 },
        ),
    );

    const result = await generateGames(1);
    expect(result.source).toBe('random.org');
    expect(result.games[0]).toEqual([1, 2, 3, 4, 5, 6]); // sorted on the way in
    expect(result.at).toBeTypeOf('number');
  });

  it('marks the source as fallback when the proxy says so', async () => {
    mockFetch(
      () =>
        new Response(JSON.stringify({ games: [[1, 2, 3, 4, 5, 6]], source: 'fallback' }), {
          status: 200,
        }),
    );

    const result = await generateGames(1);
    expect(result.source).toBe('fallback');
  });

  it('falls back locally on HTTP error', async () => {
    mockFetch(() => new Response('nope', { status: 500 }));

    const result = await generateGames(2);
    expect(result.source).toBe('fallback');
    expect(result.games).toHaveLength(2);
    expect(result.games.every(isValidGame)).toBe(true);
  });

  it('falls back locally when fetch throws', async () => {
    mockFetch(() => {
      throw new Error('network down');
    });

    const result = await generateGames(3);
    expect(result.source).toBe('fallback');
    expect(result.games).toHaveLength(3);
    expect(result.games.every(isValidGame)).toBe(true);
  });

  it('falls back locally when the proxy returns invalid games', async () => {
    mockFetch(
      () =>
        new Response(JSON.stringify({ games: [[1, 1, 1, 1, 1, 1]], source: 'random.org' }), {
          status: 200,
        }),
    );

    const result = await generateGames(1);
    expect(result.source).toBe('fallback');
    expect(result.games.every(isValidGame)).toBe(true);
  });
});
