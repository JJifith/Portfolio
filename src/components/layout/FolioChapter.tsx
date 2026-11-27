import { useEffect, useRef, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useActiveScene } from '@/hooks/useActiveScene';
import type { ChapterId } from '@/types/portfolio';

gsap.registerPlugin(ScrollTrigger);

interface FolioChapterProps {
  id: ChapterId;
  chapterNumber: string;
  chapterTitle: string;
  chapterSubtitle?: string;
  children: ReactNode;
  className?: string;
}

export function FolioChapter({
  id,
  chapterNumber,
  chapterTitle,
  chapterSubtitle,
  children,
  className = '',
}: FolioChapterProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const { motionEnabled } = useActiveScene();

  useEffect(() => {
    const section = sectionRef.current;
    const inner = innerRef.current;
    if (!section || !inner) return;

    if (!motionEnabled) {
      gsap.set(inner, { opacity: 1, y: 0, clearProps: 'transform,opacity' });
      return;
    }

    const ctx = gsap.context(() => {
      // Smooth enter reveal as chapter approaches focal viewport
      gsap.fromTo(
        inner,
        { opacity: 0.12, y: 36 },
        {
          opacity: 1,
          y: 0,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 92%',
            end: 'top 42%',
            scrub: 0.65,
          },
        }
      );

      // Smooth fade & lift-out as chapter exits past top of viewport
      gsap.fromTo(
        inner,
        { opacity: 1, y: 0 },
        {
          opacity: 0.14,
          y: -22,
          ease: 'power1.inOut',
          immediateRender: false,
          scrollTrigger: {
            trigger: section,
            start: 'bottom 45%',
            end: 'bottom top',
            scrub: 0.65,
          },
        }
      );
    }, section);

    return () => ctx.revert();
  }, [motionEnabled]);

  return (
    <section
      id={id}
      ref={sectionRef}
      className={`relative z-10 border-t border-border/80 py-20 sm:py-28 scroll-mt-20 ${className}`}
    >
      <div ref={innerRef} className="monograph-container">
        <div className="mb-12 grid grid-cols-1 gap-4 border-b border-border pb-6 lg:grid-cols-12 lg:items-end">
          <div className="min-w-0 lg:col-span-7">
            <span className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-accent">
              {chapterNumber} / CHAPTER
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-fg sm:text-5xl">
              {chapterTitle}
            </h2>
          </div>
          {chapterSubtitle && (
            <p className="min-w-0 text-sm leading-relaxed text-fg-muted lg:col-span-5">
              {chapterSubtitle}
            </p>
          )}
        </div>
        {children}
      </div>
    </section>
  );
}
