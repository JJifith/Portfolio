import { useEffect, useState } from 'react';
import { ArrowUpRight, FileText, X } from 'lucide-react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { profile } from '@/data/profile';
import { useActiveScene } from '@/hooks/useActiveScene';
import type { ChapterId } from '@/types/portfolio';
import { cn } from '@/lib/utils';

const NAV_LINKS: Array<{ id: ChapterId; href: string; label: string; num: string; subtitle: string }> = [
  { id: 'identity', href: '#identity', label: 'Home', num: '00', subtitle: 'Overview & Perspective' },
  { id: 'about', href: '#about', label: 'About', num: '01', subtitle: 'Core Engineering Domains' },
  { id: 'work', href: '#work', label: 'Projects', num: '02', subtitle: '3D Showcase & Interactive Labs' },
  { id: 'experience', href: '#experience', label: 'Experience', num: '03', subtitle: 'Research Internship' },
  { id: 'research', href: '#research', label: 'Research', num: '04', subtitle: 'Publications & Studies' },
  { id: 'toolkit', href: '#toolkit', label: 'Toolkit', num: '05', subtitle: 'Languages, AI/ML & Systems' },
  { id: 'education', href: '#education', label: 'Education', num: '06', subtitle: 'Academic Studies & Certifications' },
  { id: 'contact', href: '#contact', label: 'Contact', num: '07', subtitle: 'Email & Social Channels' },
];

