import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface Mote {
  /** Position as a fraction of the viewport, so resizing never reseeds. */
  x: number;
  y: number;
  /** 0 (far) to 1 (near): drives size, brightness and speed. */
  depth: number;
  /** Heading of the drift, in px/s. */
  vx: number;
  vy: number;
  phase: number;
}

const MAX_MOTES = 90;
const PX_PER_MOTE = 13000;
/** Room for a mote to leave one edge before re-entering by the other. */
const MARGIN = 16;

function makeMotes(): Mote[] {
  return Array.from({ length: MAX_MOTES }, () => {
    const depth = Math.random() ** 2; // mostly far, a few near
    const speed = 3 + depth * 7;
    const heading = -Math.PI / 2 + (Math.random() - 0.5) * 2.4; // loosely upwards
    return {
      x: Math.random(),
      y: Math.random(),
      depth,
      vx: Math.cos(heading) * speed,
      vy: Math.sin(heading) * speed,
      phase: Math.random() * Math.PI * 2,
    };
  });
}

/** A soft round speck, drawn once and stamped for every mote. */
function makeSprite(): HTMLCanvasElement {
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

const wrap = (value: number, size: number) => {
  const span = size + MARGIN * 2;
  return ((((value + MARGIN) % span) + span) % span) - MARGIN;
};

/** Faint dust hovering behind the content. Holds still under reduced motion. */
export function CosmicDust() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const motes = makeMotes();
    const sprite = makeSprite();
    let width = 0;
    let height = 0;
    let frame = 0;
    let time = 0;
    let last: number | undefined;

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const count = Math.min(MAX_MOTES, Math.round((width * height) / PX_PER_MOTE));
      for (const mote of motes.slice(0, count)) {
        const sway = Math.sin(time * 0.25 + mote.phase) * (4 + mote.depth * 10);
        const x = wrap(mote.x * width + mote.vx * time + sway, width);
        const y = wrap(mote.y * height + mote.vy * time, height);
        const radius = 1.6 + mote.depth * 3.2;
        const shimmer = 0.75 + 0.25 * Math.sin(time * 0.5 + mote.phase * 3);
        ctx.globalAlpha = (0.22 + mote.depth * 0.2) * shimmer;
        ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
      }
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };

    const tick = (now: number) => {
      // Capped, so the dust doesn't leap after the tab was in the background.
      time += Math.min(now - (last ?? now), 100) / 1000;
      last = now;
      draw();
      frame = requestAnimationFrame(tick);
    };

    resize();
    window.addEventListener('resize', resize);
    if (!reducedMotion) frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  return (
    <div className="dust" aria-hidden="true">
      <canvas ref={canvasRef} className="dust__canvas" />
    </div>
  );
}
