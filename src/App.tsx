import { useCallback, useEffect, useRef, useState } from 'react';
import { StarfieldBackground } from './components/StarfieldBackground';
import { CosmicDust } from './components/CosmicDust';
import { GameRow } from './components/GameRow';
import { HistoryPanel } from './components/HistoryPanel';
import type { Stage } from './components/Catraca';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import { generateGames } from './lib/randomClient';
import { MAX_GAMES, clampQuantity, formatResult, sortGame, type GenerateResult } from './lib/mega';
import { FIRST_LAND_MS, firstLand, gameStagger, spinDuration } from './lib/spin';

const INITIAL_GAMES = 3;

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
          <h1 className="hero__title">MEGA</h1>
          <div className="hero__bar">
            <p className="hero__subtitle">aleatoriedade verdadeira · ruído atmosférico</p>
            <button
              type="button"
              className="text-link hero__about"
              aria-expanded={aboutOpen}
              onClick={() => setAboutOpen((open) => !open)}
            >
              como funciona?
            </button>
          </div>
          {aboutOpen && (
            <p className="hero__help">
              O random.org mede o ruído de rádio da atmosfera e o transforma em números. Cada jogo
              usa seis deles, únicos, de 01 a 60. Se o serviço não responder, o sorteio usa o gerador
              criptográfico do seu navegador, e a legenda avisa.
            </p>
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
        </section>

        <HistoryPanel history={history} onClear={() => setHistory([])} />

        <footer className="footer">
          <span>boa sorte :)</span>
          <a
            className="text-link"
            href="https://github.com/lucasviinic/mega"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
        </footer>
      </main>

      <p className="sr-only" aria-live="polite">
        {result && stage === 'locked' ? announcement(result.games) : ''}
      </p>
    </div>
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
