import { useState } from 'react';
import { FolioChapter } from '@/components/layout/FolioChapter';
import { ProjectCarousel } from '@/components/projects/ProjectCarousel';
import { ProjectDetail } from '@/components/projects/ProjectDetail';
import type { ProjectEntry } from '@/types/portfolio';

export function SelectedWork({ embedded = false }: { embedded?: boolean }) {
  const [selectedProject, setSelectedProject] = useState<ProjectEntry | null>(null);

  if (embedded) {
    return (
      <div className="monograph-container w-full py-4 pt-20">
        <div className="mb-6 grid grid-cols-1 gap-4 border-b border-border pb-4 lg:grid-cols-12 lg:items-end">
          <div className="min-w-0 lg:col-span-7">
            <span className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-accent">
              01 / CHAPTER
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-fg sm:text-5xl">
              Projects
            </h2>
          </div>
        </div>

        <ProjectCarousel
          onSelectProject={setSelectedProject}
          selectedOpen={Boolean(selectedProject)}
        />

        <ProjectDetail project={selectedProject} onClose={() => setSelectedProject(null)} />
      </div>
    );
  }

  return (
    <FolioChapter id="work" chapterNumber="01" chapterTitle="Projects">
      <ProjectCarousel
        onSelectProject={setSelectedProject}
        selectedOpen={Boolean(selectedProject)}
      />

      <ProjectDetail project={selectedProject} onClose={() => setSelectedProject(null)} />
    </FolioChapter>
  );
}
