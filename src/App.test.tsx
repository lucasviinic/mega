import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { generateGames } from './lib/randomClient';

vi.mock('./lib/randomClient', () => ({ generateGames: vi.fn() }));
// Has its own tests; here it would only reach for the network.
vi.mock('./components/RecentGames', () => ({ RecentGames: () => null }));

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

describe('App', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // jsdom has no canvas; the dust is decorative and skips itself.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener: () => {},
      removeEventListener: () => {},
    }));
    vi.mocked(generateGames)
      .mockResolvedValueOnce({ games: [[4, 17, 23, 38, 45, 59]], source: 'random.org', at: 1 })
      .mockResolvedValueOnce({ games: [[1, 2, 3, 5, 6, 7]], source: 'fallback', at: 2 });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.mocked(generateGames).mockReset();
  });

  it('shows one resting row per game before the first draw', () => {
    render(<App />);
    expect(screen.getAllByRole('group', { name: /^Jogo / })).toHaveLength(3);
    click('Mais um jogo');
    expect(screen.getAllByRole('group', { name: /^Jogo / })).toHaveLength(4);
    expect(screen.getAllByRole('img', { name: 'aguardando' })).toHaveLength(24);
  });

  it('links to the full explanation only while it is open', () => {
    render(<App />);
    expect(screen.queryByRole('link', { name: 'saiba mais' })).toBeNull();
    click('como funciona?');
    expect(screen.getByRole('link', { name: 'saiba mais' })).toHaveAttribute(
      'href',
      '/como-funciona',
    );
    click('como funciona?');
    expect(screen.queryByRole('link', { name: 'saiba mais' })).toBeNull();
  });

  it('unscrambles the explanation into the real text', async () => {
    render(<App />);
    click('como funciona?');
    const shown = () => document.querySelector('.hero__help [aria-hidden]')?.textContent;
    const text = document.querySelector('.hero__help .sr-only')?.textContent;
    expect(text).toMatch(/^O random\.org mede/);
    expect(shown()).not.toBe(text);
    await act(() => vi.advanceTimersByTimeAsync(1500));
    expect(shown()).toBe(text);
  });

  it('scrambles the good luck wish again every 5s', async () => {
    render(<App />);
    const shown = () => document.querySelector('.footer [aria-hidden]')?.textContent;
    const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
    await wait(1500);
    expect(shown()).toBe('boa sorte :)');
    await wait(3000);
    expect(shown()).toBe('boa sorte :)');
    // Random letters may match by chance, so look at a few frames.
    const frames: (string | undefined | null)[] = [];
    for (let i = 0; i < 8; i++) {
      await wait(100);
      frames.push(shown());
    }
    expect(frames.some((frame) => frame !== 'boa sorte :)')).toBe(true);
    await wait(1500);
    expect(shown()).toBe('boa sorte :)');
  });

  it('spins, locks, and moves the previous draw to the history', async () => {
    render(<App />);

    click('Gerar');
    expect(screen.getByRole('button', { name: 'Gerando…' })).toBeDisabled();
    await act(() => vi.advanceTimersByTimeAsync(0));
    expect(screen.getAllByRole('img', { name: 'sorteando' })).toHaveLength(6);

    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(screen.getByRole('img', { name: '04' })).toBeInTheDocument();
    expect(screen.getByText('ruído atmosférico · random.org')).toBeInTheDocument();
    expect(screen.queryByText('nesta sessão')).not.toBeInTheDocument();
    expect(screen.queryByText(/Volte mais tarde/)).not.toBeInTheDocument();

    click('Gerar');
    await act(() => vi.advanceTimersByTimeAsync(3000));
    expect(screen.getByText('fallback criptográfico seguro')).toBeInTheDocument();
    expect(screen.getByText(/Volte mais tarde/)).toBeInTheDocument();
    expect(screen.getByText('04 17 23 38 45 59')).toBeInTheDocument();
  });
});