export function Navbar() {
  const { activeChapter, motionEnabled, toggleMotion, preloaderDone } = useActiveScene();
  const [menuOpen, setMenuOpen] = useState(false);

  const { scrollYProgress } = useScroll();
  const progressX = useSpring(scrollYProgress, { stiffness: 180, damping: 28, restDelta: 0.001 });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  const showNavBrand = preloaderDone && activeChapter !== 'identity' && activeChapter !== 'about';

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <header className="fixed inset-x-0 top-0 z-40 border-b border-border/50 bg-bg/75 backdrop-blur-md">
        <div className="monograph-container flex h-16 sm:h-20 items-center justify-between gap-4">
          {/* Top-Left Brand Mark + Mobile Robot Perch */}
          <div className="flex items-center gap-2">
            <a
              id="nav-logo-anchor"
              href="#identity"
              aria-label="Jifith Joseph — Home"
              data-cursor="HOME"
              className={cn(
                'inline-flex h-10 w-10 items-center justify-center rounded-sm transition-all duration-1000 ease-out',
                showNavBrand ? 'opacity-100 scale-100 blur-0' : 'opacity-0 scale-90 blur-[2px] pointer-events-none'
              )}
            >
              <BrandLogo size={34} />
            </a>

            <div
              id="robot-home-anchor-mobile"
              aria-hidden="true"
              className="inline-flex md:hidden h-9 w-9 shrink-0 items-center justify-center"
            />
          </div>

          {/* Center Desktop Navigation with Left-of-Home Robot Perch + Animated Underline */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-3 lg:gap-6">
            <div
              id="robot-home-anchor"
              aria-hidden="true"
              className="hidden md:inline-flex h-10 w-10 shrink-0 items-center justify-center mr-1 lg:mr-3"
            />
            {NAV_LINKS.filter((l) => l.id !== 'research').map((item) => {
              const active = activeChapter === item.id;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'relative py-1.5 text-[13px] lg:text-sm font-medium transition-colors whitespace-nowrap',
                    active ? 'text-fg' : 'text-fg-muted hover:text-fg'
                  )}
                >
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="nav-underline"
                      transition={
                        motionEnabled
                          ? { type: 'spring', stiffness: 380, damping: 30 }
                          : { duration: 0 }
                      }
                      className="absolute inset-x-0 -bottom-0.5 h-[2px] bg-accent"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Top-Right Motion Toggle + Contact Shortcut + Hamburger Overlay Button */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={toggleMotion}
              aria-pressed={motionEnabled}
              title="Toggle WebGL particles, depth parallax, and smooth scroll"
              className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-card/80 px-3 font-mono text-[11px] font-medium uppercase tracking-wider text-fg transition-colors hover:border-accent hover:text-accent"
            >
              <span
                className={cn(
                  'h-1.5 w-1.5 rounded-full transition-colors',
                  motionEnabled ? 'bg-accent' : 'bg-fg-muted/50'
                )}
              />
              <span>Motion</span>
              <span className="text-fg-muted">{motionEnabled ? 'ON' : 'OFF'}</span>
            </button>

            <a
              href="#contact"
              className="hidden lg:inline-flex items-center gap-1 font-mono text-xs font-medium text-fg hover:text-accent"
            >
              <span>Contact</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-controls="site-fullscreen-menu"
              aria-label="Open navigation menu"
              data-cursor="MENU"
              className="inline-flex h-9 w-9 flex-col items-center justify-center gap-1.5 rounded-full border border-border bg-card/80 text-fg transition-colors hover:border-accent hover:text-accent"
            >
              <span className="h-[1.5px] w-4 bg-current" />
              <span className="h-[1.5px] w-4 bg-current" />
            </button>
          </div>
        </div>

        {/* Hairline Scroll Progress */}
        <motion.div
          aria-hidden="true"
          style={{ scaleX: progressX, transformOrigin: '0% 50%' }}
          className="h-[2px] w-full bg-accent/65"
        />
      </header>

      {/* Fullscreen Overlay Menu (Ref 3) */}
      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="site-fullscreen-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Full navigation menu"
            initial={motionEnabled ? { clipPath: 'inset(0 0 100% 0)' } : { opacity: 0 }}
            animate={motionEnabled ? { clipPath: 'inset(0 0 0% 0)' } : { opacity: 1 }}
            exit={motionEnabled ? { clipPath: 'inset(0 0 100% 0)' } : { opacity: 0 }}
            transition={{ duration: motionEnabled ? 0.3 : 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-bg px-6 py-8 sm:px-12 sm:py-10"
          >
            <div className="mx-auto flex w-full max-w-[1200px] items-center justify-between">
              <div className="flex items-center gap-3">
                <BrandLogo size={30} />
                <span className="font-mono text-xs uppercase tracking-[0.2em] text-fg-muted">
                  Navigation
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 font-mono text-xs uppercase tracking-wider text-fg hover:border-accent hover:text-accent"
              >
                <span>Close</span>
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mx-auto my-8 w-full max-w-[1200px]">
              <ol className="divide-y divide-border border-y border-border">
                {NAV_LINKS.map((item) => {
                  const isCurrent = item.id === activeChapter;
                  return (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        onClick={() => setMenuOpen(false)}
                        className="group flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:py-5 transition-colors"
                      >
                        <div className="flex items-baseline gap-4 sm:gap-8">
                          <span className="font-mono text-xs text-accent tabular">{item.num}</span>
                          <span
                            className={cn(
                              'font-display text-3xl font-bold tracking-tight sm:text-5xl transition-transform duration-200 group-hover:translate-x-2',
                              isCurrent ? 'text-accent' : 'text-fg'
                            )}
                          >
                            {item.label}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-fg-muted pl-8 sm:pl-0">
                          {item.subtitle}
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </div>

            <div className="mx-auto flex w-full max-w-[1200px] flex-wrap items-center justify-between gap-4 font-mono text-xs text-fg-muted">
              <div className="flex flex-wrap items-center gap-5">
                <a
                  href={profile.resumeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex items-center gap-1.5 font-semibold text-fg hover:text-accent"
                >
                  <FileText className="h-4 w-4" />
                  <span>Resume (PDF)</span>
                </a>
                <a
                  href={profile.social.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-fg"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
                <a
                  href={profile.social.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 hover:text-fg"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </div>
              <a href={`mailto:${profile.email}`} className="text-fg hover:text-accent">
                {profile.email}
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
