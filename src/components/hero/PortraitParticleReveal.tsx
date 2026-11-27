import { useEffect, useRef, useState } from 'react';
import { motion, useMotionValue, useScroll, useTransform, type MotionValue } from 'framer-motion';

interface PortraitParticleRevealProps {
  src: string;
  alt: string;
  progress: MotionValue<number>;
  overrideProgress?: MotionValue<number>;
  motionEnabled: boolean;
  isDark: boolean;
}

interface ParticleField {
  count: number;
  tx: Float32Array;
  ty: Float32Array;
  sx: Float32Array;
  sy: Float32Array;
  r: Uint8Array;
  g: Uint8Array;
  b: Uint8Array;
  lum: Uint8Array;
  delay: Float32Array;
  phase: Float32Array;
}

const BUF_W = 440;
const BUF_H = 520;
const GRID_STEP = 3;

const PORTRAIT_MASK_STYLE = {
  WebkitMaskImage:
    'linear-gradient(to right, rgba(0,0,0,0.08) 0%, #000 32%, #000 88%, rgba(0,0,0,0.12) 100%)',
  maskImage:
    'linear-gradient(to right, rgba(0,0,0,0.08) 0%, #000 32%, #000 88%, rgba(0,0,0,0.12) 100%)',
};

function clampCoord(val: number, min: number, max: number): number {
  if (val < min) return min + (min - val) * 0.5;
  if (val > max) return max - (val - max) * 0.5;
  return val;
}

