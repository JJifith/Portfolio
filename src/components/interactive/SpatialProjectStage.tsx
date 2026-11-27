import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Expand, Github } from 'lucide-react';
import { featuredProjects } from '@/data/projects';
import { useActiveScene } from '@/hooks/useActiveScene';
import type { ProjectCategory, ProjectEntry } from '@/types/portfolio';
import { PqcProtocolInspector } from '@/components/interactive/PqcProtocolInspector';
import { NtruFlExplorer } from '@/components/interactive/NtruFlExplorer';
import { TraceFusionSchematic } from '@/components/interactive/TraceFusionSchematic';
import { ProjectDossierDialog } from '@/components/interactive/ProjectDossierDialog';
import { cn } from '@/lib/utils';

type FilterValue = 'all' | ProjectCategory;

const FILTERS: Array<{ value: FilterValue; label: string }> = [
  { value: 'all', label: 'All Systems' },
  { value: 'security', label: 'Security & Crypto' },
  { value: 'research', label: 'AI & Research' },
  { value: 'fullstack', label: 'Web Applications' },
];

export function SpatialProjectStage() {
  const { activeProjectId, setActiveProjectId, activeProject, motionEnabled } = useActiveScene();
  const [filter, setFilter] = useState<FilterValue>('all');
  const [dossierProject, setDossierProject] = useState<ProjectEntry | null>(null);

  const visibleProjects = useMemo(() => {
    if (filter === 'all') return featuredProjects;
    return featuredProjects.filter((p) => p.category.includes(filter));
  }, [filter]);

  const currentProject =
    visibleProjects.find((p) => p.id === activeProjectId) ?? visibleProjects[0] ?? activeProject;

  const handleFilterChange = (nextFilter: FilterValue) => {
    setFilter(nextFilter);
    const matches =
      nextFilter === 'all'
        ? featuredProjects
        : featuredProjects.filter((p) => p.category.includes(nextFilter));
    if (matches.length > 0 && !matches.some((p) => p.id === activeProjectId)) {
      setActiveProjectId(matches[0].id);
    }
  };

  return (
    <div className="space-y-8">
      {/* Filter Bar + Active Scene Telemetry */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="group" aria-label="Filter systems by domain" className="flex flex-wrap gap-2">
          {FILTERS.map((f) => {
            const active = filter === f.value;
            return (
              <button
                key={f.value}
                type="button"
                aria-pressed={active}
                onClick={() => handleFilterChange(f.value)}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                  active
                    ? 'border-accent bg-accent text-accent-fg'
                    : 'border-border bg-card/75 text-fg-muted hover:border-fg-muted/50 hover:text-fg'
                )}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        <div
          className="font-mono text-[11px] uppercase tracking-[0.18em] transition-colors"
          style={{ color: 'hsl(var(--scene-accent))' }}
        >
          {currentProject.sceneTheme.label}
        </div>
      </div>

      {/* Full-Width Spatial Chamber (Cardless Selector Spine + Dynamic Inspection Canvas) */}
      <div
        className="relative overflow-hidden rounded-xl border border-border/90 p-5 sm:p-8 transition-colors duration-300 backdrop-blur-[2px]"
        style={{
          backgroundColor: 'hsl(var(--scene-wash) / 0.42)',
          borderColor: 'hsl(var(--scene-accent) / 0.35)',
        }}
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left Index Spine — Architectural Hairline Selectors (No Status Badges) */}
          <div
            role="tablist"
            aria-label="Select featured system"
            className="flex min-w-0 flex-col divide-y divide-border border-y border-border lg:col-span-4"
          >
            {visibleProjects.map((project) => {
              const isSelected = project.id === currentProject.id;
              return (
                <button
                  key={project.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveProjectId(project.id)}
                  data-cursor="SELECT"
                  className={cn(
                    'relative w-full px-3 py-5 text-left transition-colors',
                    isSelected ? 'bg-card/80' : 'hover:bg-card/45'
                  )}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="active-project-spine"
                      transition={
                        motionEnabled
                          ? { type: 'spring', stiffness: 360, damping: 32 }
                          : { duration: 0 }
                      }
                      className="pointer-events-none absolute inset-y-0 left-0 w-[3px]"
                      style={{ backgroundColor: 'hsl(var(--scene-accent))' }}
                    />
                  )}
                  <div className="relative z-10 pl-2">
                    <div className="flex items-center justify-between font-mono text-[11px] text-fg-muted">
                      <span
                        className="font-semibold"
                        style={isSelected ? { color: 'hsl(var(--scene-accent))' } : undefined}
                      >
                        {project.indexLabel}
                      </span>
                      <span>{project.period}</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-lg font-bold text-fg">
                      {project.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-fg-muted">
                      {project.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Inspection Canvas */}
          <div className="min-w-0 lg:col-span-8">
            <AnimatePresence mode="wait">
              <motion.article
                key={currentProject.id}
                role="tabpanel"
                initial={
                  motionEnabled ? { opacity: 0, clipPath: 'inset(3% 0% 0% 0%)' } : false
                }
                animate={{ opacity: 1, clipPath: 'inset(0% 0% 0% 0%)' }}
                exit={motionEnabled ? { opacity: 0 } : undefined}
                transition={{ duration: motionEnabled ? 0.25 : 0, ease: [0.22, 1, 0.36, 1] }}
                className="min-w-0 max-w-full rounded-lg border border-border bg-card/90 p-5 sm:p-7 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                  <div>
                    <span
                      className="font-mono text-[11px] font-semibold uppercase tracking-wider"
                      style={{ color: 'hsl(var(--scene-accent))' }}
                    >
                      SYSTEM {currentProject.indexLabel} · {currentProject.period}
                    </span>
                    <h3 className="mt-1 text-2xl font-bold text-fg sm:text-3xl">
                      {currentProject.title}
                    </h3>
                    <p className="mt-0.5 text-sm text-fg-muted">{currentProject.subtitle}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {currentProject.links?.github && (
                      <a
                        href={currentProject.links.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-fg transition-colors hover:border-accent hover:text-accent"
                      >
                        <Github className="h-3.5 w-3.5" />
                        <span>GitHub</span>
                      </a>
                    )}
                    {currentProject.links?.doiUrl && (
                      <a
                        href={currentProject.links.doiUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-medium text-fg transition-colors hover:border-accent hover:text-accent"
                      >
                        <span>IEEE Paper</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => setDossierProject(currentProject)}
                      data-cursor="UNFOLD"
                      className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium text-accent-fg transition-opacity hover:opacity-90"
                      style={{ backgroundColor: 'hsl(var(--scene-accent))' }}
                    >
                      <Expand className="h-3.5 w-3.5" />
                      <span>Explore Details</span>
                    </button>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-fg-muted">
                  {currentProject.summary}
                </p>

                {/* Plain-Language Measurements Strip */}
                {currentProject.verifiedMetrics && currentProject.verifiedMetrics.length > 0 && (
                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {currentProject.verifiedMetrics.map((m) => (
                      <div
                        key={m.label}
                        className="rounded-sm border border-border bg-surface/50 px-3 py-2.5"
                      >
                        <div className="font-mono text-[10px] uppercase text-fg-muted">
                          {m.label}
                        </div>
                        <div className="mt-0.5 font-display text-sm font-bold text-fg tabular">
                          {m.value}
                        </div>
                        {m.context && (
                          <div className="mt-0.5 text-[11px] leading-snug text-fg-muted">
                            {m.context}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Embedded Interactive Lab */}
                {currentProject.interactiveModule && (
                  <div className="mt-5">
                    {currentProject.interactiveModule === 'pqc-inspector' && (
                      <PqcProtocolInspector />
                    )}
                    {currentProject.interactiveModule === 'ntru-explorer' && <NtruFlExplorer />}
                    {currentProject.interactiveModule === 'tracefusion-schematic' && (
                      <TraceFusionSchematic />
                    )}
                  </div>
                )}

                {/* Natural Visual Evidence Strip (for projects with real screenshots/plots) */}
                {currentProject.screenshots && currentProject.screenshots.length > 0 && (
                  <div className="mt-5">
                    <div className="mb-2 font-mono text-[10px] uppercase tracking-wider text-fg-muted">
                      Visual Snapshots (Click to Enlarge)
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {currentProject.screenshots.slice(0, 2).map((shot) => (
                        <button
                          key={shot.src}
                          type="button"
                          onClick={() => setDossierProject(currentProject)}
                          data-cursor="ZOOM"
                          className="group overflow-hidden rounded-md border border-border bg-surface/50 text-left transition-colors hover:border-accent"
                        >
                          <div className="aspect-video overflow-hidden bg-bg">
                            <img
                              src={shot.src}
                              alt={shot.alt}
                              loading="lazy"
                              className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                            />
                          </div>
                          <div className="border-t border-border px-3 py-2 text-xs text-fg-muted">
                            {shot.caption}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Stack & Full Unfold Footer */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <div className="flex flex-wrap gap-1.5">
                    {currentProject.stack.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-sm border border-border bg-surface px-2 py-0.5 font-mono text-[11px] text-fg-muted"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setDossierProject(currentProject)}
                    className="font-mono text-xs font-medium text-accent hover:underline"
                  >
                    Open complete overview →
                  </button>
                </div>
              </motion.article>
            </AnimatePresence>
          </div>
        </div>
      </div>

      <ProjectDossierDialog
        project={dossierProject}
        onClose={() => setDossierProject(null)}
      />
    </div>
  );
}
