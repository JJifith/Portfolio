import { Award, Cpu, GraduationCap, Wrench } from 'lucide-react';
import { FolioChapter } from '@/components/layout/FolioChapter';
import { certifications, educationItems, skillGroups } from '@/data/background';
import { cn } from '@/lib/utils';

export function Background() {
  return (
    <FolioChapter id="toolkit" chapterNumber="04" chapterTitle="Toolkit & Education">
      <div className="space-y-16">
        {/* Technical Toolkit */}
        <div>
          <div className="mb-5 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-fg-muted">
            <Wrench className="h-3.5 w-3.5 text-accent" />
            <span>Toolkit</span>
          </div>

          <div className="grid grid-cols-1 divide-y divide-border border-y border-border md:grid-cols-2 md:divide-y-0 md:gap-x-10">
            {skillGroups.map((group) => (
              <div
                key={group.domain}
                className={cn(
                  'py-5 md:border-b md:border-border',
                  group.isModelGroup && 'bg-surface/40 px-4 rounded-md md:border'
                )}
              >
                <div className="flex items-center gap-2">
                  {group.isModelGroup && <Cpu className="h-3.5 w-3.5 text-accent shrink-0" />}
                  <h3 className="font-display text-base font-bold text-fg">{group.domain}</h3>
                </div>
                <p className="mt-1 text-xs text-fg-muted">{group.summary}</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {group.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded-sm border border-border bg-card/80 px-2.5 py-1 font-mono text-xs text-fg"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Education & Certifications */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <div className="mb-5 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-fg-muted">
              <GraduationCap className="h-4 w-4 text-accent" />
              <span>Education</span>
            </div>

            <div className="divide-y divide-border border-y border-border">
              {educationItems.map((edu) => (
                <article key={edu.id} className="py-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-fg">{edu.degree}</h3>
                    {edu.period && (
                      <span className="font-mono text-xs text-fg-muted">{edu.period}</span>
                    )}
                  </div>

                  <p className="mt-1 text-sm font-medium text-fg">{edu.institution}</p>
                  {edu.university && <p className="text-xs text-fg-muted">{edu.university}</p>}

                  <div className="mt-2.5 inline-flex rounded-full border border-accent/35 bg-surface px-3 py-0.5 font-mono text-xs font-semibold text-accent tabular">
                    {edu.score}
                  </div>

                  {edu.highlights && (
                    <ul className="mt-3 space-y-1 text-xs leading-relaxed text-fg-muted">
                      {edu.highlights.map((h, idx) => (
                        <li key={idx}>• {h}</li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <div className="mb-5 flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-fg-muted">
              <Award className="h-4 w-4 text-accent" />
              <span>Certifications</span>
            </div>

            <ul className="divide-y divide-border border-y border-border">
              {certifications.map((cert) => (
                <li
                  key={cert.title}
                  className="flex flex-col gap-0.5 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"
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
          </div>
        </div>
      </div>
    </FolioChapter>
  );
}
