interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

const VIDEO_URL = 'https://www.youtube.com/watch?v=LqXnpIn2Uxs';

export function AboutModal({ open, onClose }: AboutModalProps) {
  if (!open) return null;

  return (
    <div className="modal-overlay" onClick={onClose} role="presentation">
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="about-title"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="modal__close" onClick={onClose} aria-label="Fechar">
          ×
        </button>
        <h2 id="about-title">Aleatoriedade verdadeira ⚛</h2>

        <p>
          Computadores não geram números realmente aleatórios. Por trás do{' '}
          <code>random</code> da maioria das linguagens há um algoritmo determinístico — conhecendo
          seu estado, dá para prever o próximo número. Por isso chamamos esses números de{' '}
          <strong>pseudoaleatórios</strong>.
        </p>
        <p>
          Para aleatoriedade de verdade é preciso recorrer a fenômenos físicos fora do nosso
          controle. O <a href="https://www.random.org/" target="_blank" rel="noreferrer">random.org</a>{' '}
          gera números a partir do <strong>ruído atmosférico</strong> captado por rádios — uma fonte
          de entropia genuína. Este app usa a API deles (por uma função serverless) para montar seus
          jogos.
        </p>
        <p className="modal__note">
          Se o random.org estiver indisponível, caímos para o gerador criptográfico seguro do
          navegador — e a origem fica marcada no resultado, sem enganação.
        </p>

        <a className="modal__video" href={VIDEO_URL} target="_blank" rel="noreferrer">
          ▶ Assista: por que computadores não geram números aleatórios (Pedro Loos)
        </a>
      </div>
    </div>
  );
}
