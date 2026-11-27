import { useState } from 'react';
import { cn } from '@/lib/utils';

const STAGES = [
  {
    step: '01',
    title: 'Camera & Video Input',
    summary: 'Reads frames from live cameras, video recordings, or submitted photographs.',
  },
  {
    step: '02',
    title: 'MTCNN Face Localization',
    summary:
      'Locates and aligns human faces across varying lighting and poses with a 93%+ detection rate.',
  },
  {
    step: '03',
    title: 'InceptionResNetV1 Embeddings',
    summary:
      'Converts each detected face into a compact numerical signature capturing distinct facial geometry.',
  },
  {
    step: '04',
    title: 'Similarity Match & Alert',
    summary:
      'Compares signatures against missing-person records (87.1% overall accuracy) and triggers an alert when a match is found.',
  },
];

export function TraceFusionSchematic() {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const current = STAGES[selectedIdx];

  return (
    <div className="rounded-md border border-border bg-bg/75 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
          Interactive Pipeline Breakdown (IEEE ICSCC 2025)
        </span>
        <span className="font-mono text-[11px] text-fg-muted">
          Click a stage to see how it works
        </span>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {STAGES.map((node, idx) => {
          const active = idx === selectedIdx;
          return (
            <button
              key={node.step}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              aria-pressed={active}
              className={cn(
                'relative rounded-sm border p-3 text-left transition-colors',
                active
                  ? 'border-accent bg-card shadow-sm'
                  : 'border-border bg-card/60 hover:border-fg-muted/50'
              )}
            >
              <div className="flex items-center justify-between font-mono text-[10px] text-accent">
                <span>STAGE {node.step}</span>
                {idx < STAGES.length - 1 && (
                  <span aria-hidden="true" className="hidden lg:inline text-fg-muted">
                    →
                  </span>
                )}
              </div>
              <p className="mt-1 font-display text-xs font-semibold text-fg">{node.title}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-3 rounded-sm border border-border bg-card p-3.5">
        <div className="font-mono text-[11px] uppercase tracking-wider text-accent">
          Stage {current.step} · {current.title}
        </div>
        <p className="mt-1 text-sm leading-relaxed text-fg-muted">{current.summary}</p>
      </div>
    </div>
  );
}
