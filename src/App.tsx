import { useCallback, useState } from 'react';
import { StarfieldBackground } from './components/StarfieldBackground';
import { GameCard } from './components/GameCard';
import { HistoryPanel } from './components/HistoryPanel';
import { AboutModal } from './components/AboutModal';
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion';
import { generateGames } from './lib/randomClient';
import { MAX_GAMES, clampQuantity, formatResult, type GenerateResult } from './lib/mega';

const CARD_STAGGER_MS = 420;

export default function App() {
  const reducedMotion = usePrefersReducedMotion();
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GenerateResult | null>(null);
  const [history, setHistory] = useState<GenerateResult[]>([]);
  const [copied, setCopied] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  const handleGenerate = useCallback(async () => {
    setLoading(true);
    setCopied(false);
    const q = clampQuantity(quantity);
    const res = await generateGames(q);
    setResult(res);
    setHistory((prev) => [res, ...prev].slice(0, 20));
    setLoading(false);
  }, [quantity]);

  const handleCopy = useCallback(async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(formatResult(result.games));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }, [result]);

  const adjust = (delta: number) =>
    setQuantity((q) => clampQuantity(q + delta));

  return (
    <>
      <StarfieldBackground />

      <main className="app">
        <header className="hero">
          <h1 className="hero__title">
            MEGA<span className="hero__dot">.</span>
          </h1>
          <p className="hero__subtitle">
            Jogos da Mega-Sena com números <strong>aleatórios verdadeiros</strong>, nascidos do
            ruído atmosférico.
          </p>
          <button className="hero__about" onClick={() => setAboutOpen(true)}>
            ⚛ como funciona?
          </button>
        </header>

        <section className="controls" aria-label="Gerar jogos">
          <div className="stepper" role="group" aria-label="Quantidade de jogos">
            <button
              className="stepper__btn"
              onClick={() => adjust(-1)}
              disabled={quantity <= 1 || loading}
              aria-label="Diminuir"
            >
              −
            </button>
            <div className="stepper__value">
              <span className="stepper__count">{quantity}</span>
              <span className="stepper__label">jogo{quantity > 1 ? 's' : ''}</span>
            </div>
            <button
              className="stepper__btn"
              onClick={() => adjust(1)}
              disabled={quantity >= MAX_GAMES || loading}
              aria-label="Aumentar"
            >
              +
            </button>
          </div>

          <input
            className="slider"
            type="range"
            min={1}
            max={MAX_GAMES}
            value={quantity}
            onChange={(e) => setQuantity(clampQuantity(e.target.value))}
            disabled={loading}
            aria-label="Quantidade de jogos"
          />

          <button className="generate" onClick={handleGenerate} disabled={loading}>
            {loading ? 'consultando o cosmos…' : 'gerar jogos'}
          </button>
        </section>

        {result && (
          <section className="results" aria-live="polite">
            <div className="results__bar">
              <span className={`source source--${result.source === 'random.org' ? 'true' : 'fallback'}`}>
                {result.source === 'random.org'
                  ? '⚛ ruído atmosférico · random.org'
                  : '🔒 fallback criptográfico seguro'}
              </span>
              <button className="copy" onClick={handleCopy}>
                {copied ? '✓ copiado' : 'copiar'}
              </button>
            </div>

            <div className="results__grid">
              {result.games.map((game, i) => (
                <GameCard
                  key={`${result.at}-${i}`}
                  game={game}
                  index={i}
                  baseDelay={reducedMotion ? 0 : i * CARD_STAGGER_MS}
                  reducedMotion={reducedMotion}
                />
              ))}
            </div>
          </section>
        )}

        <HistoryPanel history={history} onClear={() => setHistory([])} />

        <footer className="footer">
          <span>boa sorte! :)</span>
          <a href="https://github.com/lucasviinic/mega" target="_blank" rel="noreferrer">
            código no GitHub
          </a>
        </footer>
      </main>

      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </>
  );
}
