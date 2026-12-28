import { useEffect, useState } from 'react';

type Phase = 'idle' | 'scrambling' | 'locked';

interface LotteryNumberProps {
  value: number;
  /** ms before this ball starts its reveal (used to stagger a game). */
  delay: number;
  reducedMotion: boolean;
}

const SCRAMBLE_MS = 560;
const SCRAMBLE_TICK = 55;

/**
 * A single Mega-Sena ball. It waits `delay`, scrambles through random
 * numbers to build suspense, then locks onto its real value with a flash.
 */
export function LotteryNumber({ value, delay, reducedMotion }: LotteryNumberProps) {
  const [display, setDisplay] = useState(value);
  const [phase, setPhase] = useState<Phase>(reducedMotion ? 'locked' : 'idle');

  useEffect(() => {
    if (reducedMotion) {
      setDisplay(value);
      setPhase('locked');
      return;
    }

    setPhase('idle');
    let ticker: ReturnType<typeof setInterval> | undefined;

    const start = setTimeout(() => {
      setPhase('scrambling');
      ticker = setInterval(() => {
        setDisplay(Math.floor(Math.random() * 60) + 1);
      }, SCRAMBLE_TICK);
    }, delay);

    const lock = setTimeout(() => {
      if (ticker) clearInterval(ticker);
      setDisplay(value);
      setPhase('locked');
    }, delay + SCRAMBLE_MS);

    return () => {
      clearTimeout(start);
      clearTimeout(lock);
      if (ticker) clearInterval(ticker);
    };
  }, [value, delay, reducedMotion]);

  return (
    <div className={`ball ball--${phase}`} aria-label={phase === 'locked' ? String(value) : undefined}>
      <span className="ball__value">{phase === 'idle' ? '·' : String(display).padStart(2, '0')}</span>
    </div>
  );
}
