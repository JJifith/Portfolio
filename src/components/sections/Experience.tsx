import { useEffect, useRef, useState } from 'react';
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { Briefcase } from 'lucide-react';
import { FolioChapter } from '@/components/layout/FolioChapter';
import { experienceItems } from '@/data/background';
import { useActiveScene } from '@/hooks/useActiveScene';

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/:-';

function useDecodedCaption(text: string, revealProgress: MotionValue<number> | undefined, enabled: boolean) {
  const [display, setDisplay] = useState(text);
  const decodedRef = useRef(false);

  useEffect(() => {
    if (!enabled || !revealProgress) {
      setDisplay(text);
      return;
    }

    let rafId = 0;
    const runDecode = () => {
      cancelAnimationFrame(rafId);
      const start = performance.now();
      const duration = 560;
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / duration);
        const settled = Math.floor(p * text.length);
        let out = '';
        for (let i = 0; i < text.length; i++) {
          if (i < settled || text[i] === ' ') {
            out += text[i];
          } else {
            out += GLYPHS[Math.floor((now / 28 + i * 7) % GLYPHS.length)];
          }
        }
        setDisplay(out);
        if (p < 1) {
          rafId = requestAnimationFrame(step);
        } else {
          setDisplay(text);
        }
      };
      rafId = requestAnimationFrame(step);
    };

    const unsub = revealProgress.on('change', (v) => {
      if (v >= 0.08 && !decodedRef.current) {
        decodedRef.current = true;
        runDecode();
      } else if (v < 0.03) {
        decodedRef.current = false;
        setDisplay(text);
      }
    });

    if (revealProgress.get() >= 0.08) {
      decodedRef.current = true;
      setDisplay(text);
    }

    return () => {
      unsub();
      cancelAnimationFrame(rafId);
    };
  }, [text, revealProgress, enabled]);

  return display;
}

