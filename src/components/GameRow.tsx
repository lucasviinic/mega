import { Catraca, type Stage } from './Catraca';
import { NUMBERS_PER_GAME, sortGame } from '../lib/mega';
import { NUMBER_STAGGER_MS } from '../lib/spin';

interface GameRowProps {
  /** Null until the numbers are drawn. */
  game: number[] | null;
  index: number;
  stage: Stage;
  /** ms until the first wheel of this row locks. */
  land: number;
  reducedMotion: boolean;
}

const EMPTY_GAME: number[] = Array(NUMBERS_PER_GAME).fill(0);

export function GameRow({ game, index, stage, land, reducedMotion }: GameRowProps) {
  const numbers = game ? sortGame(game) : EMPTY_GAME;

  return (
    <div className="game" role="group" aria-label={`Jogo ${index + 1}`}>
      <span className="game__label" aria-hidden="true">
        {String(index + 1).padStart(2, '0')}
      </span>
      <div className="game__numbers">
        {numbers.map((n, i) => (
          <Catraca
            key={i}
            value={n}
            stage={stage}
            land={land + i * NUMBER_STAGGER_MS}
            reducedMotion={reducedMotion}
          />
        ))}
      </div>
    </div>
  );
}
