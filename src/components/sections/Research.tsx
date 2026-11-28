import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import { FolioChapter } from '@/components/layout/FolioChapter';
import { researchItems } from '@/data/background';
import { useActiveScene } from '@/hooks/useActiveScene';

function ResearchBlueprintCards({
  revealProgress,
  motionEnabled,
  isEmbedded,
}: {
  revealProgress?: MotionValue<number>;
  motionEnabled: boolean;
  isEmbedded: boolean;
}) {
  const fallback = useMotionValue(1);
  const rMV = revealProgress ?? fallback;

  // Effect 1: Cyan blueprint scanner sweeping left -> right across stage header and cards
  const scanLeft = useTransform(rMV, [0.02, 0.88], ['0%', '100%']);
  const scanOp = useTransform(rMV, [0, 0.08, 0.84, 0.96], [0, 1, 1, 0]);
  const clipPct = useTransform(rMV, [0.04, 0.72], [100, 0]);
  const headerClip = useMotionTemplate`inset(0% ${clipPct}% 0% 0%)`;
  const ruleScaleX = useTransform(rMV, [0.08, 0.56], [0, 1]);

  // Effect 2 & 3: Dual dossier blueprint unfold + top laser border trace
  const c0Op = useTransform(rMV, [0.16, 0.54], [0, 1]);
  const c0Y = useTransform(rMV, [0.16, 0.54], [28, 0]);
  const c0Scale = useTransform(rMV, [0.16, 0.54], [0.95, 1]);
  const c0Blur = useTransform(rMV, [0.16, 0.50], [6, 0]);
  const c0Filter = useMotionTemplate`blur(${c0Blur}px)`;

  const c1Op = useTransform(rMV, [0.34, 0.74], [0, 1]);
  const c1Y = useTransform(rMV, [0.34, 0.74], [28, 0]);
  const c1Scale = useTransform(rMV, [0.34, 0.74], [0.95, 1]);
  const c1Blur = useTransform(rMV, [0.34, 0.70], [6, 0]);
  const c1Filter = useMotionTemplate`blur(${c1Blur}px)`;

  const border0X = useTransform(rMV, [0.22, 0.68], [0, 1]);
  const border1X = useTransform(rMV, [0.40, 0.86], [0, 1]);

  const cardAnim = [
    { op: c0Op, y: c0Y, scale: c0Scale, filter: c0Filter, border: border0X },
    { op: c1Op, y: c1Y, scale: c1Scale, filter: c1Filter, border: border1X },
  ];

  return (
    <div className="relative w-full">
      {isEmbedded && motionEnabled && (
        <motion.div
          aria-hidden="true"
          style={{ left: scanLeft, opacity: scanOp }}
          className="pointer-events-none absolute top-0 bottom-0 z-30 w-[2px] -translate-x-1/2 bg-gradient-to-b from-transparent via-accent to-transparent shadow-[0_0_24px_rgba(43,217,254,0.95)]"
        />
      )}

      {isEmbedded && (
        <div className="mb-5 lg:mb-7 pb-3">
          <motion.div style={motionEnabled ? { clipPath: headerClip } : undefined}>
            <span className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-accent">
              03 / CHAPTER
            </span>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-fg sm:text-4xl lg:text-5xl">
              Research &amp; Publications
            </h2>
          </motion.div>
          <motion.div
            style={motionEnabled ? { scaleX: ruleScaleX, transformOrigin: 'left center' } : undefined}
            className="mt-3.5 h-[1px] w-full bg-gradient-to-r from-accent/70 via-border to-transparent"
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-6">
        {researchItems.map((item, idx) => {
          const anim = cardAnim[idx] ?? cardAnim[cardAnim.length - 1];
          return (
            <motion.article
              key={item.id}
              style={
                isEmbedded && motionEnabled
                  ? {
                      opacity: anim.op,
                      y: anim.y,
                      scale: anim.scale,
                      filter: anim.filter,
                    }
                  : undefined
              }
              className="relative flex flex-col justify-between overflow-hidden rounded-xl border border-border/85 bg-card/70 p-5 sm:p-6 backdrop-blur-md shadow-[0_18px_48px_rgba(0,0,0,0.4)] transition-colors hover:border-accent/45"
            >
              {/* Laser-drawn top edge trace */}
              <motion.div
                aria-hidden="true"
                style={
                  isEmbedded && motionEnabled
                    ? { scaleX: anim.border, transformOrigin: 'left center' }
                    : undefined
                }
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-accent via-accent/60 to-transparent"
              />

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 rounded-full border border-accent/35 bg-accent/10 px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent">
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>{item.type}</span>
                  </div>
                  <span className="font-mono text-xs text-fg-muted">{item.period}</span>
                </div>

                <h3 className="font-display text-lg font-bold leading-snug text-fg sm:text-xl">
                  {item.title}
                </h3>

                <div className="space-y-0.5 text-xs">
                  <p className="text-fg-muted">{item.venueOrOrg}</p>
                  <p className="font-medium text-fg">{item.supervisorOrAuthors}</p>
                </div>

                <p className="text-sm leading-relaxed text-fg-muted">{item.summary}</p>

                <ul className="space-y-2 border-t border-border/80 pt-3 text-xs sm:text-sm text-fg-muted">
                  {item.highlights.map((point, hIdx) => (
                    <li key={hIdx} className="flex items-start gap-2.5">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {item.doi && item.doiUrl && (
                <div className="pt-4">
                  <a
                    href={item.doiUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg/60 px-4 py-1.5 font-mono text-xs font-medium text-fg transition-colors hover:border-accent hover:text-accent break-all"
                  >
                    <span>IEEE DOI: {item.doi}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  </a>
                </div>
              )}
            </motion.article>
          );
        })}
      </div>
    </div>
  );
}

export function Research({
  embedded = false,
  revealProgress,
}: {
  embedded?: boolean;
  revealProgress?: MotionValue<number>;
}) {
  const { motionEnabled } = useActiveScene();

  if (embedded) {
    return (
      <div
        data-stage-scroll
        className="monograph-container w-full max-h-[calc(100svh-4rem)] overflow-y-auto overscroll-contain py-4 pt-16 lg:overflow-visible lg:pt-20"
      >
        <ResearchBlueprintCards
          revealProgress={revealProgress}
          motionEnabled={motionEnabled}
          isEmbedded={true}
        />
      </div>
    );
  }

  return (
    <FolioChapter id="research" chapterNumber="03" chapterTitle="Research & Publications">
      <ResearchBlueprintCards motionEnabled={motionEnabled} isEmbedded={false} />
    </FolioChapter>
  );
}
