import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Github, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useActiveScene } from '@/hooks/useActiveScene';
import type { ProjectEntry } from '@/types/portfolio';

interface ProjectDossierDialogProps {
  project: ProjectEntry | null;
  onClose: () => void;
}

export function ProjectDossierDialog({ project, onClose }: ProjectDossierDialogProps) {
  const { motionEnabled } = useActiveScene();
  const [slideIdx, setSlideIdx] = useState(0);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setSlideIdx(0);
  }, [project?.id]);

  const isOpen = Boolean(project);

  useEffect(() => {
    if (!isOpen) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    requestAnimationFrame(() => closeBtnRef.current?.focus());

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [isOpen]);

  const screenshots = project?.screenshots ?? [];
  const activeShot = screenshots[slideIdx];

  return (
    <AnimatePresence>
      {project && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="dossier-title"
          initial={motionEnabled ? { opacity: 0 } : false}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: motionEnabled ? 0.22 : 0 }}
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-bg/85 backdrop-blur-md"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Unfolding Architectural Panel */}
          <motion.div
            initial={
              motionEnabled
                ? { clipPath: 'inset(6% 4% 6% 4% round 10px)', opacity: 0.7, y: 16 }
                : false
            }
            animate={{ clipPath: 'inset(0% 0% 0% 0% round 10px)', opacity: 1, y: 0 }}
            exit={
              motionEnabled
                ? { clipPath: 'inset(6% 4% 6% 4% round 10px)', opacity: 0, y: 12 }
                : { opacity: 0 }
            }
            transition={{ duration: motionEnabled ? 0.34 : 0, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-t-xl sm:rounded-lg border border-border bg-card shadow-2xl"
          >
            <div className="sticky top-0 z-20 flex items-start justify-between gap-4 border-b border-border bg-card/95 px-6 py-4 backdrop-blur-sm">
              <div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-fg-muted">
                  <span className="font-semibold text-accent">SYSTEM {project.indexLabel}</span>
                  <span>·</span>
                  <span>{project.period}</span>
                </div>
                <h3 id="dossier-title" className="mt-1 text-xl font-bold text-fg sm:text-2xl">
                  {project.title}
                </h3>
                <p className="text-sm text-fg-muted">{project.subtitle}</p>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close project details"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-fg transition-colors hover:border-accent hover:text-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-6 p-6">
              {/* Screenshot & Plot Viewer */}
              {screenshots.length > 0 && activeShot && (
                <div className="rounded-md border border-border bg-surface/60 p-3">
                  <div className="aspect-video overflow-hidden rounded-sm border border-border bg-bg">
                    <img
                      src={activeShot.src}
                      alt={activeShot.alt}
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-fg-muted">{activeShot.caption}</p>
                    {screenshots.length > 1 && (
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setSlideIdx((i) => (i - 1 + screenshots.length) % screenshots.length)
                          }
                          aria-label="Previous image"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-card text-fg hover:border-accent"
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <span className="font-mono text-xs text-fg-muted tabular">
                          {slideIdx + 1} / {screenshots.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSlideIdx((i) => (i + 1) % screenshots.length)}
                          aria-label="Next image"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-sm border border-border bg-card text-fg hover:border-accent"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Problem & Objective */}
              <div className="grid grid-cols-1 gap-6 border-y border-border py-5 sm:grid-cols-2">
                <div>
                  <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
                    Problem
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">{project.problem}</p>
                </div>
                <div>
                  <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-accent">
                    Objective
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-fg-muted">
                    {project.objective}
                  </p>
                </div>
              </div>

              {/* Key Results & Context */}
              {project.verifiedMetrics && project.verifiedMetrics.length > 0 && (
                <div>
                  <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
                    Key Measurements &amp; What They Mean
                  </h4>
                  <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {project.verifiedMetrics.map((m) => (
                      <div
                        key={m.label}
                        className="rounded-sm border border-border bg-surface/50 p-3.5"
                      >
                        <div className="font-mono text-[11px] text-fg-muted">{m.label}</div>
                        <div className="mt-1 font-display text-base font-bold text-fg tabular">
                          {m.value}
                        </div>
                        {m.context && (
                          <div className="mt-1 text-xs leading-snug text-fg-muted">{m.context}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* How It Works */}
              <div>
                <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
                  How It Works
                </h4>
                <ul className="mt-2.5 space-y-2 text-sm text-fg-muted">
                  {project.implementation.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Role, Challenges & Scope */}
              <div className="space-y-4 text-sm">
                <div>
                  <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
                    My Role
                  </h4>
                  <p className="mt-1 text-fg-muted">{project.contribution}</p>
                </div>

                {project.challenges && project.challenges.length > 0 && (
                  <div>
                    <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
                      Key Challenges Solved
                    </h4>
                    <ul className="mt-1.5 space-y-1.5 text-fg-muted">
                      {project.challenges.map((c, idx) => (
                        <li key={idx}>• {c}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {project.limitations && project.limitations.length > 0 && (
                  <div>
                    <h4 className="font-mono text-xs font-semibold uppercase tracking-wider text-fg">
                      Design Scope &amp; Trade-offs
                    </h4>
                    <ul className="mt-1.5 space-y-1.5 text-fg-muted">
                      {project.limitations.map((l, idx) => (
                        <li key={idx}>• {l}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {/* Stack & External Links */}
              <div className="border-t border-border pt-4">
                <div className="flex flex-wrap gap-1.5">
                  {project.stack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-sm border border-border bg-surface px-2.5 py-1 font-mono text-[11px] text-fg"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                {project.links && (project.links.github || project.links.doiUrl) && (
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    {project.links.github && (
                      <a
                        href={project.links.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full bg-fg px-5 py-2 text-xs font-medium text-bg transition-opacity hover:opacity-90"
                      >
                        <Github className="h-3.5 w-3.5" />
                        <span>View on GitHub</span>
                      </a>
                    )}
                    {project.links.doiUrl && (
                      <a
                        href={project.links.doiUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-5 py-2 text-xs font-medium text-fg hover:border-accent"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>Read Paper (IEEE DOI)</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
