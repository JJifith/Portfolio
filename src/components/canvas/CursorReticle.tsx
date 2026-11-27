import { useEffect, useRef } from 'react';
import { useActiveScene } from '@/hooks/useActiveScene';
import { useTheme } from '@/hooks/useTheme';

interface Point {
  x: number;
  y: number;
}

// Smooth delayed comet/ray cursor trail matching interactive reference aesthetic
export function CursorReticle() {
  const { motionEnabled } = useActiveScene();
  const { theme } = useTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    if (!motionEnabled || !window.matchMedia('(pointer: fine)').matches) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    let hasMoved = false;
    let targetX = -100;
    let targetY = -100;
    let headX = -100;
    let headY = -100;
    let hoverScale = 1;
    let targetHoverScale = 1;

    const MAX_TRAIL = 26;
    const trail: Point[] = [];

    const onMove = (e: PointerEvent) => {
      if (!hasMoved) {
        headX = e.clientX;
        headY = e.clientY;
        hasMoved = true;
      }
      targetX = e.clientX;
      targetY = e.clientY;
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest('a, button, [role="tab"], [data-cursor]');
      targetHoverScale = interactive ? 1.85 : 1;
    };

    const onLeave = () => {
      hasMoved = false;
      trail.length = 0;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    let rafId = 0;
    const render = () => {
      rafId = requestAnimationFrame(render);
      if (document.hidden || !hasMoved) {
        ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
        return;
      }

      // Noticeable smooth delay on pointer head
      headX += (targetX - headX) * 0.135;
      headY += (targetY - headY) * 0.135;
      hoverScale += (targetHoverScale - hoverScale) * 0.15;

      trail.push({ x: headX, y: headY });
      if (trail.length > MAX_TRAIL) trail.shift();

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      const isDark = themeRef.current === 'dark';
      const rgb = isDark ? '43, 217, 254' : '12, 117, 140';

      // Draw smooth tapered glowing comet ray from tail to lagged head
      if (trail.length > 2) {
        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.shadowColor = `rgba(${rgb}, ${isDark ? 0.65 : 0.35})`;
        ctx.shadowBlur = isDark ? 14 : 8;

        for (let i = 1; i < trail.length - 1; i++) {
          const p0 = trail[i - 1];
          const p1 = trail[i];
          const p2 = trail[i + 1];
          const mx0 = (p0.x + p1.x) * 0.5;
          const my0 = (p0.y + p1.y) * 0.5;
          const mx1 = (p1.x + p2.x) * 0.5;
          const my1 = (p1.y + p2.y) * 0.5;

          const progress = i / (trail.length - 1);
          const alpha = Math.pow(progress, 2.0) * (isDark ? 0.85 : 0.65);
          const width = 0.5 + Math.pow(progress, 1.5) * 3.1;

          ctx.beginPath();
          ctx.moveTo(mx0, my0);
          ctx.quadraticCurveTo(p1.x, p1.y, mx1, my1);
          ctx.strokeStyle = `rgba(${rgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = width;
          ctx.stroke();
        }
        ctx.restore();
      }

      // Leading glowing dot + subtle interactive hover ring
      ctx.save();
      ctx.beginPath();
      ctx.arc(headX, headY, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${rgb}, 1)`;
      ctx.shadowColor = `rgba(${rgb}, 0.9)`;
      ctx.shadowBlur = 10;
      ctx.fill();

      if (hoverScale > 1.08) {
        ctx.beginPath();
        ctx.arc(headX, headY, 8 * hoverScale, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(${rgb}, 0.55)`;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }
      ctx.restore();
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [motionEnabled]);

  if (!motionEnabled) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 hidden lg:block"
    />
  );
}
