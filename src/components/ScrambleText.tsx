import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { scrambleFrame, settleTimes } from '../lib/scramble';

interface ScrambleTextProps {
  text: string;
  className?: string;
}

const DURATION_MS = 1300;
const TICK_MS = 45;

/**
 * A paragraph that appears as shuffled letters and settles into `text`,
 * starting when it first scrolls into view.
 */
export function ScrambleText({ text, className }: ScrambleTextProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined');
  const [settleAt] = useState(() => settleTimes(text, DURATION_MS));
  const [elapsed, setElapsed] = useState(0);
  const done = reducedMotion || elapsed >= DURATION_MS;

  useEffect(() => {
    if (seen || !ref.current) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) setSeen(true);
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [seen]);

  useEffect(() => {
    if (!seen || done) return;
    const ticker = setInterval(() => setElapsed((ms) => ms + TICK_MS), TICK_MS);
    return () => clearInterval(ticker);
  }, [seen, done]);

  return (
    <p ref={ref} className={className ? `scramble ${className}` : 'scramble'}>
      {/* Screen readers get the real text, never the shuffled one. */}
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{done ? text : scrambleFrame(text, settleAt, elapsed)}</span>
    </p>
  );
}
