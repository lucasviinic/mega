import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { RecentGames } from './RecentGames';
import { fetchRecent } from '../lib/recent';

vi.mock('../lib/recent', async (original) => ({
  ...(await original<typeof import('../lib/recent')>()),
  fetchRecent: vi.fn(),
}));

const draw = (first: number, count = 1) => ({
  at: Date.now() - first * 60_000,
  games: Array.from({ length: count }, () => [first, 20, 30, 40, 50, 60]),
});
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('stays hidden when the list is unavailable or too short', async () => {
  vi.mocked(fetchRecent).mockResolvedValueOnce(null).mockResolvedValueOnce([draw(1), draw(2)]);
  const { container } = render(<RecentGames />);
  await wait(0);
  expect(container).toBeEmptyDOMElement();
  await wait(20_000);
  expect(container).toBeEmptyDOMElement();
});

it('scrambles only the draws that just arrived', async () => {
  const old = [draw(2), draw(3), draw(4, 8)];
  vi.mocked(fetchRecent).mockResolvedValueOnce(old).mockResolvedValue([draw(1), ...old]);
  render(<RecentGames />);
  await wait(0);
  await wait(1500);
  expect(screen.getAllByRole('listitem')).toHaveLength(3);
  expect(screen.getByText('+2 jogos')).toBeInTheDocument();

  const before = screen.getAllByRole('listitem');
  await wait(18_500);
  const after = screen.getAllByRole('listitem');
  expect(after).toHaveLength(4);
  // The same elements, so their animation doesn't run again.
  expect(after.slice(1)).toEqual(before);
  await wait(1500);
  expect(after[0].querySelector('[aria-hidden]')).toHaveTextContent('01 20 30 40 50 60');
});
