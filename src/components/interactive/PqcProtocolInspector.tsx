import { useState, type KeyboardEvent } from 'react';
import { AlertTriangle, CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import { useActiveScene } from '@/hooks/useActiveScene';
import { cn } from '@/lib/utils';

interface ProtocolStep {
  id: string;
  num: string;
  label: string;
  spec: string;
  detail: string;
  plainSummary: string;
}

const STEPS: ProtocolStep[] = [
  {
    id: 'mlkem',
    num: '01',
    label: 'ML-KEM-768',
    spec: '1,184 B key · 1,088 B exchange',
    detail:
      'Establishes a shared 32-byte post-quantum session secret against the recipient’s lattice public key.',
    plainSummary: 'Step 1 locks the session against future quantum computer attacks.',
  },
  {
    id: 'ecdh',
    num: '02',
    label: 'ECDH P-256',
    spec: 'Ephemeral session keypair',
    detail:
      'Adds a fresh classical elliptic-curve agreement so proven classical security stands alongside post-quantum protection.',
    plainSummary: 'Step 2 pairs classical encryption with the post-quantum lock.',
  },
  {
    id: 'hkdf',
    num: '03',
    label: 'HKDF-SHA256',
    spec: 'Combined 256-bit key',
    detail:
      'Blends both secrets into a unified encryption key—an attacker cannot read messages unless both independent layers break.',
    plainSummary: 'Step 3 merges both secrets so breaking just one layer accomplishes nothing.',
  },
  {
    id: 'aesgcm',
    num: '04',
    label: 'AES-256-GCM',
    spec: 'Authenticated encryption',
    detail:
      'Encrypts text messages and attached files (up to 10 MB) while attaching an integrity tag that flags any tampering.',
    plainSummary: 'Step 4 seals every message and immediately exposes altered packets.',
  },
];

export function PqcProtocolInspector() {
  const { mitmAlertMode, setMitmAlertMode } = useActiveScene();
  const [activeStep, setActiveStep] = useState(0);

  const step = STEPS[activeStep];

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveStep((idx + 1) % STEPS.length);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveStep((idx - 1 + STEPS.length) % STEPS.length);
    }
  };

  return (
    <div
      className={cn(
        'rounded-md border p-4 sm:p-5 transition-colors',
        mitmAlertMode ? 'border-alert/60 bg-alert/5' : 'border-border bg-bg/75'
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2">
          <KeyRound className={cn('h-4 w-4', mitmAlertMode ? 'text-alert' : 'text-accent')} />
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
            Live Encryption &amp; Interception Walkthrough
          </span>
        </div>

        <div
          role="group"
          aria-label="Viewer perspective"
          className="inline-flex rounded-full border border-border bg-card p-0.5"
        >
          <button
            type="button"
            onClick={() => setMitmAlertMode(false)}
            aria-pressed={!mitmAlertMode}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium transition-colors',
              !mitmAlertMode ? 'bg-accent text-accent-fg' : 'text-fg-muted hover:text-fg'
            )}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Authorized Recipient</span>
          </button>
          <button
            type="button"
            onClick={() => setMitmAlertMode(true)}
            aria-pressed={mitmAlertMode}
            data-cursor="ALERT"
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-medium transition-colors',
              mitmAlertMode ? 'bg-alert text-white' : 'text-fg-muted hover:text-fg'
            )}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Intercepted View</span>
          </button>
        </div>
      </div>

      {/* Stepper Tabs */}
      <div
        role="tablist"
        aria-label="Encryption pipeline stages"
        className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {STEPS.map((s, idx) => {
          const selected = idx === activeStep;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveStep(idx)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={cn(
                'flex flex-col items-start rounded-sm border px-3 py-2.5 text-left transition-colors',
                selected
                  ? mitmAlertMode
                    ? 'border-alert bg-card text-fg'
                    : 'border-accent bg-card text-fg'
                  : 'border-border bg-surface/60 text-fg-muted hover:border-fg-muted/40 hover:text-fg'
              )}
            >
              <span className="font-mono text-[10px] text-fg-muted">STAGE {s.num}</span>
              <span className="mt-0.5 font-display text-xs font-semibold text-fg">
                {s.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Stage Explanation */}
      <div role="tabpanel" className="mt-3 rounded-sm border border-border bg-card p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-semibold text-fg">{step.label}</span>
          <span className="font-mono text-[11px] text-fg-muted tabular">{step.spec}</span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-fg">{step.plainSummary}</p>
        <p className="mt-1 text-xs leading-relaxed text-fg-muted">{step.detail}</p>
      </div>

      {/* Recipient vs Interceptor Result */}
      <div
        className={cn(
          'mt-3 rounded-sm border p-3.5 text-xs',
          mitmAlertMode ? 'border-alert/50 bg-card text-fg' : 'border-accent/40 bg-card text-fg'
        )}
      >
        {mitmAlertMode ? (
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-alert" />
            <div>
              <p className="font-mono font-semibold text-alert">
                Unauthorized Interception — Message Unreadable &amp; Blocked
              </p>
              <p className="mt-1 text-fg-muted">
                An eavesdropper on the network sees only randomized ciphertext and lacks both the
                post-quantum and classical private keys. Any attempt to decode or modify the packet
                immediately fails integrity verification.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <div>
              <p className="font-mono font-semibold text-accent">
                Authorized Recipient — Verified &amp; Decrypted
              </p>
              <p className="mt-1 text-fg-muted">
                The intended recipient unlocks their private key with their password, derives the
                shared hybrid session key, verifies the integrity tag, and reads the message cleanly.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
