import { drawMote, makeDustSprite } from './dust';
import { sortGame, type GenerateResult } from './mega';
import { seededRandom } from './seeded';
import {
  CATRACA_HEIGHT,
  STORY_HEIGHT,
  STORY_WIDTH,
  storyGrid,
  storySource,
  storyTitle,
} from './story';

const UI = '"Space Grotesk", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, Menlo, monospace';

const PADDING = { x: 80, top: 254, bottom: 346 };
const CONTENT_WIDTH = STORY_WIDTH - PADDING.x * 2;

const LINE = 7 / 6;
const WHEEL_WIDTH = 0.8333;
/** Black seam between the two wheels of a number. */
const SEAM = 2;

const DUST_MOTES = 44;

type Ctx = CanvasRenderingContext2D;

interface TextStyle {
  font: string;
  color: string | CanvasGradient;
  lineHeight: number;
}

/** Draws a line of text placed as CSS would: centered in its line height. */
function drawText(ctx: Ctx, text: string, x: number, top: number, style: TextStyle) {
  ctx.font = style.font;
  ctx.fillStyle = style.color;
  const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = ctx.measureText(text);
  ctx.fillText(text, x, top + (style.lineHeight - ascent - descent) / 2 + ascent);
}

function drawBackground(ctx: Ctx) {
  ctx.save();
  // An ellipse: a circle squeezed to 60% of the height.
  ctx.translate(STORY_WIDTH / 2, STORY_HEIGHT * 0.42);
  ctx.scale(STORY_WIDTH * 1.2, STORY_HEIGHT * 0.6);
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  glow.addColorStop(0, '#0d111b');
  glow.addColorStop(1, '#06070a');
  ctx.fillStyle = glow;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();

  const next = seededRandom(11);
  ctx.fillStyle = '#cfd8e6';
  for (let i = 0; i < 54; i++) {
    const [x, y] = [next() * STORY_WIDTH, next() * STORY_HEIGHT];
    const radius = 1 + next() * 1.4;
    ctx.globalAlpha = 0.14 + next() * 0.36;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dust caught still, scaled from a phone's width to the image's.
  const sprite = makeDustSprite();
  for (let i = 0; i < DUST_MOTES; i++) {
    drawMote(ctx, sprite, {
      x: next() * STORY_WIDTH,
      y: next() * STORY_HEIGHT,
      depth: next() ** 2,
      shimmer: 0.75 + next() * 0.25,
      scale: STORY_WIDTH / 390,
    });
  }
  ctx.globalAlpha = 1;
}

/** A digit color that fades towards the wheel's edges, like the CSS mask. */
function faded(ctx: Ctx, top: number, height: number, rgb: string): CanvasGradient {
  const fade = ctx.createLinearGradient(0, top, 0, top + height);
  for (const [stop, alpha] of [
    [0.02, 0],
    [0.24, 0.55],
    [0.36, 1],
    [0.64, 1],
    [0.76, 0.55],
    [0.98, 0],
  ]) {
    fade.addColorStop(stop, `rgba(${rgb}, ${alpha})`);
  }
  return fade;
}

function drawWheel(ctx: Ctx, digit: number, digits: number, x: number, top: number, size: number) {
  const width = WHEEL_WIDTH * size;
  const height = CATRACA_HEIGHT * size;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, top, width, height);
  ctx.clip();

  const track = ctx.createLinearGradient(0, top, 0, top + height);
  track.addColorStop(0, '#020304');
  track.addColorStop(0.27, '#080a0f');
  track.addColorStop(0.5, '#11151d');
  track.addColorStop(0.73, '#080a0f');
  track.addColorStop(1, '#020304');
  ctx.fillStyle = track;
  ctx.fillRect(x, top, width, height);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fillRect(x, top, width, 2);
  ctx.fillRect(x, top + height - 2, width, 2);

  ctx.textAlign = 'center';
  const font = `500 ${size}px ${MONO}`;
  const lineHeight = LINE * size;
  const dim = faded(ctx, top, height, '75, 83, 97');
  const ink = faded(ctx, top, height, '242, 245, 248');
  const line = (value: number, offset: number, color: CanvasGradient) =>
    drawText(ctx, String(value), x + width / 2, top + (0.7 + offset * LINE) * size, {
      font,
      color,
      lineHeight,
    });
  line((digit + digits - 1) % digits, -1, dim);
  line((digit + 1) % digits, 1, dim);
  line(digit, 0, ink);
  ctx.restore();
}

