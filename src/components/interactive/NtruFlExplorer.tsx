import { useState } from 'react';
import { BarChart3, ChevronDown, ChevronUp, ShieldAlert } from 'lucide-react';
import { ntruCryptosystemSpec, ntruExperiments } from '@/data/ntruResearch';
import { useActiveScene } from '@/hooks/useActiveScene';
import { cn } from '@/lib/utils';

type DatasetKey = 'wdbc' | 'pneumoniamnist';
type ClientCount = 3 | 5 | 10 | 20;

const CLIENT_COUNTS: ClientCount[] = [3, 5, 10, 20];

export function NtruFlExplorer() {
  const { ntruClientCount, setNtruClientCount } = useActiveScene();
  const [datasetKey, setDatasetKey] = useState<DatasetKey>('pneumoniamnist');
  const [showInsight, setShowInsight] = useState(false);

  const exp = ntruExperiments[datasetKey];
  const row = exp.rows.find((r) => r.clients === ntruClientCount) ?? exp.rows[0];

  const speedup = Math.round(row.sympyTotalMs / row.fastTotalMs);
  const payloadRatio = (row.ntruPayloadKb / row.plainPayloadKb).toFixed(2);

  return (
    <div className="rounded-md border border-border bg-bg/75 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-accent" />
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
            Encrypted Training Benchmark Explorer
          </span>
        </div>
        <span className="font-mono text-[11px] text-fg-muted tabular">
          Lattice Ring N={ntruCryptosystemSpec.n}
        </span>
      </div>

      {/* Dataset + Client Selectors */}
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Select medical dataset" className="flex flex-wrap gap-2">
          {(['wdbc', 'pneumoniamnist'] as DatasetKey[]).map((key) => {
            const item = ntruExperiments[key];
            const active = key === datasetKey;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setDatasetKey(key)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                  active
                    ? 'border-accent bg-accent text-accent-fg'
                    : 'border-border bg-card text-fg-muted hover:text-fg'
                )}
              >
                {item.shortLabel}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="mr-1 font-mono text-[11px] text-fg-muted">Clients:</span>
          {CLIENT_COUNTS.map((count) => {
            const active = count === ntruClientCount;
            return (
              <button
                key={count}
                type="button"
                aria-pressed={active}
                onClick={() => setNtruClientCount(count)}
                className={cn(
                  'h-8 min-w-[36px] rounded-full border px-2.5 font-mono text-xs tabular transition-colors',
                  active
                    ? 'border-accent bg-card font-semibold text-accent'
                    : 'border-border bg-surface/70 text-fg-muted hover:text-fg'
                )}
              >
                {count}
              </button>
            );
          })}
        </div>
      </div>

      {/* Plain-Language Task Context */}
      <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 rounded-sm border border-border bg-surface/60 px-3 py-2 font-mono text-[11px] text-fg-muted tabular">
        <span>
          <strong className="text-fg">{exp.modelName}</strong> ({exp.paramsCount.toLocaleString()}{' '}
          model weights)
        </span>
        <span>{exp.dataModality}</span>
      </div>

      {/* Accuracy & Compute Comparison */}
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-sm border border-border bg-card p-3.5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">
            Prediction Accuracy ({ntruClientCount} Hospitals / Clients)
          </div>

          <div className="mt-3 space-y-2.5">
            <div>
              <div className="flex justify-between gap-2 text-xs tabular">
                <span className="text-fg-muted">Unencrypted Baseline</span>
                <span className="font-mono font-medium text-fg">
                  {(row.plainAcc * 100).toFixed(2)}% accurate
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full bg-fg-muted/55 transition-all duration-300"
                  style={{ width: `${row.plainAcc * 100}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between gap-2 text-xs tabular">
                <span className="font-medium text-fg">With NTRU Encryption</span>
                <span className="font-mono font-semibold text-accent">
                  {(row.ntruAcc * 100).toFixed(2)}% accurate
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface">
                <div
                  className="h-full bg-accent transition-all duration-300"
                  style={{ width: `${row.ntruAcc * 100}%` }}
                />
              </div>
            </div>
          </div>
          <p className="mt-2.5 text-[11px] leading-snug text-fg-muted">
            Encrypting patient model updates keeps diagnostic accuracy virtually identical to
            unencrypted training.
          </p>
        </div>

        <div className="rounded-sm border border-border bg-card p-3.5">
          <div className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">
            Speed &amp; Network Size (30 Training Rounds)
          </div>
          <dl className="mt-2.5 space-y-2 text-xs tabular">
            <div className="flex justify-between gap-2">
              <dt className="text-fg-muted">Vectorized Encryption Time:</dt>
              <dd className="font-mono font-semibold text-accent">
                {(row.fastTotalMs / 1000).toFixed(2)} sec
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-fg-muted">Earlier Symbolic Time:</dt>
              <dd className="font-mono text-fg">
                {Math.round(row.sympyTotalMs / 1000).toLocaleString()} sec (~
                {speedup.toLocaleString()}x slower)
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-fg-muted">Update Size per Client:</dt>
              <dd className="font-mono text-fg">
                {row.plainPayloadKb} KB → {row.ntruPayloadKb} KB ({payloadRatio}x)
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Expandable Engineering Fix Note */}
      <div className="mt-3 border-t border-border pt-3">
        <button
          type="button"
          onClick={() => setShowInsight((v) => !v)}
          aria-expanded={showInsight}
          className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-accent hover:underline"
        >
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>How we resolved a key encryption sign-flip error</span>
          {showInsight ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>

        {showInsight && (
          <div className="mt-2 rounded-sm border border-border bg-card p-3 text-xs leading-relaxed text-fg-muted">
            {ntruCryptosystemSpec.mod3FixSummary}
          </div>
        )}
      </div>
    </div>
  );
}
