import { useEffect, useState } from 'react';
import { agoLabel, fetchRecent, type RecentDraw } from '../lib/recent';
import { ScrambleText } from './ScrambleText';

const REFRESH_MS = 20_000;
/** A list shorter than this looks abandoned, so it stays hidden. */
const MIN_DRAWS = 3;
/** Games shown per draw; the rest become a count. */
const MAX_LINES = 6;

/** Latest games generated on the site. New ones arrive scrambled and settle. */
export function RecentGames() {
  const [draws, setDraws] = useState<RecentDraw[]>([]);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      if (document.hidden) return;
      const latest = await fetchRecent();
      if (active && latest) setDraws(latest);
    };
    void refresh();
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  if (draws.length < MIN_DRAWS) return null;
  const now = Date.now();

  return (
    <section className="history recent" aria-labelledby="recent-title">
      <div className="history__head">
        <h2 id="recent-title">últimos jogos gerados</h2>
      </div>
      <ul className="history__list">
        {draws.map(({ at, games }) => (
          // Keyed by draw, so only the ones that just arrived scramble.
          <li key={`${at}-${games[0].join('-')}`} className="history__item">
            <span>{agoLabel(at, now)}</span>
            <div className="history__games">
              {games.slice(0, MAX_LINES).map((game, i) => (
                <ScrambleText key={i} text={game.map((n) => String(n).padStart(2, '0')).join(' ')} />
              ))}
              {games.length > MAX_LINES && (
                <p className="recent__more">
                  +{games.length - MAX_LINES} {games.length - MAX_LINES === 1 ? 'jogo' : 'jogos'}
                </p>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
