import { useActiveScene } from '@/hooks/useActiveScene';
import type { ChapterId } from '@/types/portfolio';
import { cn } from '@/lib/utils';

const chapters: Array<{ id: ChapterId; num: string; label: string }> = [
  { id: 'identity', num: '00', label: 'Identity' },
  { id: 'about', num: '00', label: 'About' },
  { id: 'work', num: '01', label: 'Projects' },
  { id: 'experience', num: '02', label: 'Experience' },
  { id: 'research', num: '03', label: 'Research' },
  { id: 'toolkit', num: '04', label: 'Toolkit' },
  { id: 'education', num: '05', label: 'Education' },
  { id: 'contact', num: '06', label: 'Contact' },
];

export function ChapterRail() {
  const { activeChapter, activeProject, mitmAlertMode } = useActiveScene();

  return (
    <aside
      aria-label="Monograph chapters"
      className="hidden xl:flex fixed right-6 top-1/2 -translate-y-1/2 z-30 flex-col items-end gap-2 pointer-events-auto"
    >
      <div className="rounded-md border border-border bg-bg/90 backdrop-blur-md p-2.5 shadow-sm">
        <div className="mb-2 border-b border-border pb-1.5 text-right font-mono text-[10px] uppercase tracking-wider text-fg-muted">
          Folio Index
        </div>
        <ul className="space-y-1">
          {chapters.map((ch) => {
            const isActive = activeChapter === ch.id;
            return (
              <li key={ch.id}>
                <a
                  href={`#${ch.id}`}
                  className={cn(
                    'flex items-center justify-end gap-2 rounded-sm px-2 py-1 text-xs transition-colors',
                    isActive
                      ? 'bg-surface font-medium text-fg'
                      : 'text-fg-muted hover:text-fg'
                  )}
                  aria-current={isActive ? 'true' : undefined}
                >
                  <span>{ch.label}</span>
                  <span
                    className={cn(
                      'font-mono text-[11px] tabular',
                      isActive ? 'text-accent font-semibold' : 'text-fg-muted'
                    )}
                  >
                    {ch.num}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
        {activeChapter === 'work' && (
          <div className="mt-2 border-t border-border pt-2 text-right">
            <div className="font-mono text-[10px] text-fg-muted">ACTIVE STAGE</div>
            <div
              className="font-mono text-[11px] font-medium"
              style={{ color: 'hsl(var(--scene-accent))' }}
            >
              {activeProject.title}
              {activeProject.id === 'quantumchat' && mitmAlertMode ? ' · MitM' : ''}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
