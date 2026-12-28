interface Star {
  cx: string;
  cy: string;
  r: string;
  opacity: string;
}

const STAR_COUNT = 46;

/** Seeded generator, so the sky is the same on every visit. */
function makeStars(): Star[] {
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) next();
  return Array.from({ length: STAR_COUNT }, () => ({
    cx: `${(next() * 100).toFixed(2)}%`,
    cy: `${(next() * 100).toFixed(2)}%`,
    r: (0.4 + next() * 0.6).toFixed(2),
    opacity: (0.1 + next() * 0.3).toFixed(2),
  }));
}

const STARS = makeStars();

/** Sparse, dim stars with a barely perceptible drift (CSS; off under reduced motion). */
export function StarfieldBackground() {
  return (
    <svg className="starfield" aria-hidden="true">
      {STARS.map((star, i) => (
        <circle key={i} {...star} fill="#cfd8e6" />
      ))}
    </svg>
  );
}
