import { useEffect, useRef } from 'react';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';

interface Star {
  x: number;
  y: number;
  z: number; // depth: drives size + parallax speed
  tw: number; // twinkle phase
}

interface FloatingNumber {
  value: number;
  x: number;
  y: number;
  vy: number;
  life: number; // 0..1, fades in then out
  size: number;
}

/**
 * Deep-space backdrop: a parallax starfield with Mega-Sena numbers (1..60)
 * drifting up and fading, evoking the atmospheric/cosmic noise that powers
 * the "true random" source. Density scales with viewport to stay light on
 * mobile, and it renders a static field when reduced motion is requested.
 */
export function StarfieldBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let stars: Star[] = [];
    let numbers: FloatingNumber[] = [];
    let raf = 0;
    let lastSpawn = 0;

    const seed = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const area = width * height;
      const starCount = Math.min(220, Math.round(area / 6000));
      stars = Array.from({ length: starCount }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        z: Math.random() * 0.8 + 0.2,
        tw: Math.random() * Math.PI * 2,
      }));
    };

    const spawnNumber = () => {
      numbers.push({
        value: Math.floor(Math.random() * 60) + 1,
        x: Math.random() * width,
        y: height + 20,
        vy: -(Math.random() * 0.25 + 0.15),
        life: 0,
        size: Math.random() * 26 + 18,
      });
    };

    const drawStatic = () => {
      ctx.clearRect(0, 0, width, height);
      for (const s of stars) {
        ctx.globalAlpha = 0.5 * s.z + 0.2;
        ctx.fillStyle = '#9fe9d9';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.z * 1.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };

    const render = (t: number) => {
      ctx.clearRect(0, 0, width, height);

      // Stars: gentle upward drift + twinkle.
      for (const s of stars) {
        s.y -= s.z * 0.15;
        if (s.y < 0) s.y = height;
        const twinkle = 0.35 + 0.35 * Math.sin(t / 900 + s.tw);
        ctx.globalAlpha = twinkle * s.z + 0.1;
        ctx.fillStyle = s.z > 0.75 ? '#c9fff2' : '#6fd8c4';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.z * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Floating numbers.
      const maxNumbers = width < 640 ? 7 : 16;
      if (t - lastSpawn > 520 && numbers.length < maxNumbers) {
        spawnNumber();
        lastSpawn = t;
      }
      numbers = numbers.filter((n) => n.life < 1.2 && n.y > -40);
      ctx.font = '600 1px "Space Grotesk", system-ui, sans-serif';
      for (const n of numbers) {
        n.y += n.vy;
        n.life += 0.0022;
        const fade = n.life < 0.2 ? n.life / 0.2 : Math.max(0, 1 - (n.life - 0.2) / 1);
        ctx.globalAlpha = fade * 0.22;
        ctx.fillStyle = '#39f0c8';
        ctx.font = `600 ${n.size}px "Space Grotesk", system-ui, sans-serif`;
        ctx.fillText(String(n.value).padStart(2, '0'), n.x, n.y);
      }
      ctx.globalAlpha = 1;

      raf = requestAnimationFrame(render);
    };

    seed();
    if (reducedMotion) {
      drawStatic();
    } else {
      raf = requestAnimationFrame(render);
    }

    const onResize = () => {
      seed();
      if (reducedMotion) drawStatic();
    };
    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, [reducedMotion]);

  return <canvas ref={canvasRef} className="starfield" aria-hidden="true" />;
}
