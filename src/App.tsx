import { useCallback, useEffect, useRef, useState } from 'react';
import { StarfieldBackground } from './components/StarfieldBackground';
import { CosmicDust } from './components/CosmicDust';
import { GameRow } from './components/GameRow';
import { HistoryPanel } from './components/HistoryPanel';
import { RecentGames } from './components/RecentGames';
import { ScrambleText } from './components/ScrambleText';
import { ShareSheet } from './components/ShareSheet';
import type { Stage } from './components/Catraca';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import { generateGames } from './lib/randomClient';
import { MAX_GAMES, clampQuantity, formatResult, sortGame, type GenerateResult } from './lib/mega';
import { FIRST_LAND_MS, firstLand, gameStagger, spinDuration } from './lib/spin';

const INITIAL_GAMES = 3;
/** The title and its subtitle settle together. */
const INTRO_MS = 2000;

const ABOUT_TEXT =
  'O random.org mede o ruído de rádio da atmosfera e o transforma em números. ' +
  'Cada jogo usa seis deles, únicos, de 01 a 60. Se o serviço não responder, o sorteio usa ' +
  'o gerador criptográfico do seu navegador, e a legenda avisa. Os jogos gerados aqui podem ' +
  'aparecer na lista de últimos jogos, sem identificação.';

function announcement(games: number[][]): string {
  return games.map((game, i) => `Jogo ${i + 1}: ${sortGame(game).join(', ')}`).join('. ');
}

export default function App() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [quantity, setQuantity] = useState(INITIAL_GAMES);
  const [stage, setStage] = useState<Stage>('rest');
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [land, setLand] = useState(FIRST_LAND_MS);
  // Frozen per draw, so changing the OS setting never replays a finished one.
  const [reducedMotion, setReducedMotion] = useState(prefersReducedMotion);
  const [history, setHistory] = useState<GenerateResult[]>([]);
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const spinTimer = useRef<ReturnType<typeof setTimeout>>();
  const copyTimer = useRef<ReturnType<typeof setTimeout>>();

  useEffect(
    () => () => {
      clearTimeout(spinTimer.current);
      clearTimeout(copyTimer.current);
    },
    [],
  );

  const busy = stage === 'waiting' || stage === 'spinning';

  const handleGenerate = useCallback(async () => {
    const startedAt = performance.now();
    if (result) setHistory((prev) => [result, ...prev].slice(0, 20));
    setResult(null);
    setCopied(false);
    setReducedMotion(prefersReducedMotion);
    setStage('waiting');

    const res = await generateGames(quantity);
    const first = firstLand(performance.now() - startedAt);
    setResult(res);
    setLand(first);
    setStage('spinning');
    spinTimer.current = setTimeout(
      () => setStage('locked'),
      spinDuration(res.games.length, first, prefersReducedMotion),
    );
  }, [quantity, result, prefersReducedMotion]);

  const handleCopy = useCallback(async () => {
    if (!result) return;
    clearTimeout(copyTimer.current);
    try {
      await navigator.clipboard.writeText(formatResult(result.games));
      setCopied(true);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }, [result]);

  const adjust = (delta: number) => setQuantity((q) => clampQuantity(q + delta));

  const rows: (number[] | null)[] = result ? result.games : Array(quantity).fill(null);
  const stagger = gameStagger(rows.length);

  return (
    <div className="page">
      <StarfieldBackground />
      <CosmicDust />

      <main className="app">
        <header className="hero">
          <ScrambleText as="h1" slots duration={INTRO_MS} className="hero__title" text="MEGA" />
          <div className="hero__bar">
            <ScrambleText
              className="hero__subtitle"
              text="aleatoriedade verdadeira · ruído atmosférico"
              duration={INTRO_MS}
            />
            <button
              type="button"
              className="text-link"
              aria-expanded={aboutOpen}
              onClick={() => setAboutOpen((open) => !open)}
            >
              como funciona?
            </button>
          </div>
          {aboutOpen ? (
            <>
              <ScrambleText className="hero__help" text={ABOUT_TEXT} />
              <LearnMore />
            </>
          ) : (
            // In the document even while closed, so search engines can read it.
            <div hidden>
              <p>{ABOUT_TEXT}</p>
              <LearnMore />
            </div>
          )}
        </header>

        <section className="controls" aria-label="Sorteio">
          <div className="stepper" role="group" aria-label="Quantidade de jogos">
            <button
              type="button"
              className="stepper__btn"
              onClick={() => adjust(-1)}
              disabled={quantity <= 1 || busy}
              aria-label="Menos um jogo"
            >
              −
            </button>
            <p className="stepper__value" aria-live="polite">
              <span className="stepper__count">{quantity}</span>
              <span>{quantity === 1 ? 'jogo' : 'jogos'}</span>
            </p>
            <button
              type="button"
              className="stepper__btn"
              onClick={() => adjust(1)}
              disabled={quantity >= MAX_GAMES || busy}
              aria-label="Mais um jogo"
            >
              +
            </button>
          </div>

          <button type="button" className="generate" onClick={handleGenerate} disabled={busy}>
            {busy ? 'Gerando…' : 'Gerar'}
          </button>
        </section>

        <section className="results" aria-label="Resultado">
          {rows.map((game, i) => (
            <GameRow
              key={i}
              game={game}
              index={i}
              stage={stage}
              land={land + i * stagger}
              reducedMotion={reducedMotion}
            />
          ))}

          {result && stage === 'locked' && (
            <div className="results__bar">
              {result.source === 'random.org' ? (
                <span className="source">
                  <AtomIcon />
                  ruído atmosférico · random.org
                </span>
              ) : (
                <span className="source source--fallback">fallback criptográfico seguro</span>
              )}
              <button type="button" className="text-link" aria-live="polite" onClick={handleCopy}>
                {copied ? 'copiado ✓' : 'copiar'}
              </button>
            </div>
          )}

          {result?.source === 'fallback' && stage === 'locked' && (
            <p className="results__note">
              O random.org está descansando, então estes números vieram de um gerador criptográfico:
              seguros e imprevisíveis, mas sem o ruído da atmosfera. Volte mais tarde para um sorteio
              com aleatoriedade verdadeira.
            </p>
          )}

          {result && stage === 'locked' && (
            <button type="button" className="share-open" onClick={() => setShareOpen(true)}>
              <ShareIcon />
              Compartilhar no status ou story
            </button>
          )}
        </section>

        <HistoryPanel history={history} onClear={() => setHistory([])} />

        <RecentGames />

        <footer className="footer">
          <ScrambleText text="boa sorte :)" repeatEvery={5_000} />
          <a
            className="credit"
            href="https://github.com/lucasviinic"
            target="_blank"
            rel="noreferrer"
            aria-label="by lucasviinic, no GitHub"
          >
            <GitHubMark />
            <span>
              by <span className="credit__name">lucasviinic</span>
            </span>
          </a>
        </footer>
      </main>

      {shareOpen && result && <ShareSheet result={result} onClose={() => setShareOpen(false)} />}

      <p className="sr-only" aria-live="polite">
        {result && stage === 'locked' ? announcement(result.games) : ''}
      </p>
    </div>
  );
}

