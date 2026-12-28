import { useEffect, useRef, useState } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { scrambleFrame, settleTimes } from '../lib/scramble';

interface ScrambleTextProps {
  text: string;
  className?: string;
  as?: 'p' | 'h1';
  /** Gives each letter a fixed slot. For fonts that aren't monospaced. */
  slots?: boolean;
  /** ms until the last letter settles. */
  duration?: number;
  /** Scrambles again every so many ms, counted from start to start. */
  repeatEvery?: number;
}

const TICK_MS = 45;

/**
 * Text that appears as shuffled letters and settles into `text`,
 * starting when it first scrolls into view.
 */
export function ScrambleText({
  text,
  className,
  as: Tag = 'p',
  slots = false,
  duration = 1300,
  repeatEvery,
}: ScrambleTextProps) {
  const ref = useRef<HTMLParagraphElement & HTMLHeadingElement>(null);
  const reducedMotion = usePrefersReducedMotion();
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === 'undefined');
  const [settleAt, setSettleAt] = useState(() => settleTimes(text, duration));
  const [elapsed, setElapsed] = useState(0);
  const done = reducedMotion || elapsed >= duration;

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

  useEffect(() => {
    if (!repeatEvery || !done || reducedMotion) return;
    const timer = setTimeout(() => {
      setSettleAt(settleTimes(text, duration));
      setElapsed(0);
    }, repeatEvery - duration);
    return () => clearTimeout(timer);
  }, [repeatEvery, done, reducedMotion, text, duration]);

  // Prerendered pages leave the letters blank: crawlers would read them as text.
  const shown = import.meta.env.SSR
    ? text.replace(/\S/g, '\u00a0')
    : done
      ? text
      : scrambleFrame(text, settleAt, elapsed);

  return (
    <Tag ref={ref} className={className ? `scramble ${className}` : 'scramble'}>
      {/* Screen readers get the real text, never the shuffled one. */}
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{slots ? <Slots text={text} shown={shown} /> : shown}</span>
    </Tag>
  );
}

/** Each letter of `shown` centered in the space of the final one. */
function Slots({ text, shown }: { text: string; shown: string }) {
  const letters = Array.from(shown);
  return Array.from(text, (char, i) => (
    <span className="scramble__slot" data-width={char} key={i}>
      <span className="scramble__letter">{letters[i]}</span>
    </span>
  ));
}
