import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ShareSheet } from './ShareSheet';
import { renderStory } from '../lib/storyImage';
import type { GenerateResult } from '../lib/mega';

vi.mock('../lib/storyImage', () => ({ renderStory: vi.fn() }));

const RESULT: GenerateResult = { games: [[4, 17, 23, 38, 45, 59]], source: 'random.org', at: 1 };

describe('ShareSheet', () => {
  const share = vi.fn();

  beforeEach(() => {
    // jsdom has neither modal dialogs nor object URLs.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    URL.createObjectURL = () => 'blob:story';
    URL.revokeObjectURL = () => {};
    share.mockReset().mockResolvedValue(undefined);
    vi.mocked(renderStory).mockResolvedValue(new Blob(['png'], { type: 'image/png' }));
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'canShare');
  });

  it('shares the same image it previews', async () => {
    Object.assign(navigator, { share, canShare: () => true });
    render(<ShareSheet result={RESULT} onClose={() => {}} />);
    expect(await screen.findByRole('img')).toHaveAttribute('src', 'blob:story');
    fireEvent.click(screen.getByRole('button', { name: 'Compartilhar' }));
    const { files } = share.mock.calls[0][0];
    expect(files[0]).toMatchObject({ name: 'mega.png', type: 'image/png' });
  });

  it('offers the download where files cannot be shared', async () => {
    render(<ShareSheet result={RESULT} onClose={() => {}} />);
    expect(await screen.findByRole('link', { name: 'Baixar imagem' })).toHaveAttribute('download');
    expect(screen.queryByRole('button', { name: 'Compartilhar' })).not.toBeInTheDocument();
  });

  it('says so when the image cannot be created', async () => {
    vi.mocked(renderStory).mockRejectedValue(new Error('no canvas'));
    render(<ShareSheet result={RESULT} onClose={() => {}} />);
    expect(await screen.findByText(/Não deu para criar a imagem/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'copiar link' })).toBeInTheDocument();
  });
});