/** Opens a new tab: leaving this one would lose the games on screen. */
function LearnMore() {
  return (
    <a className="text-link hero__more" href="/como-funciona" target="_blank">
      saiba mais
    </a>
  );
}

function ShareIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 18 18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M9 11.5V2M5.5 5.2 9 1.8l3.5 3.4M3 9v6.2h12V9" />
    </svg>
  );
}

/** GitHub's official mark (Octicons), in white for dark backgrounds. */
function GitHubMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 16 16" fill="#fff" aria-hidden="true">
      <path d="M6.766 11.328c-2.063-.25-3.516-1.734-3.516-3.656 0-.781.281-1.625.75-2.188-.203-.515-.172-1.609.063-2.062.625-.078 1.468.25 1.968.703.594-.187 1.219-.281 1.985-.281.765 0 1.39.094 1.953.265.484-.437 1.344-.765 1.969-.687.218.422.25 1.515.046 2.047.5.593.766 1.39.766 2.203 0 1.922-1.453 3.375-3.547 3.64.531.344.89 1.094.89 1.954v1.625c0 .468.391.734.86.547C13.781 14.359 16 11.53 16 8.03 16 3.61 12.406 0 7.984 0 3.563 0 0 3.61 0 8.031a7.88 7.88 0 0 0 5.172 7.422c.422.156.828-.125.828-.547v-1.25c-.219.094-.5.156-.75.156-1.031 0-1.64-.562-2.078-1.609-.172-.422-.36-.672-.719-.719-.187-.015-.25-.093-.25-.187 0-.188.313-.328.625-.328.453 0 .844.281 1.25.86.313.452.64.655 1.031.655s.641-.14 1-.5c.266-.265.47-.5.657-.656" />
    </svg>
  );
}

function AtomIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="0.9"
      aria-hidden="true"
    >
      <ellipse cx="8" cy="8" rx="7" ry="2.7" />
      <ellipse cx="8" cy="8" rx="7" ry="2.7" transform="rotate(60 8 8)" />
      <ellipse cx="8" cy="8" rx="7" ry="2.7" transform="rotate(120 8 8)" />
      <circle cx="8" cy="8" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
