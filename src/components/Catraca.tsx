import { useEffect, useLayoutEffect, useRef } from 'react';
import { BRAKE_MS, REDUCED_FADE_MS, SPEED, TRAVEL, UNIT_DELAY_MS } from '../lib/spin';

/**
 * rest: dimmed zeros · waiting: spinning with no value yet ·
 * spinning: braking towards `value` · locked: at rest on `value`.
 */
export type Stage = 'rest' | 'waiting' | 'spinning' | 'locked';

interface CatracaProps {
  /** Drawn number; ignored while `rest` or `waiting`. */
  value: number;
  stage: Stage;
  /** ms until the tens wheel locks, from when the value arrives. */
  land: number;
  reducedMotion: boolean;
}

// There is no layout when prerendering, and React warns about it.
const useBrowserLayoutEffect = import.meta.env.SSR ? useEffect : useLayoutEffect;

/** Height of one digit, in em. */
const LINE = 7 / 6;

// Mirrors of the CSS tokens: keyframes need concrete colors to interpolate.
const SPIN = '#aeb6c2';
const DIM = '#4b5361';
const INK = '#f2f5f8';
const ACCENT = '#39f0c8';
const HAZE = 'rgba(174, 182, 194, 0.42)';
const HAZE_CLEAR = 'rgba(174, 182, 194, 0)';
const GLOW = '0 0 0.4em rgba(57, 240, 200, 0.6)';
const GLOW_CLEAR = '0 0 0.4em rgba(57, 240, 200, 0)';

/** Vertical motion blur: seven fading copies above the digit, seven below. */
function smear(strength: number): string {
  return Array.from({ length: 14 }, (_, i) => {
    const offset = i < 7 ? i - 7 : i - 6;
    const alpha = strength * 0.2 * (1 - Math.abs(offset) / 8.5);
    return `0 ${(offset * 0.075).toFixed(3)}em 0 rgba(174, 182, 194, ${alpha.toFixed(3)})`;
  }).join(', ');
}
const SMEAR = smear(1);
const SMEAR_CLEAR = smear(0);

/** Strip position that centers digit index `i` in the focus band. */
const at = (i: number) => `translateY(${(-(i + 0.4) * LINE).toFixed(4)}em)`;

interface Wheel {
  digit: number;
  /** Digits on the wheel: 0–6 for tens, 0–9 for units. */
  size: number;
  /** Strip index where braking starts / where the digit lands. */
  from: number;
  to: number;
}

function wheelsFor(value: number): Wheel[] {
  return [
    { digit: Math.floor(value / 10), size: 7 },
    { digit: value % 10, size: 10 },
  ].map(({ digit, size }) => {
    const from = (((digit - TRAVEL) % size) + size) % size;
    return { digit, size, from, to: from + TRAVEL };
  });
}

/** Endless full-speed spin while the numbers are on their way. */
function animateWaiting(strip: Element, wheel: Wheel): Animation[] {
  return [
    strip.animate(
      [
        { transform: at(wheel.from), color: HAZE, textShadow: SMEAR },
        { transform: at(wheel.from + wheel.size), color: HAZE, textShadow: SMEAR },
      ],
      {
        duration: (wheel.size / SPEED) * 1000,
        iterations: Infinity,
        // Random phase, so the wheels don't spin in lockstep.
        iterationStart: Math.random(),
      },
    ),
  ];
}

