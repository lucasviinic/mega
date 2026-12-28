// The look of one speck of cosmic dust, shared by the page and the story image.

/** A soft round speck, drawn once and stamped for every mote. */
export function makeDustSprite(): HTMLCanvasElement {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 32;
  const ctx = sprite.getContext('2d');
  if (ctx) {
    const glow = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, 'rgba(207, 216, 230, 1)');
    glow.addColorStop(0.35, 'rgba(207, 216, 230, 0.4)');
    glow.addColorStop(1, 'rgba(207, 216, 230, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 32, 32);
  }
  return sprite;
}

interface MoteLook {
  x: number;
  y: number;
  /** 0 (far) to 1 (near): drives size and brightness. */
  depth: number;
  /** 0 to 1, dims the mote. */
  shimmer: number;
  /** Canvas px per CSS px, for canvases that aren't sized to the screen. */
  scale?: number;
}

export function drawMote(
  ctx: CanvasRenderingContext2D,
  sprite: HTMLCanvasElement,
  { x, y, depth, shimmer, scale = 1 }: MoteLook,
) {
  const radius = (1.6 + depth * 3.2) * scale;
  ctx.globalAlpha = (0.22 + depth * 0.2) * shimmer;
  ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
}
