import { useEffect, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { scrambleFrame, settleTimes } from '../lib/scramble';

interface ScrambleTextProps {
  text: string;
  className?: string;
}

const DURATION_MS = 1300;
const TICK_MS = 45;

/** A paragraph that appears as shuffled letters and settles into `text`. */
export function ScrambleText({ text, className }: ScrambleTextProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [settleAt] = useState(() => settleTimes(text, DURATION_MS));
  const [elapsed, setElapsed] = useState(0);
  const done = reducedMotion || elapsed >= DURATION_MS;

  useEffect(() => {
    if (done) return;
    const ticker = setInterval(() => setElapsed((ms) => ms + TICK_MS), TICK_MS);
    return () => clearInterval(ticker);
  }, [done]);

  return (
    <p className={className}>
      {/* Screen readers get the real text, never the shuffled one. */}
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{done ? text : scrambleFrame(text, settleAt, elapsed)}</span>
    </p>
  );
}
