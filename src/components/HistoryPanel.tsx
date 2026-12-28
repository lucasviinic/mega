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
    <section className="history" aria-labelledby="history-title">
      <div className="history__head">
        <h2 id="history-title">nesta sessão</h2>
        <button type="button" className="text-link" onClick={onClear}>
          limpar
        </button>
      </div>
      <ul className="history__list">
        {history.map((entry) => (
          <li key={entry.at} className="history__item">
            <span>
              {timeLabel(entry.at)} ·{' '}
              {entry.source === 'random.org' ? 'random.org' : 'fallback criptográfico'}
            </span>
            <span className="history__games">
              {entry.games
                .map((game) =>
                  sortGame(game)
                    .map((n) => String(n).padStart(2, '0'))
                    .join(' '),
                )
                .join('\n')}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
