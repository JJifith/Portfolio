import type { ReactNode } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { Cpu, Wrench } from 'lucide-react';
import { FolioChapter } from '@/components/layout/FolioChapter';
import { skillGroups } from '@/data/background';
import { useActiveScene } from '@/hooks/useActiveScene';
import { toolkitBlockMVs } from '@/lib/stageDirector';
import { cn } from '@/lib/utils';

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

function ToolkitContent({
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

  return (
    <motion.div style={sprayEnabled ? { opacity: stageOp } : undefined} className="w-full">
      {isEmbedded && (
        <SprayBlock
          blockId="toolkit-header"
          mv={toolkitBlockMVs[0]}
          enabled={sprayEnabled}
          className="mb-5 lg:mb-6 border-b border-border pb-3"
        >
          <span className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-accent">
            04 / CHAPTER
          </span>
          <div className="mt-1.5 flex items-center gap-3">
            <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-4xl lg:text-5xl">
              Toolkit
            </h2>
            <Wrench className="h-5 w-5 text-accent sm:h-6 sm:w-6" />
          </div>
        </SprayBlock>
      )}

      <div className="grid grid-cols-1 divide-y divide-border border-y border-border md:grid-cols-2 md:divide-y-0 md:gap-x-10">
        {skillGroups.map((group, idx) => (
          <SprayBlock
            key={group.domain}
            blockId={`toolkit-${idx}`}
            mv={toolkitBlockMVs[idx + 1] ?? toolkitBlockMVs[5]}
            enabled={sprayEnabled}
            className={cn(
              'py-4 lg:py-5 md:border-b md:border-border',
              group.isModelGroup && 'bg-surface/40 px-4 rounded-md md:border'
            )}
          >
            <div className="flex items-center gap-2">
              {group.isModelGroup && <Cpu className="h-3.5 w-3.5 text-accent shrink-0" />}
              <h3 className="font-display text-base font-bold text-fg">{group.domain}</h3>
            </div>
            <p className="mt-1 text-xs text-fg-muted">{group.summary}</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {group.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-sm border border-border bg-card/80 px-2.5 py-1 font-mono text-xs text-fg"
                >
                  {skill}
                </span>
              ))}
            </div>
          </SprayBlock>
        ))}
      </div>
    </motion.div>
  );
}

export function Toolkit({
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
        <ToolkitContent
          revealProgress={revealProgress}
          motionEnabled={motionEnabled}
          isEmbedded={true}
        />
      </div>
    );
  }

  return (
    <FolioChapter id="toolkit" chapterNumber="04" chapterTitle="Toolkit">
      <ToolkitContent motionEnabled={motionEnabled} isEmbedded={false} />
    </FolioChapter>
  );
}
