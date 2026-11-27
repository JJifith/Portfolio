import { useRef, useState } from 'react';
import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { ArrowDown, FileText, Github, Linkedin, Mail } from 'lucide-react';
import { profile } from '@/data/profile';
import { useActiveScene } from '@/hooks/useActiveScene';

function ManifestoWord({
  word,
  index,
  total,
  progress,
}: {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
}) {
  const start = (index / total) * 0.72;
  const end = Math.min(start + 0.18, 0.96);
  const opacity = useTransform(progress, [start, end], [0.22, 1]);

  return (
    <motion.span style={{ opacity }} className="inline-block mr-[0.26em]">
      {word}
    </motion.span>
  );
}

export function Hero() {
  const { motionEnabled } = useActiveScene();
  const manifestoRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const { scrollYProgress } = useScroll({
    target: manifestoRef,
    offset: ['start 0.85', 'center 0.35'],
  });

  const words = profile.manifesto.split(' ');

  const handlePortraitMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!motionEnabled || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -ny * 7, ry: nx * 9 });
  };

  const resetPortraitTilt = () => setTilt({ rx: 0, ry: 0 });

  return (
    <section id="identity" className="relative z-10 pt-24 pb-16 sm:pt-28 sm:pb-24">
      <div className="monograph-container">
        {/* Top Monumental Composition */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end lg:gap-12">
          <motion.div
            initial={motionEnabled ? { opacity: 0, y: 18 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: motionEnabled ? 0.55 : 0, ease: [0.22, 1, 0.36, 1] }}
            className="min-w-0 lg:col-span-8"
          >
            <div className="flex flex-wrap items-center gap-3 font-mono text-xs uppercase tracking-[0.2em] text-accent">
              <span>{profile.roleTitle}</span>
              <span aria-hidden="true" className="text-border">
                /
              </span>
              <span className="text-fg-muted">{profile.location}</span>
            </div>

            <h1 className="mt-5 font-display text-[clamp(3.2rem,9.5vw,7.6rem)] font-bold leading-[0.94] tracking-tight text-fg">
              {profile.firstName}{' '}
              <span className="font-serif-italic font-normal text-accent">
                {profile.lastName}
              </span>
            </h1>

            <p className="mt-6 max-w-[38ch] font-display text-xl font-medium leading-snug text-fg sm:text-2xl lg:text-[1.7rem]">
              {profile.headline}
            </p>

            <p className="mt-4 max-w-[58ch] text-base leading-relaxed text-fg-muted">
              {profile.intro}
            </p>

            {/* Primary Visitor Actions */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#work"
                data-cursor="EXPLORE"
                className="inline-flex items-center gap-2 rounded-full bg-fg px-6 py-3 text-sm font-medium text-bg transition-transform hover:scale-[1.02]"
              >
                <span>Explore Selected Work</span>
                <ArrowDown className="h-4 w-4 text-accent" />
              </a>

              <a
                href={`mailto:${profile.email}`}
                data-cursor="MAIL"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-card/85 px-5 py-3 text-sm font-medium text-fg backdrop-blur-sm transition-colors hover:border-accent hover:text-accent"
              >
                <Mail className="h-4 w-4" />
                <span>Email Me</span>
              </a>

              <a
                href={profile.resumeUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-cursor="PDF"
                className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/75 px-5 py-3 text-sm font-medium text-fg transition-colors hover:border-accent hover:text-accent"
              >
                <FileText className="h-4 w-4" />
                <span>Resume (PDF)</span>
              </a>
            </div>
          </motion.div>

          {/* Right Portrait Plate with Subtle Spatial Tilt */}
          <motion.div
            initial={motionEnabled ? { opacity: 0, y: 22 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: motionEnabled ? 0.65 : 0,
              delay: motionEnabled ? 0.1 : 0,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="min-w-0 lg:col-span-4"
          >
            <div
              onPointerMove={handlePortraitMove}
              onPointerLeave={resetPortraitTilt}
              style={{ perspective: 1000 }}
              className="mx-auto max-w-[340px] lg:ml-auto lg:mr-0"
            >
              <motion.div
                animate={
                  motionEnabled
                    ? { rotateX: tilt.rx, rotateY: tilt.ry }
                    : { rotateX: 0, rotateY: 0 }
                }
                transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                className="overflow-hidden rounded-md border border-border bg-card p-2 shadow-lg"
              >
                <div className="aspect-[4/4.6] overflow-hidden rounded-sm bg-surface">
                  <img
                    src={profile.portrait.src}
                    alt={profile.portrait.alt}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>

        {/* Scroll-Illuminated Narrative & Cardless Focus Specification Rows */}
        <div
          ref={manifestoRef}
          className="mt-20 grid grid-cols-1 gap-10 border-t border-border pt-14 lg:grid-cols-12 lg:items-start"
        >
          <div className="min-w-0 lg:col-span-7">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-fg-muted">
              Engineering Perspective
            </span>
            <p className="mt-4 font-display text-2xl font-medium leading-snug text-fg sm:text-3xl lg:text-[2.1rem]">
              {motionEnabled
                ? words.map((word, idx) => (
                    <ManifestoWord
                      key={`${word}-${idx}`}
                      word={word}
                      index={idx}
                      total={words.length}
                      progress={scrollYProgress}
                    />
                  ))
                : profile.manifesto}
            </p>
          </div>

          <div className="min-w-0 lg:col-span-5">
            <dl className="divide-y divide-border border-y border-border">
              {profile.focusAreas.map((item) => (
                <div
                  key={item.label}
                  className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
                >
                  <dt className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-fg-muted">
                    {item.label}
                  </dt>
                  <dd className="text-sm font-medium text-fg sm:text-right">{item.value}</dd>
                </div>
              ))}
              <div className="flex flex-wrap items-center justify-between gap-3 py-4 text-xs">
                <span className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">
                  Profiles
                </span>
                <div className="flex flex-wrap items-center gap-4">
                  <a
                    href={profile.social.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-fg hover:text-accent"
                  >
                    <Github className="h-3.5 w-3.5" />
                    <span>GitHub</span>
                  </a>
                  <a
                    href={profile.social.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 font-medium text-fg hover:text-accent"
                  >
                    <Linkedin className="h-3.5 w-3.5" />
                    <span>LinkedIn</span>
                  </a>
                  <a
                    href={`mailto:${profile.email}`}
                    className="font-mono text-fg hover:text-accent"
                  >
                    {profile.email}
                  </a>
                </div>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
