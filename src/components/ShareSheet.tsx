import { useEffect, useRef, useState } from 'react';
import type { GenerateResult } from '../lib/mega';
import { renderStory } from '../lib/storyImage';

interface ShareSheetProps {
  result: GenerateResult;
  onClose: () => void;
}

const FILE_NAME = 'mega.png';

/** Previews the story image and hands that very file to the phone's share list. */
export function ShareSheet({ result, onClose }: ShareSheetProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const linkTimer = useRef<ReturnType<typeof setTimeout>>();
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
      // Focus the sheet itself, not the close button it would pick.
      dialog.focus();
    }
    return () => clearTimeout(linkTimer.current);
  }, []);

  // Rendered up front: iOS only opens the share list straight from a tap.
  useEffect(() => {
    let url: string | undefined;
    let stale = false;
    renderStory(result, window.location.host)
      .then((blob) => {
        if (stale) return;
        const file = new File([blob], FILE_NAME, { type: 'image/png' });
        url = URL.createObjectURL(file);
        setImage({ file, url });
      })
      .catch(() => {
        if (!stale) setFailed(true);
      });
    return () => {
      stale = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [result]);

  const canShare = !!image && !!navigator.canShare?.({ files: [image.file] });

  const share = async () => {
    if (!image) return;
    try {
      await navigator.share({ files: [image.file] });
    } catch {
      // Dismissed by the user; the sheet stays open to try again.
    }
  };

  const copyLink = async () => {
    clearTimeout(linkTimer.current);
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setLinkCopied(true);
      linkTimer.current = setTimeout(() => setLinkCopied(false), 2000);
    } catch {
      setLinkCopied(false);
    }
  };

  let hint = 'Preparando a imagem…';
  if (failed) hint = 'Não deu para criar a imagem neste navegador, mas você ainda pode copiar o link.';
  else if (canShare) hint = 'Escolha WhatsApp ou Instagram na lista do celular.';
  else if (image) hint = 'Baixe a imagem e poste no WhatsApp ou no Instagram.';

  return (
    <dialog
      ref={dialogRef}
      className="share"
      aria-label="Compartilhar resultado"
      tabIndex={-1}
      onClose={onClose}
    >
      <button
        type="button"
        className="share__close"
        aria-label="Fechar"
        onClick={() => dialogRef.current?.close()}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 18 18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <path d="M3 3l12 12M15 3 3 15" />
        </svg>
      </button>

      <div className="share__body">
        {!failed && (
          <div className="share__preview">
            {image && <img src={image.url} alt="Prévia da imagem com os seus números" />}
          </div>
        )}

        <div className="share__actions">
          <p className="share__hint" aria-live="polite">
            {hint}
          </p>
          {canShare && (
            <button type="button" className="generate share__main" onClick={share}>
              Compartilhar
            </button>
          )}
          {image && !canShare && (
            <a className="generate share__main" href={image.url} download={FILE_NAME}>
              Baixar imagem
            </a>
          )}
          <div className="share__links">
            <button type="button" className="text-link" aria-live="polite" onClick={copyLink}>
              {linkCopied ? 'link copiado ✓' : 'copiar link'}
            </button>
            {canShare && (
              <a className="text-link" href={image.url} download={FILE_NAME}>
                baixar imagem
              </a>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