export function PortraitParticleReveal({
  src,
  alt,
  progress,
  overrideProgress,
  motionEnabled,
  isDark,
}: PortraitParticleRevealProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fieldRef = useRef<ParticleField | null>(null);
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

  const [isPinnedStage, setIsPinnedStage] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 640 : true
  );
  const [fieldReady, setFieldReady] = useState(false);

  useEffect(() => {
    const onResize = () => setIsPinnedStage(window.innerWidth >= 640);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const { scrollYProgress: mobileProgress } = useScroll({
    target: containerRef,
    offset: ['start 90%', 'center 46%'],
  });

  const baseProgress = isPinnedStage ? progress : mobileProgress;
  const fallbackOverride = useMotionValue(-1);
  const overrideMV = overrideProgress ?? fallbackOverride;
  const activeProgress = useTransform([baseProgress, overrideMV], ([a, o]: number[]) =>
    o >= 0 ? o : a
  );
  const activeProgressRef = useRef(activeProgress);
  activeProgressRef.current = activeProgress;

  const imgOpacity = useTransform(activeProgress, [0.74, 0.92], [0, 1]);
  const canvasOpacity = useTransform(activeProgress, [0, 0.12, 0.82, 0.97], [0, 1, 1, 0]);

  // Sample offscreen portrait pixels into typed arrays aligned to CSS object-cover object-top
  useEffect(() => {
    if (!motionEnabled) {
      fieldRef.current = null;
      setFieldReady(false);
      return;
    }

    let cancelled = false;
    const img = new Image();
    img.src = src;

    img.onload = () => {
      if (cancelled) return;
      const offscreen = document.createElement('canvas');
      offscreen.width = BUF_W;
      offscreen.height = BUF_H;
      const octx = offscreen.getContext('2d', { willReadFrequently: true });
      if (!octx) return;

      const scale = Math.max(BUF_W / img.naturalWidth, BUF_H / img.naturalHeight);
      const drawW = img.naturalWidth * scale;
      const drawH = img.naturalHeight * scale;
      const drawX = (BUF_W - drawW) * 0.5;
      const drawY = 0;

      octx.drawImage(img, drawX, drawY, drawW, drawH);
      const pixels = octx.getImageData(0, 0, BUF_W, BUF_H).data;

      const maxCount = Math.ceil(BUF_W / GRID_STEP) * Math.ceil(BUF_H / GRID_STEP);
      const tx = new Float32Array(maxCount);
      const ty = new Float32Array(maxCount);
      const sx = new Float32Array(maxCount);
      const sy = new Float32Array(maxCount);
      const rArr = new Uint8Array(maxCount);
      const gArr = new Uint8Array(maxCount);
      const bArr = new Uint8Array(maxCount);
      const lumArr = new Uint8Array(maxCount);
      const delay = new Float32Array(maxCount);
      const phase = new Float32Array(maxCount);

      let seed = 133791;
      const rand = () => {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        return seed / 4294967296;
      };

      const faceCx = BUF_W * 0.52;
      const faceCy = BUF_H * 0.36;
      const maxDist = Math.hypot(BUF_W * 0.6, BUF_H * 0.65);

      let count = 0;
      for (let y = 1; y < BUF_H - 1; y += GRID_STEP) {
        for (let x = 1; x < BUF_W - 1; x += GRID_STEP) {
          const idx = (y * BUF_W + x) * 4;
          const a = pixels[idx + 3];
          if (a <= 128) continue;

          const pr = pixels[idx];
          const pg = pixels[idx + 1];
          const pb = pixels[idx + 2];
          const lum = Math.round(0.299 * pr + 0.587 * pg + 0.114 * pb);

          const hSample = rand();
          if (lum <= 18 && hSample >= 0.35) continue;

          const angle = rand() * Math.PI * 2;
          const farCloud = rand() >= 0.6;
          const spread = farCloud ? 60 + rand() * 85 : 18 + rand() * 42;
          const rawSx = x + Math.cos(angle) * spread;
          const rawSy = y + Math.sin(angle) * spread;

          tx[count] = x;
          ty[count] = y;
          sx[count] = clampCoord(rawSx, 2, BUF_W - 3);
          sy[count] = clampCoord(rawSy, 2, BUF_H - 3);
          rArr[count] = pr;
          gArr[count] = pg;
          bArr[count] = pb;
          lumArr[count] = lum;

          const distNorm = Math.min(Math.hypot(x - faceCx, y - faceCy) / maxDist, 1);
          const verticalWave = (y / BUF_H) * 0.32;
          const rawDelay = 0.04 + verticalWave + distNorm * 0.14 + rand() * 0.16;
          delay[count] = Math.min(0.56, Math.max(0.04, rawDelay));
          phase[count] = rand() * Math.PI * 2;
          count++;
        }
      }

      fieldRef.current = {
        count,
        tx: tx.subarray(0, count),
        ty: ty.subarray(0, count),
        sx: sx.subarray(0, count),
        sy: sy.subarray(0, count),
        r: rArr.subarray(0, count),
        g: gArr.subarray(0, count),
        b: bArr.subarray(0, count),
        lum: lumArr.subarray(0, count),
        delay: delay.subarray(0, count),
        phase: phase.subarray(0, count),
      };
      setFieldReady(true);
    };

    return () => {
      cancelled = true;
    };
  }, [src, motionEnabled]);

  // Direct ImageData pixel renderer synchronized with scroll progress & paused offscreen
  useEffect(() => {
    if (!motionEnabled || !fieldReady) return;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const frameImg = ctx.createImageData(BUF_W, BUF_H);
    const data = frameImg.data;
    const buf32 = new Uint32Array(data.buffer);

    let isVisible = true;
    let lastDrawnP = -1;
    let rafId = 0;
    const startTime = performance.now();

    const obs = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry.isIntersecting;
      },
      { threshold: 0.01 }
    );
    obs.observe(container);

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden || !isVisible) return;

      const field = fieldRef.current;
      if (!field) return;

      const rawP = activeProgressRef.current.get();
      const p = rawP < 0 ? 0 : rawP > 1 ? 1 : rawP;
      if (p >= 0.98 && lastDrawnP >= 0.98) return;
      lastDrawnP = p;

      buf32.fill(0);

      const t = (now - startTime) * 0.001;
      const dark = isDarkRef.current;
      const hiR = dark ? 43 : 12;
      const hiG = dark ? 217 : 117;
      const hiB = dark ? 254 : 140;

      const { count, tx, ty, sx, sy, r, g, b, lum, delay, phase } = field;

      for (let i = 0; i < count; i++) {
        let u = (p - delay[i]) / 0.32;
        if (u < 0) u = 0;
        else if (u > 1) u = 1;

        const inv = 1 - u;
        const ease = 1 - inv * inv * inv;

        const driftAmp = (1 - ease) * 2.4;
        const ph = phase[i];
        const dx = Math.sin(t * 0.9 + ph) * driftAmp;
        const dy = Math.cos(t * 0.75 + ph * 1.3) * driftAmp;

        const px = (sx[i] + (tx[i] - sx[i]) * ease + dx + 0.5) | 0;
        const py = (sy[i] + (ty[i] - sy[i]) * ease + dy + 0.5) | 0;

        let outR: number;
        let outG: number;
        let outB: number;
        let outA: number;

        if (u < 0.05) {
          const stippleLum = dark
            ? Math.min(255, 70 + lum[i] * 0.78)
            : Math.max(18, Math.round(lum[i] * 0.45));
          outR = stippleLum;
          outG = dark ? Math.min(255, Math.round(stippleLum * 1.02)) : stippleLum;
          outB = dark ? Math.min(255, Math.round(stippleLum * 1.05)) : stippleLum;
          outA = Math.min(248, 110 + ((lum[i] * 0.55) | 0));
        } else if (u <= 0.92) {
          const wave = Math.sin(u * Math.PI) * 0.55;
          const colorMix = (u - 0.05) / 0.87;
          const baseVal = dark ? Math.min(255, 70 + lum[i] * 0.78) : Math.max(18, lum[i] * 0.45);
          const mr = baseVal + (r[i] - baseVal) * colorMix;
          const mg = baseVal + (g[i] - baseVal) * colorMix;
          const mb = baseVal + (b[i] - baseVal) * colorMix;
          outR = (mr + (hiR - mr) * wave) | 0;
          outG = (mg + (hiG - mg) * wave) | 0;
          outB = (mb + (hiB - mb) * wave) | 0;
          outA = Math.min(255, (150 + 105 * colorMix) | 0);
        } else {
          outR = r[i];
          outG = g[i];
          outB = b[i];
          outA = 255;
        }

        const sz = ease < 0.35 ? 1 : ease < 0.85 ? 2 : 3;
        const xEnd = px + sz;
        const yEnd = py + sz;

        for (let yy = py; yy < yEnd; yy++) {
          if (yy < 0 || yy >= BUF_H) continue;
          const rowOff = yy * BUF_W;
          for (let xx = px; xx < xEnd; xx++) {
            if (xx < 0 || xx >= BUF_W) continue;
            const pIdx = (rowOff + xx) * 4;
            data[pIdx] = outR;
            data[pIdx + 1] = outG;
            data[pIdx + 2] = outB;
            data[pIdx + 3] = outA;
          }
        }
      }

      ctx.putImageData(frameImg, 0, 0);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      obs.disconnect();
    };
  }, [motionEnabled, fieldReady, isPinnedStage]);

  return (
    <div
      ref={containerRef}
      className="relative mx-auto h-[250px] sm:h-[265px] lg:h-[520px] w-full max-w-[440px] overflow-hidden rounded-lg"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-accent/10 blur-3xl"
      />

      {/* Shared horizontal edge mask wrapping both pixel canvas and crisp portrait photograph */}
      <div className="relative h-full w-full" style={PORTRAIT_MASK_STYLE}>
        {motionEnabled && (
          <motion.canvas
            ref={canvasRef}
            width={BUF_W}
            height={BUF_H}
            aria-hidden="true"
            style={{ opacity: canvasOpacity }}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-top contrast-[1.06]"
          />
        )}

        <motion.img
          src={src}
          alt={alt}
          style={motionEnabled ? { opacity: imgOpacity } : undefined}
          className="h-full w-full object-cover object-top contrast-[1.06]"
        />
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-bg to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-bg via-bg/45 to-transparent"
      />
    </div>
  );
}
