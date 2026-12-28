import type { GenerateResult } from '../lib/mega';
import { sortGame } from '../lib/mega';

interface HistoryPanelProps {
  history: GenerateResult[];
  onClear: () => void;
}

function timeLabel(at: number): string {
  return new Date(at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

export function HistoryPanel({ history, onClear }: HistoryPanelProps) {
  if (history.length === 0) return null;

  return (
    <section className="history" aria-label="Histórico da sessão">
      <div className="history__head">
        <h2>Histórico da sessão</h2>
        <button className="history__clear" onClick={onClear}>
          limpar
        </button>
      </div>
      <ul className="history__list">
        {history.map((entry) => (
          <li key={entry.at} className="history__item">
            <div className="history__meta">
              <span className="history__time">{timeLabel(entry.at)}</span>
              <span className={`history__source history__source--${entry.source === 'random.org' ? 'true' : 'fallback'}`}>
                {entry.source === 'random.org' ? 'random.org' : 'fallback'}
              </span>
              <span className="history__count">{entry.games.length} jogo(s)</span>
            </div>
            <div className="history__games">
              {entry.games.map((game, i) => (
                <span className="history__game" key={i}>
                  {sortGame(game)
                    .map((n) => String(n).padStart(2, '0'))
                    .join(' ')}
                </span>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
