import type { ReactNode } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { Award, GraduationCap } from 'lucide-react';
import { FolioChapter } from '@/components/layout/FolioChapter';
import { certifications, educationItems } from '@/data/background';
import { useActiveScene } from '@/hooks/useActiveScene';
import { eduBlockMVs } from '@/lib/stageDirector';

function SprayBlock({
  blockId,
  mv,
  enabled,
  className,
  children,
}: {
  blockId: string;
  mv: MotionValue<number>;
  enabled: boolean;
  className?: string;
  children: ReactNode;
}) {
  const blurPx = useTransform(mv, [0, 1], [7, 0]);
  const filter = useMotionTemplate`blur(${blurPx}px)`;
  const scale = useTransform(mv, [0, 1], [0.985, 1]);

  return (
    <motion.div
      data-spray-block={blockId}
      style={enabled ? { opacity: mv, filter, scale } : undefined}
      className={className}
    >
      {children}
    </motion.div>
  );
}

function EducationContent({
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
  const stageOp = useTransform(rMV, [0, 0.1], [0, 1]);
  const sprayEnabled = isEmbedded && motionEnabled;

  const certChunks = [
    certifications.slice(0, 2),
    certifications.slice(2, 4),
    certifications.slice(4),
  ];

  return (
    <motion.div style={sprayEnabled ? { opacity: stageOp } : undefined} className="w-full">
      {isEmbedded && (
        <SprayBlock
          blockId="edu-header"
          mv={eduBlockMVs[0]}
          enabled={sprayEnabled}
          className="mb-5 lg:mb-6 border-b border-border pb-3"
        >
          <span className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-accent">
            05 / CHAPTER
          </span>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-fg sm:text-4xl lg:text-5xl">
            Education &amp; Certifications
          </h2>
        </SprayBlock>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
        <div className="min-w-0 lg:col-span-7">
          <div className="divide-y divide-border border-y border-border">
            {educationItems.map((edu, idx) => (
              <SprayBlock
                key={edu.id}
                blockId={`edu-${idx}`}
                mv={eduBlockMVs[idx + 1] ?? eduBlockMVs[3]}
                enabled={sprayEnabled}
                className="py-3.5 lg:py-4"
              >
                {idx === 0 && (
                  <div className="mb-3 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-fg-muted">
                    <GraduationCap className="h-4 w-4 text-accent" />
                    <span>Education</span>
                  </div>
                )}

                <article>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-fg sm:text-lg">
                      {edu.degree}
                    </h3>
                    {edu.period && (
                      <span className="font-mono text-xs text-fg-muted">{edu.period}</span>
                    )}
                  </div>

                  <p className="mt-0.5 text-sm font-medium text-fg">{edu.institution}</p>
                  {edu.university && <p className="text-xs text-fg-muted">{edu.university}</p>}

                  <div className="mt-2 inline-flex rounded-full border border-accent/35 bg-surface px-3 py-0.5 font-mono text-xs font-semibold text-accent tabular">
                    {edu.score}
                  </div>

                  {edu.highlights && (
                    <ul className="mt-2 space-y-0.5 text-xs leading-relaxed text-fg-muted">
                      {edu.highlights.map((h, hIdx) => (
                        <li key={hIdx}>• {h}</li>
                      ))}
                    </ul>
                  )}
                </article>
              </SprayBlock>
            ))}
          </div>
        </div>

        <div className="min-w-0 lg:col-span-5">
          {certChunks.map((chunk, chunkIdx) => (
            <SprayBlock
              key={chunkIdx}
              blockId={`edu-certs-${chunkIdx}`}
              mv={eduBlockMVs[4 + chunkIdx] ?? eduBlockMVs[6]}
              enabled={sprayEnabled}
            >
              {chunkIdx === 0 && (
                <div className="mb-4 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-fg-muted">
                  <Award className="h-4 w-4 text-accent" />
                  <span>Certifications</span>
                </div>
              )}

              <ul
                className={`divide-y divide-border ${chunkIdx === 0 ? 'border-t border-border' : ''} border-b border-border`}
              >
                {chunk.map((cert) => (
                  <li
                    key={cert.title}
                    className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"
                  >
                    <div>
                      <div className="text-sm font-medium text-fg">{cert.title}</div>
                      <div className="text-xs text-fg-muted">{cert.provider}</div>
                    </div>
                    {cert.date && (
                      <span className="shrink-0 font-mono text-xs text-fg-muted tabular">
                        {cert.date}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </SprayBlock>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

export function Education({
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
        <EducationContent
          revealProgress={revealProgress}
          motionEnabled={motionEnabled}
          isEmbedded={true}
        />
      </div>
    );
  }

  return (
    <FolioChapter id="education" chapterNumber="05" chapterTitle="Education & Certifications">
      <EducationContent motionEnabled={motionEnabled} isEmbedded={false} />
    </FolioChapter>
  );
}