function ExperienceDossier({
  revealProgress,
  exitProgress,
  motionEnabled,
  isEmbedded,
}: {
  revealProgress?: MotionValue<number>;
  exitProgress?: MotionValue<number>;
  motionEnabled: boolean;
  isEmbedded: boolean;
}) {
  const fallbackReveal = useMotionValue(1);
  const fallbackExit = useMotionValue(0);
  const rMV = revealProgress ?? fallbackReveal;
  const eMV = exitProgress ?? fallbackExit;

  // Effect 1: Split-line masked heading + decoded eyebrow + laser divider rule
  const eyebrowText = useDecodedCaption('02 / CHAPTER', revealProgress, isEmbedded && motionEnabled);
  const titleY = useTransform(rMV, [0.06, 0.42], ['105%', '0%']);
  const titleOp = useTransform(rMV, [0.06, 0.34], [0, 1]);

  // Effect 2: 3D perspective depth arrival + "past-the-viewer" fly-past exit + pointer micro-tilt
  const enterScale = useTransform(rMV, [0.08, 0.68], [0.92, 1]);
  const enterRotX = useTransform(rMV, [0.08, 0.68], [9, 0]);
  const enterY = useTransform(rMV, [0.08, 0.68], [44, 0]);
  const enterOp = useTransform(rMV, [0.06, 0.46], [0, 1]);
  const enterBlurPx = useTransform(rMV, [0.08, 0.56], [8, 0]);

  const exitScale = useTransform(eMV, [0, 1], [1, 1.28]);
  const exitY = useTransform(eMV, [0, 1], [0, -28]);
  const exitOp = useTransform(eMV, [0, 0.72, 1], [1, 0.25, 0]);
  const exitBlurPx = useTransform(eMV, [0, 1], [0, 12]);

  const stageScale = useTransform([enterScale, exitScale], ([a, b]: number[]) => a * b);
  const stageY = useTransform([enterY, exitY], ([a, b]: number[]) => a + b);
  const stageOp = useTransform([enterOp, exitOp], ([a, b]: number[]) => a * b);
  const stageFilter = useTransform(
    [enterBlurPx, exitBlurPx],
    ([eb, xb]: number[]) => `blur(${(eb + xb).toFixed(1)}px)`
  );

  // Subtle interactive tilt inside the settled dossier card
  const rawTiltX = useMotionValue(0);
  const rawTiltY = useMotionValue(0);
  const tiltX = useSpring(rawTiltX, { stiffness: 220, damping: 24 });
  const tiltY = useSpring(rawTiltY, { stiffness: 220, damping: 24 });
  const [spotPos, setSpotPos] = useState({ x: 50, y: 30, active: false });

  // Effect 3: Laser-drawn vertical timeline spine & staggered items
  const spineScaleY = useTransform(rMV, [0.28, 0.72], [0, 1]);
  const metaOp = useTransform(rMV, [0.24, 0.56], [0, 1]);
  const metaX = useTransform(rMV, [0.24, 0.56], [-18, 0]);
  const summaryOp = useTransform(rMV, [0.34, 0.66], [0, 1]);
  const summaryY = useTransform(rMV, [0.34, 0.66], [14, 0]);

  // Individual highlight transforms (explicitly declared hooks for safe fixed count)
  const h0Op = useTransform(rMV, [0.44, 0.74], [0, 1]);
  const h0Y = useTransform(rMV, [0.44, 0.74], [14, 0]);
  const h1Op = useTransform(rMV, [0.56, 0.86], [0, 1]);
  const h1Y = useTransform(rMV, [0.56, 0.86], [14, 0]);
  const h2Op = useTransform(rMV, [0.68, 0.96], [0, 1]);
  const h2Y = useTransform(rMV, [0.68, 0.96], [14, 0]);
  const highlightMotion = [
    { op: h0Op, y: h0Y },
    { op: h1Op, y: h1Y },
    { op: h2Op, y: h2Y },
  ];

  // Track exit/enter visibility cleanly for assistive / test attributes
  const [isInteractive, setIsInteractive] = useState(!isEmbedded);
  useMotionValueEvent(rMV, 'change', (v) => {
    if (!isEmbedded) return;
    setIsInteractive(v >= 0.85 && eMV.get() < 0.05);
  });
  useMotionValueEvent(eMV, 'change', (v) => {
    if (!isEmbedded) return;
    setIsInteractive(rMV.get() >= 0.85 && v < 0.05);
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!motionEnabled || !isInteractive) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const ny = (e.clientY - rect.top) / Math.max(rect.height, 1);
    rawTiltY.set((nx - 0.5) * 4.4);
    rawTiltX.set(-(ny - 0.5) * 3.6);
    setSpotPos({ x: nx * 100, y: ny * 100, active: true });
  };

  const handlePointerLeave = () => {
    rawTiltX.set(0);
    rawTiltY.set(0);
    setSpotPos((prev) => ({ ...prev, active: false }));
  };

  return (
    <motion.div
      style={
        isEmbedded && motionEnabled
          ? {
              scale: stageScale,
              y: stageY,
              opacity: stageOp,
              filter: stageFilter,
              perspective: 1200,
              rotateX: enterRotX,
            }
          : undefined
      }
      className="w-full will-change-transform"
    >
      {isEmbedded && (
        <div className="mb-6 lg:mb-8 pb-4">
          <div className="flex items-center justify-between gap-4">
            <span className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-accent">
              {eyebrowText}
            </span>
          </div>
          <div className="mt-2 overflow-hidden">
            <motion.h2
              style={motionEnabled ? { y: titleY, opacity: titleOp } : undefined}
              className="text-3xl font-bold tracking-tight text-fg sm:text-5xl"
            >
              Experience
            </motion.h2>
          </div>
          <div
            id="experience-divider-anchor"
            aria-hidden="true"
            className="mt-4 h-[1px] w-full opacity-0"
          />
        </div>
      )}

      <motion.div
        style={
          motionEnabled && isEmbedded
            ? {
                rotateX: tiltX,
                rotateY: tiltY,
                transformStyle: 'preserve-3d',
              }
            : undefined
        }
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="relative overflow-hidden rounded-xl border border-border/85 bg-card/65 p-5 sm:p-7 lg:p-9 backdrop-blur-md shadow-[0_24px_60px_rgba(0,0,0,0.45)] transition-colors hover:border-accent/40"
      >
        {/* Subtle cursor-tracked accent edge sheen */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: spotPos.active ? 1 : 0,
            background: `radial-gradient(520px circle at ${spotPos.x}% ${spotPos.y}%, rgba(43, 217, 254, 0.08), transparent 60%)`,
          }}
        />

        {/* Effect 3: Laser-drawn vertical accent timeline rail */}
        <motion.div
          aria-hidden="true"
          style={
            isEmbedded && motionEnabled
              ? { scaleY: spineScaleY, transformOrigin: 'top center' }
              : undefined
          }
          className="pointer-events-none absolute left-3 top-6 bottom-6 hidden w-[2px] rounded-full bg-gradient-to-b from-accent via-accent/60 to-transparent lg:block"
        />

        <div className="relative divide-y divide-border/80">
          {experienceItems.map((exp) => (
            <article key={exp.id} className="grid grid-cols-1 gap-5 py-1 lg:grid-cols-12 lg:gap-8 lg:pl-5">
              <motion.div
                style={isEmbedded && motionEnabled ? { opacity: metaOp, x: metaX } : undefined}
                className="min-w-0 lg:col-span-4"
              >
                <div className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                  <Briefcase className="h-3.5 w-3.5" />
                  <span>{exp.period}</span>
                </div>
                <h3 className="mt-3 font-display text-2xl font-bold text-fg sm:text-3xl">{exp.role}</h3>
                <p className="mt-1 text-sm font-semibold text-fg">{exp.organization}</p>
                <p className="text-xs text-fg-muted">{exp.location}</p>
                {exp.supervisor && (
                  <p className="mt-3 border-l-2 border-accent/45 pl-3 font-mono text-[11px] leading-relaxed text-fg-muted">
                    {exp.supervisor}
                  </p>
                )}
              </motion.div>

              <div className="min-w-0 space-y-4 lg:col-span-8">
                <motion.p
                  style={isEmbedded && motionEnabled ? { opacity: summaryOp, y: summaryY } : undefined}
                  className="text-sm leading-relaxed text-fg sm:text-base"
                >
                  {exp.summary}
                </motion.p>

                <ul className="space-y-2.5 border-t border-border/80 pt-4 text-sm text-fg-muted">
                  {exp.highlights.map((point, idx) => {
                    const hm = highlightMotion[idx] ?? highlightMotion[highlightMotion.length - 1];
                    return (
                      <motion.li
                        key={idx}
                        style={isEmbedded && motionEnabled ? { opacity: hm.op, y: hm.y } : undefined}
                        className="flex items-start gap-3 rounded-lg border border-transparent bg-bg/35 px-3 py-2.5 transition-colors hover:border-accent/25 hover:text-fg"
                      >
                        <span className="mt-0.5 shrink-0 font-mono text-[11px] font-semibold text-accent tabular">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span>{point}</span>
                      </motion.li>
                    );
                  })}
                </ul>
              </div>
            </article>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

export function Experience({
  embedded = false,
  revealProgress,
  exitProgress,
}: {
  embedded?: boolean;
  revealProgress?: MotionValue<number>;
  exitProgress?: MotionValue<number>;
}) {
  const { motionEnabled } = useActiveScene();

  if (embedded) {
    return (
      <div
        data-stage-scroll
        className="monograph-container w-full max-h-[100svh] overflow-y-auto overscroll-contain py-4 pt-20 lg:overflow-visible"
      >
        <ExperienceDossier
          revealProgress={revealProgress}
          exitProgress={exitProgress}
          motionEnabled={motionEnabled}
          isEmbedded={true}
        />
      </div>
    );
  }

  return (
    <FolioChapter id="experience" chapterNumber="02" chapterTitle="Experience">
      <ExperienceDossier motionEnabled={motionEnabled} isEmbedded={false} />
    </FolioChapter>
  );
}
