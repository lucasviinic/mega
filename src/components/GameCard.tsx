import { LotteryNumber } from './LotteryNumber';
import { sortGame } from '../lib/mega';

interface GameCardProps {
  game: number[];
  index: number;
  /** ms offset so cards reveal one after another. */
  baseDelay: number;
  reducedMotion: boolean;
}

const PER_BALL_MS = 180;

export function GameCard({ game, index, baseDelay, reducedMotion }: GameCardProps) {
  const numbers = sortGame(game);

  return (
    <article className="game-card" style={{ animationDelay: `${baseDelay}ms` }}>
      <header className="game-card__header">
        <span className="game-card__tag">Jogo</span>
        <span className="game-card__number">{String(index + 1).padStart(2, '0')}</span>
      </header>
      <div className="game-card__balls" role="list" aria-label={`Jogo ${index + 1}`}>
        {numbers.map((n, i) => (
          <div role="listitem" key={`${n}-${i}`}>
            <LotteryNumber
              value={n}
              delay={baseDelay + i * PER_BALL_MS}
              reducedMotion={reducedMotion}
            />
          </div>
        ))}
      </div>
    </article>
  );
}