/** Full speed, brake, overshoot and settle, then the green flash. */
function animateLanding(strip: Element, hit: Element, wheel: Wheel, land: number): Animation[] {
  const { size, from, to } = wheel;
  const brakeAt = land - BRAKE_MS;
  const lap = (size / SPEED) * 1000;
  const laps = brakeAt / lap;
  const settle = BRAKE_MS + 170;
  // The blur clears over the second half of the brake.
  const hot = (land - BRAKE_MS * 0.55) / land;

  return [
    // Whole laps, phased to end exactly at `from`.
    strip.animate([{ transform: at(from) }, { transform: at(from + size) }], {
      duration: lap,
      iterations: laps,
      iterationStart: Math.ceil(laps) - laps,
    }),
    strip.animate(
      [
        { transform: at(from), easing: 'cubic-bezier(.333, .667, .667, 1)' },
        { transform: at(to + 0.16), offset: BRAKE_MS / settle, easing: 'ease-in-out' },
        { transform: at(to - 0.05), offset: (BRAKE_MS + 90) / settle, easing: 'ease-out' },
        { transform: at(to) },
      ],
      { duration: settle, delay: brakeAt },
    ),
    strip.animate(
      [
        { color: HAZE, textShadow: SMEAR },
        { color: HAZE, textShadow: SMEAR, offset: hot },
        { color: DIM, textShadow: SMEAR_CLEAR },
      ],
      { duration: land },
    ),
    hit.animate(
      [
        { color: HAZE_CLEAR, textShadow: 'none' },
        { color: HAZE_CLEAR, textShadow: 'none', offset: hot },
        { color: SPIN, textShadow: 'none' },
      ],
      { duration: land },
    ),
    // Green for 250ms, then relaxes to white.
    hit.animate(
      [
        { color: ACCENT, textShadow: GLOW },
        { color: ACCENT, textShadow: GLOW, offset: 250 / 900, easing: 'ease-out' },
        { color: INK, textShadow: GLOW_CLEAR },
      ],
      { duration: 900, delay: land },
    ),
  ];
}

/** One number as two luggage-lock wheels: tens, then units. */
export function Catraca({ value, stage, land, reducedMotion }: CatracaProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const hasValue = stage === 'spinning' || stage === 'locked';
  const waiting = stage === 'waiting';
  const shown = hasValue ? value : 0;

  // `spinning` → `locked` must not re-run this: the last flash is still fading.
  useBrowserLayoutEffect(() => {
    const root = rootRef.current;
    if (!root?.animate || (!waiting && !hasValue)) return;

    let animations: Animation[] = [];
    if (reducedMotion) {
      if (hasValue) {
        animations = [
          root.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: REDUCED_FADE_MS,
            easing: 'ease-out',
          }),
        ];
      }
    } else {
      const strips = root.querySelectorAll('.catraca__strip');
      const hits = root.querySelectorAll('.catraca__hit');
      animations = wheelsFor(shown).flatMap((wheel, i) =>
        waiting
          ? animateWaiting(strips[i], wheel)
          : animateLanding(strips[i], hits[i], wheel, land + i * UNIT_DELAY_MS),
      );
    }
    return () => animations.forEach((a) => a.cancel());
  }, [waiting, hasValue, shown, land, reducedMotion]);

  const label =
    stage === 'locked'
      ? String(value).padStart(2, '0')
      : stage === 'rest'
        ? 'aguardando'
        : 'sorteando';
  const blurred = waiting && !reducedMotion;

  return (
    <div
      ref={rootRef}
      className={`catraca${hasValue ? ' catraca--drawn' : ''}${blurred ? ' catraca--waiting' : ''}`}
      role="img"
      aria-label={label}
    >
      {wheelsFor(shown).map(({ digit, size, to }, i) => (
        <div className="catraca__wheel" aria-hidden="true" key={i}>
          <div className="catraca__window">
            {/* Prerendered wheels stay empty: crawlers would read every digit as text. */}
            {!import.meta.env.SSR && (
              <div className="catraca__strip" style={{ transform: at(to) }}>
                {Array.from({ length: size + TRAVEL + 3 }, (_, k) => (k - 1 + size) % size).join(
                  '\n',
                )}
                <span className="catraca__hit" style={{ top: `${((to + 1) * LINE).toFixed(4)}em` }}>
                  {digit}
                </span>
              </div>
            )}
          </div>
        </div>
      ))}
      <div className="catraca__band" aria-hidden="true" />
    </div>
  );
}