function drawCatraca(ctx: Ctx, value: number, x: number, top: number, size: number) {
  const wheel = WHEEL_WIDTH * size;
  const width = wheel * 2 + SEAM;
  ctx.fillStyle = '#000';
  ctx.fillRect(x, top, width, CATRACA_HEIGHT * size);
  drawWheel(ctx, Math.floor(value / 10), 7, x, top, size);
  drawWheel(ctx, value % 10, 10, x + wheel + SEAM, top, size);

  // Focus band.
  const bandTop = top + 0.7 * size;
  const bandHeight = LINE * size;
  const band = ctx.createLinearGradient(0, bandTop, 0, bandTop + bandHeight);
  band.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
  band.addColorStop(1, 'rgba(255, 255, 255, 0.012)');
  ctx.fillStyle = band;
  ctx.fillRect(x, bandTop, width, bandHeight);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
  ctx.fillRect(x, bandTop, width, 2);
  ctx.fillRect(x, bandTop + bandHeight - 2, width, 2);
}

/** Canvas doesn't wait for web fonts, so they must be ready beforehand. */
async function loadFonts() {
  const sample = 'MEGA jogos ruído 0123456789';
  await Promise.all(
    [`300 184px ${UI}`, `400 51px ${UI}`, `500 56px ${UI}`, `500 78px ${MONO}`].map((font) =>
      document.fonts.load(font, sample),
    ),
  ).catch(() => {
    // Offline or blocked: the system fonts will do.
  });
}

/** Renders a result as a 1080×1920 PNG, the size of a story. */
export async function renderStory(result: GenerateResult, address: string): Promise<Blob> {
  await loadFonts();
  const canvas = document.createElement('canvas');
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');

  const count = result.games.length;
  drawBackground(ctx);

  // Header. Letter by letter: Safari's canvas has no reliable letterSpacing.
  const markSize = 184;
  let x = PADDING.x - 0.06 * markSize;
  for (const letter of 'MEGA') {
    drawText(ctx, letter, x, PADDING.top, {
      font: `300 ${markSize}px ${UI}`,
      color: '#f2f5f8',
      lineHeight: markSize * 0.95,
    });
    x += ctx.measureText(letter).width + 0.24 * markSize;
  }
  const titleTop = PADDING.top + markSize * 0.95 + 28;
  drawText(ctx, storyTitle(count), PADDING.x, titleTop, {
    font: `400 51px ${UI}`,
    color: '#aeb6c2',
    lineHeight: 66,
  });
  const headerBottom = titleTop + 66;

  // Footer, built up from the bottom edge.
  const source = storySource(count, result.source);
  const addressTop = STORY_HEIGHT - PADDING.bottom - 73;
  const footerTop = addressTop - 11 - source.length * 56;
  source.forEach((text, i) =>
    drawText(ctx, text, PADDING.x, footerTop + i * 56, {
      font: `400 40px ${UI}`,
      color: '#98a1ae',
      lineHeight: 56,
    }),
  );
  drawText(ctx, address, PADDING.x, addressTop, {
    font: `500 56px ${UI}`,
    color: '#39f0c8',
    lineHeight: 73,
  });

  // Games, centered between the two.
  const { columns, size, gap } = storyGrid(result.games.map(sortGame));
  const rowHeight = CATRACA_HEIGHT * size;
  const gridHeight = columns[0].length * (rowHeight + gap) - gap;
  const gridTop = headerBottom + (footerTop - headerBottom - gridHeight) / 2;
  const columnWidth = columns.length > 1 ? CONTENT_WIDTH * 0.465 : CONTENT_WIDTH;
  const numberWidth = WHEEL_WIDTH * size * 2 + SEAM;
  columns.forEach((rows, c) => {
    const left = PADDING.x + c * (CONTENT_WIDTH - columnWidth);
    rows.forEach((numbers, r) => {
      const step = (columnWidth - numberWidth) / (numbers.length - 1);
      numbers.forEach((value, i) =>
        drawCatraca(ctx, value, left + i * step, gridTop + r * (rowHeight + gap), size),
      );
    });
  });

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('empty image'))), 'image/png'),
  );
}
