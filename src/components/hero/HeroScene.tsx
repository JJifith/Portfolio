import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useScroll,
  useTransform,
  type MotionValue,
} from 'framer-motion';
import { ArrowDown, FileText, Github, Linkedin, Mail } from 'lucide-react';
import { BrandLogo } from '@/components/layout/BrandLogo';
import { PortraitParticleReveal } from '@/components/hero/PortraitParticleReveal';
import { SelectedWork } from '@/components/sections/SelectedWork';
import { Experience } from '@/components/sections/Experience';
import { Research } from '@/components/sections/Research';
import { Toolkit } from '@/components/sections/Toolkit';
import { Education } from '@/components/sections/Education';
import { Contact } from '@/components/sections/Contact';
import { Footer } from '@/components/layout/Footer';
import { profile } from '@/data/profile';
import { useActiveScene } from '@/hooks/useActiveScene';
import { useTheme } from '@/hooks/useTheme';
import {
  aboutTextMV,
  cancelActiveDirectorAnimations,
  contactRevealMV,
  directorState,
  eduBlockMVs,
  eduRevealMV,
  expExitMV,
  expLineOpMV,
  expLineYMV,
  expRevealMV,
  heroFadeMV,
  isAutoTransitionPhase,
  notifyDirectorListeners,
  peelLipOpMV,
  portraitOverrideMV,
  projectsFadeMV,
  projectsYMV,
  researchLipOpMV,
  researchRevealMV,
  researchXMV,
  setStagePhase,
  sheetXMV,
  sheetYMV,
  snapDirectorForChapter,
  spraySweepMV,
  syncSheetPosition,
  toolkitBlockMVs,
  toolkitRevealMV,
} from '@/lib/stageDirector';

function ScrubWord({
  word,
  index,
  total,
  progress,
  isDark,
}: {
  word: string;
  index: number;
  total: number;
  progress: MotionValue<number>;
  isDark: boolean;
}) {
  const start = (index / total) * 0.62;
  const peak = Math.min(start + 0.14, 0.86);
  const end = Math.min(start + 0.30, 0.98);

  const blueCol = isDark ? '#2BD9FE' : '#0C758C';
  const finalCol = isDark ? '#F4F7FB' : '#101319';

  const opacity = useTransform(progress, [start, end], [0, 1]);
  const y = useTransform(progress, [start, end], [5, 0]);
  const color = useTransform(progress, [start, peak, end], [blueCol, blueCol, finalCol]);

  return (
    <motion.span style={{ opacity, y, color }} className="inline-block mr-[0.26em] transition-none">
      {word}
    </motion.span>
  );
}

const CIPHER_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/%*+';

function CinematicRoleCycle({
  roles,
  motionEnabled,
  active,
}: {
  roles: readonly string[];
  motionEnabled: boolean;
  active: boolean;
}) {
  const [idx, setIdx] = useState(0);
  const [typedText, setTypedText] = useState('');
  const [cipherText, setCipherText] = useState('');
  const [cipherTrackingWide, setCipherTrackingWide] = useState(true);
  const [cipherExiting, setCipherExiting] = useState(false);

  useEffect(() => {
    if (!motionEnabled) {
      setIdx(0);
      setTypedText('');
      setCipherText('');
      setCipherTrackingWide(false);
      setCipherExiting(false);
      return;
    }
    if (!active) return;

    const currentRole = roles[idx] ?? roles[0];
    const timers: number[] = [];
    let rafId = 0;

    if (idx === 0) {
      timers.push(window.setTimeout(() => setIdx(1 % roles.length), 2700));
    } else if (idx === 1) {
      setTypedText('');
      let charCount = 0;
      const typeStep = () => {
        charCount += 1;
        setTypedText(currentRole.slice(0, charCount));
        if (charCount < currentRole.length) {
          timers.push(window.setTimeout(typeStep, 42));
        } else {
          timers.push(window.setTimeout(eraseStep, 1500));
        }
      };
      const eraseStep = () => {
        charCount -= 1;
        setTypedText(currentRole.slice(0, Math.max(charCount, 0)));
        if (charCount > 0) {
          timers.push(window.setTimeout(eraseStep, 26));
        } else {
          timers.push(window.setTimeout(() => setIdx(2 % roles.length), 140));
        }
      };
      timers.push(window.setTimeout(typeStep, 80));
    } else {
      setCipherTrackingWide(true);
      setCipherExiting(false);
      const start = performance.now();
      const decodeMs = 780;
      const animateDecode = (now: number) => {
        const progress = Math.min((now - start) / decodeMs, 1);
        const locked = Math.floor(progress * currentRole.length);
        let out = '';
        for (let i = 0; i < currentRole.length; i++) {
          const ch = currentRole[i];
          if (ch === ' ' || i < locked) {
            out += ch;
          } else {
            out += CIPHER_GLYPHS[(i * 7 + Math.floor(now / 45)) % CIPHER_GLYPHS.length];
          }
        }
        setCipherText(out);
        if (progress < 1) {
          rafId = requestAnimationFrame(animateDecode);
        } else {
          setCipherText(currentRole);
          setCipherTrackingWide(false);
          timers.push(
            window.setTimeout(() => {
              setCipherExiting(true);
              timers.push(window.setTimeout(() => setIdx(0), 380));
            }, 2100)
          );
        }
      };
      rafId = requestAnimationFrame(animateDecode);
    }

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [idx, motionEnabled, active, roles]);

  const roleClass =
    'headline-gradient font-display text-[clamp(1.35rem,3.3vw,2.75rem)] font-bold leading-[1.12] tracking-tight text-center';

  if (!motionEnabled) {
    return (
      <div className="relative flex min-h-[2.6rem] sm:min-h-[3.7rem] w-full items-center justify-center overflow-hidden">
        <div className={roleClass}>{roles[0]}</div>
      </div>
    );
  }

  return (
    <div
      data-role-stage
      className="relative flex min-h-[2.6rem] sm:min-h-[3.7rem] w-full items-center justify-center overflow-hidden"
    >
      <AnimatePresence mode="wait">
        {idx === 0 && (
          <motion.div
            key="role-popup"
            initial={{ y: 34, opacity: 0, filter: 'blur(4px)' }}
            animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
            exit={{ y: -30, opacity: 0, filter: 'blur(4px)' }}
            transition={{ duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
            className={roleClass}
          >
            {roles[0]}
          </motion.div>
        )}

        {idx === 1 && (
          <motion.div
            key="role-typewriter"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className={`${roleClass} inline-flex items-center justify-center whitespace-nowrap`}
          >
            <span>{typedText}</span>
            <motion.span
              aria-hidden="true"
              animate={{ opacity: [1, 0, 1] }}
              transition={{ duration: 0.85, repeat: Infinity, ease: 'linear' }}
              className="ml-1 inline-block h-[0.88em] w-[2.5px] shrink-0 bg-accent align-middle"
            />
          </motion.div>
        )}

        {idx === 2 && (
          <motion.div
            key="role-cipher"
            initial={{ opacity: 0.85 }}
            animate={
              cipherExiting
                ? { clipPath: 'inset(0 0 0 100%)', opacity: 0 }
                : { clipPath: 'inset(0 0% 0 0)', opacity: 1 }
            }
            exit={{ opacity: 0 }}
            transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
            className={`${roleClass} transition-[letter-spacing] duration-500 ${cipherTrackingWide ? 'tracking-[0.12em]' : 'tracking-tight'
              }`}
          >
            {cipherText || roles[2]}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function HeroStageContent({
  motionEnabled,
  preloaderDone,
}: {
  motionEnabled: boolean;
  preloaderDone: boolean;
}) {
  return (
    <>
      <div className="monograph-container relative z-20 flex items-center justify-end pt-2 font-mono text-[11px] uppercase tracking-[0.22em] text-fg-muted">
        <span id="hero-location">{profile.location}</span>
      </div>

      <div className="monograph-container relative z-20 my-auto py-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center text-center">
          <h1 className="flex flex-wrap items-center justify-center font-display text-[clamp(2.35rem,7.8vw,7.1rem)] font-bold leading-[0.98] tracking-[-0.035em] text-fg">
            <span
              id="hero-j-anchor"
              className={`inline-flex items-center justify-center transition-opacity duration-200 ${preloaderDone ? 'opacity-100' : 'opacity-0'
                }`}
            >
              <BrandLogo svgClassName="h-[1.08em] w-[1.08em] translate-y-[0.03em]" />
            </span>

            <motion.span
              initial={
                motionEnabled ? { clipPath: 'inset(0 100% 0 0)', opacity: 0, x: -12 } : false
              }
              animate={
                preloaderDone
                  ? { clipPath: 'inset(0 0% 0 0)', opacity: 1, x: 0 }
                  : { clipPath: 'inset(0 100% 0 0)', opacity: 0, x: -12 }
              }
              transition={{
                duration: motionEnabled ? 0.72 : 0,
                delay: motionEnabled ? 0.08 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="-ml-[0.14em] inline-block whitespace-nowrap"
            >
              ifith <span className="text-accent">{profile.lastName}</span>
            </motion.span>
          </h1>

          <motion.div
            initial={motionEnabled ? { opacity: 0, y: 16 } : false}
            animate={preloaderDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
            transition={{
              duration: motionEnabled ? 0.58 : 0,
              delay: motionEnabled ? 0.22 : 0,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-4 sm:mt-5 w-full"
          >
            <CinematicRoleCycle
              roles={profile.roles}
              motionEnabled={motionEnabled}
              active={preloaderDone}
            />
          </motion.div>

          <motion.div
            initial={motionEnabled ? { opacity: 0, y: 14 } : false}
            animate={preloaderDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
            transition={{
              duration: motionEnabled ? 0.55 : 0,
              delay: motionEnabled ? 0.35 : 0,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3"
          >
            <a
              href="#work"
              data-cursor="EXPLORE"
              className="inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-sm font-semibold text-accent-fg shadow-lg transition-transform hover:scale-[1.03]"
            >
              <span>Explore Projects</span>
              <ArrowDown className="h-4 w-4" />
            </a>

            <a
              href={`mailto:${profile.email}`}
              data-cursor="MAIL"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-5 py-3 text-sm font-medium text-fg backdrop-blur-md transition-colors hover:border-accent hover:text-accent"
            >
              <Mail className="h-4 w-4" />
              <span>Email Me</span>
            </a>

            <a
              href={profile.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-cursor="PDF"
              className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/80 px-5 py-3 text-sm font-medium text-fg backdrop-blur-md transition-colors hover:border-accent hover:text-accent"
            >
              <FileText className="h-4 w-4" />
              <span>Resume PDF</span>
            </a>
          </motion.div>
        </div>
      </div>

      <div className="monograph-container relative z-20 flex items-center justify-center pt-2">
        <a
          href="#about"
          className="inline-flex flex-col items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.28em] text-fg-muted transition-colors hover:text-accent"
        >
          <span>Scroll</span>
          <span className="h-5 w-[1px] bg-accent/70" aria-hidden="true" />
        </a>
      </div>
    </>
  );
}

function AboutGridContent({
  words,
  progress,
  portraitOverride,
  motionEnabled,
  isDark,
}: {
  words: string[];
  progress: MotionValue<number>;
  portraitOverride?: MotionValue<number>;
  motionEnabled: boolean;
  isDark: boolean;
}) {
  return (
    <div className="grid w-full grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center lg:gap-10">
      {/* On small / half screens portrait sits above; on desktop (>= lg) text sits left and portrait right */}
      <div id="about-text-block" className="order-2 lg:order-1 min-w-0 lg:col-span-7 space-y-4 lg:space-y-8">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
            00 / About
          </span>
          <p className="mt-3 lg:mt-4 font-display text-lg font-medium leading-snug sm:text-xl lg:text-[2.15rem]">
            {motionEnabled ? (
              words.map((word, idx) => (
                <ScrubWord
                  key={`${word}-${idx}`}
                  word={word}
                  index={idx}
                  total={words.length}
                  progress={progress}
                  isDark={isDark}
                />
              ))
            ) : (
              <span className="text-fg">{profile.manifesto}</span>
            )}
          </p>
        </div>

        <dl className="divide-y divide-border border-y border-border">
          {profile.focusAreas.map((item) => (
            <div
              key={item.label}
              className="flex flex-col gap-1 py-2.5 lg:py-3.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
            >
              <dt className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-fg-muted">
                {item.label}
              </dt>
              <dd className="text-sm font-medium text-fg sm:text-right">{item.value}</dd>
            </div>
          ))}
          <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 lg:py-3.5 text-xs">
            <span className="font-mono text-[11px] uppercase tracking-wider text-fg-muted">
              Connect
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

      <div id="about-portrait-block" className="order-1 lg:order-2 min-w-0 lg:col-span-5">
        <PortraitParticleReveal
          src={profile.portrait.src}
          alt={profile.portrait.alt}
          progress={progress}
          overrideProgress={portraitOverride}
          motionEnabled={motionEnabled}
          isDark={isDark}
        />
      </div>
    </div>
  );
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function easeOutCubic(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function PinnedHeroAndAbout({
  preloaderDone,
  isDark,
  words,
}: {
  preloaderDone: boolean;
  isDark: boolean;
  words: string[];
}) {
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const lastPhaseSettleRef = useRef<number>(0);
  const scrollIntentRef = useRef<{
    dir: 0 | 1 | -1;
    count: number;
    totalDelta: number;
    firstMs: number;
    lastMs: number;
  }>({ dir: 0, count: 0, totalDelta: 0, firstMs: 0, lastMs: 0 });

  const [activeStage, setActiveStage] = useState<
    'hero' | 'about' | 'work' | 'experience' | 'research' | 'toolkit' | 'education' | 'contact'
  >('hero');
  const aboutProgress = useMotionValue(0);

  const sheetY = useTransform(sheetYMV, (v) => `${v}%`);
  const sheetX = useTransform(sheetXMV, (v) => `${v}%`);
  const heroScale = useTransform(sheetYMV, [96, 15], [1, 0.94]);
  const projectsX = useTransform(projectsFadeMV, [0, 1], ['2.5%', '0%']);
  const projectsY = useTransform(projectsYMV, (v) => `${v}%`);
  const expLineTop = useTransform(expLineYMV, (v) => `${v}%`);
  const researchX = useTransform(researchXMV, (v) => `${v}%`);
  const aboutRevealOpacity = useTransform(sheetYMV, [45, 0], [0.55, 1]);

  const scrollInstant = (y: number) => {
    if (directorState.scrollToY) {
      directorState.scrollToY(y, true);
    } else {
      window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior });
    }
  };

  // Sync interactive stage pointer-events from directorState
  useEffect(() => {
    const syncStage = () => {
      const p = directorState.phase;
      const next =
        p === 'contact-active'
          ? 'contact'
          : p === 'education-active'
            ? 'education'
            : p === 'toolkit-active'
              ? 'toolkit'
              : p === 'research-active'
                ? 'research'
                : p === 'experience-active'
                  ? 'experience'
                  : p === 'projects-active'
                    ? 'work'
                    : p === 'about-active' || p === 'auto-lift-up' || p === 'auto-push-down'
                      ? 'about'
                      : 'hero';
      setActiveStage((prev) => (prev === next ? prev : next));
    };
    syncStage();
    directorState.listeners.add(syncStage);
    return () => {
      directorState.listeners.delete(syncStage);
    };
  }, []);

  // Measure About scroll runway height and scrub manifesto only while user scrolls inside about-active
  useEffect(() => {
    const updateRunway = () => {
      const el = runwayRef.current;
      if (!el) return;
      directorState.aboutRunwayPx = Math.max(240, el.offsetHeight - window.innerHeight);
    };
    updateRunway();
    window.addEventListener('resize', updateRunway, { passive: true });

    const onScroll = () => {
      if (document.body.style.overflow === 'hidden' || document.querySelector('[role="dialog"]')) {
        return;
      }
      const runway = directorState.aboutRunwayPx;
      if (runway <= 0 || directorState.isChoreographyActive) return;

      if (directorState.phase === 'about-active') {
        if (window.scrollY > runway) {
          snapDirectorForChapter('work');
        }
      } else if (directorState.phase === 'projects-active') {
        if (window.scrollY > runway + 90) {
          snapDirectorForChapter('experience');
        } else if (window.scrollY < runway - 80) {
          snapDirectorForChapter('about');
        }
      } else if (directorState.phase === 'experience-active') {
        if (window.scrollY > runway + 90) {
          snapDirectorForChapter('research');
        } else if (window.scrollY < runway - 80) {
          snapDirectorForChapter('work');
        }
      } else if (directorState.phase === 'research-active') {
        if (window.scrollY > runway + 90) {
          snapDirectorForChapter('toolkit');
        } else if (window.scrollY < runway - 80) {
          snapDirectorForChapter('experience');
        }
      } else if (directorState.phase === 'toolkit-active') {
        if (window.scrollY > runway + 90) {
          snapDirectorForChapter('education');
        } else if (window.scrollY < runway - 80) {
          snapDirectorForChapter('research');
        }
      } else if (directorState.phase === 'education-active') {
        if (window.scrollY > runway + 90) {
          snapDirectorForChapter('contact');
        } else if (window.scrollY < runway - 80) {
          snapDirectorForChapter('toolkit');
        }
      } else if (directorState.phase === 'contact-active' && window.scrollY < runway - 80) {
        snapDirectorForChapter('education');
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('resize', updateRunway);
      window.removeEventListener('scroll', onScroll);
    };
  }, [aboutProgress]);

  // Bidirectional auto-triggered stage choreography timelines
  useEffect(() => {
    const resetIntent = () => {
      scrollIntentRef.current = { dir: 0, count: 0, totalDelta: 0, firstMs: 0, lastMs: 0 };
    };

    const registerScrollIntent = (dir: 1 | -1, absDelta: number): boolean => {
      const now = performance.now();
      const st = scrollIntentRef.current;
      if (st.dir !== dir || now - st.lastMs > 950) {
        scrollIntentRef.current = { dir, count: 1, totalDelta: absDelta, firstMs: now, lastMs: now };
        return false;
      }
      st.count += 1;
      st.totalDelta += absDelta;
      st.lastMs = now;
      const elapsed = now - st.firstMs;
      if ((st.count >= 3 && st.totalDelta >= 160) || (st.count >= 2 && st.totalDelta >= 260 && elapsed >= 90)) {
        resetIntent();
        return true;
      }
      return false;
    };

    const measureExpLinePct = (): number => {
      const el = document.getElementById('experience-divider-anchor');
      if (!el || window.innerHeight <= 0) return 28;
      // Offset the initial enterY (+44px) when measuring while Experience is still hidden (expRevealMV < 0.95)
      const offsetCorrection = expRevealMV.get() < 0.95 ? 44 : 0;
      const top = el.getBoundingClientRect().top - offsetCorrection;
      return clamp01(top / window.innerHeight) * 100 || 28;
    };

    const startPortraitAutoAssemble = () => {
      if (directorState.portraitAutoRafId !== null) {
        cancelAnimationFrame(directorState.portraitAutoRafId);
        directorState.portraitAutoRafId = null;
      }
      const start = performance.now();
      const duration = 3600;
      const step = (now: number) => {
        if (directorState.phase !== 'about-active') {
          directorState.portraitAutoRafId = null;
          return;
        }
        const t = clamp01((now - start) / duration);
        // Steady even pace across full 3.6s without rapid mid-curve speed-up
        const steady = 0.58 * t + 0.42 * easeOutCubic(t);
        portraitOverrideMV.set(0.05 + 0.95 * steady);
        if (t < 1) {
          directorState.portraitAutoRafId = requestAnimationFrame(step);
        } else {
          portraitOverrideMV.set(1);
          directorState.portraitAutoRafId = null;
        }
      };
      directorState.portraitAutoRafId = requestAnimationFrame(step);
    };

    const startAboutTextAutoReveal = () => {
      if (directorState.aboutTextAutoRafId !== null) {
        cancelAnimationFrame(directorState.aboutTextAutoRafId);
        directorState.aboutTextAutoRafId = null;
      }
      const start = performance.now();
      const duration = 5200;
      const step = (now: number) => {
        if (directorState.phase !== 'about-active') {
          directorState.aboutTextAutoRafId = null;
          return;
        }
        const t = clamp01((now - start) / duration);
        const steady = 0.55 * t + 0.45 * easeOutCubic(t);
        aboutTextMV.set(steady);
        if (t < 1) {
          directorState.aboutTextAutoRafId = requestAnimationFrame(step);
        } else {
          aboutTextMV.set(1);
          directorState.aboutTextAutoRafId = null;
        }
      };
      directorState.aboutTextAutoRafId = requestAnimationFrame(step);
    };

    const startAsyncReturn = (
      style: 'lift' | 'peel' | 'unpeel' | 'push' | 'exp-exit' | 'research-enter' | 'research-exit' | 'toolkit-enter' | 'edu-enter',
      waveDurationMs: number,
      flyDurationMs: number,
      onComplete?: () => void
    ) => {
      if (directorState.returnRafId !== null) {
        cancelAnimationFrame(directorState.returnRafId);
        directorState.returnRafId = null;
      }
      const start = performance.now();
      const poseForFly =
        style === 'push'
          ? 'fly-home-alt'
          : style === 'exp-exit'
            ? 'fly-home-zigzag'
            : style === 'research-exit'
              ? 'fly-to-right'
              : 'fly-home';

      const step = (now: number) => {
        if (isAutoTransitionPhase(directorState.phase)) {
          directorState.returnRafId = null;
          return;
        }
        const elapsed = now - start;
        if (elapsed < waveDurationMs) {
          directorState.robotPose = 'wipe-wave';
          directorState.robotActionProgress = elapsed / Math.max(waveDurationMs, 1);
          notifyDirectorListeners();
          directorState.returnRafId = requestAnimationFrame(step);
          return;
        }
        const flyElapsed = elapsed - waveDurationMs;
        if (flyElapsed < flyDurationMs) {
          directorState.robotPose = poseForFly;
          directorState.robotActionProgress = flyElapsed / Math.max(flyDurationMs, 1);
          notifyDirectorListeners();
          directorState.returnRafId = requestAnimationFrame(step);
          return;
        }
        directorState.robotPose = style === 'research-exit' ? 'exp-perch-cheer' : 'home';
        directorState.robotActionProgress = 0;
        directorState.returnRafId = null;
        notifyDirectorListeners();
        onComplete?.();
      };

      directorState.returnRafId = requestAnimationFrame(step);
    };

    const runTimeline = (
      durationMs: number,
      onFrame: (p: number, now: number) => void,
      onDone: () => void
    ) => {
      cancelActiveDirectorAnimations();
      resetIntent();
      const start = performance.now();
      const step = (now: number) => {
        const rawP = clamp01((now - start) / durationMs);
        onFrame(rawP, now);
        notifyDirectorListeners();
        if (rawP < 1) {
          directorState.runRafId = requestAnimationFrame(step);
        } else {
          directorState.runRafId = null;
          lastPhaseSettleRef.current = now;
          resetIntent();
          onDone();
        }
      };
      directorState.runRafId = requestAnimationFrame(step);
    };

    // 1. Hero -> Robot descends nose-first, flares upright facing up, holds clasp & waits
    const startAutoDescend = () => {
      directorState.isChoreographyActive = true;
      setStagePhase('auto-descend');
      scrollInstant(0);
      syncSheetPosition(96, 0);
      heroFadeMV.set(1);
      projectsFadeMV.set(0);

      runTimeline(
        1400,
        (p) => {
          if (p < 0.72) {
            directorState.robotPose = 'fly-down';
            directorState.robotActionProgress = p / 0.72;
          } else {
            directorState.robotPose = 'stand-wait';
            directorState.robotActionProgress = (p - 0.72) / 0.28;
          }
        },
        () => {
          directorState.isChoreographyActive = false;
          directorState.robotPose = 'stand-wait';
          directorState.robotActionProgress = 1;
          setStagePhase('hero-robot-ready');
        }
      );
    };

    // 2. Waiting robot -> 1-hand slow pull -> heavier 2-hand chin-up -> set down at About
    const startAutoLiftUp = () => {
      directorState.isChoreographyActive = true;
      setStagePhase('auto-lift-up');
      scrollInstant(0);
      aboutProgress.set(0);
      aboutTextMV.set(0);
      portraitOverrideMV.set(0);

      runTimeline(
        2950,
        (p) => {
          if (p < 0.14) {
            directorState.robotPose = 'stand-wait';
            directorState.robotActionProgress = p / 0.14;
            syncSheetPosition(96, 0);
            heroFadeMV.set(1);
          } else if (p < 0.44) {
            const t = easeInOutCubic((p - 0.14) / 0.30);
            directorState.robotPose = 'pull-1hand';
            directorState.robotActionProgress = (p - 0.14) / 0.30;
            syncSheetPosition(96 - 22 * t, 0);
            heroFadeMV.set(1 - 0.15 * t);
          } else if (p < 0.88) {
            const t = easeInOutCubic((p - 0.44) / 0.44);
            directorState.robotPose = 'pull-2hand';
            directorState.robotActionProgress = (p - 0.44) / 0.44;
            syncSheetPosition(74 - 72 * t, 0);
            heroFadeMV.set(0.85 - 0.73 * t);
          } else {
            const t = easeOutCubic((p - 0.88) / 0.12);
            directorState.robotPose = 'pull-2hand';
            directorState.robotActionProgress = 1;
            syncSheetPosition(2 * (1 - t), 0);
            heroFadeMV.set(0.12 * (1 - t));
          }
        },
        () => {
          syncSheetPosition(0, 0);
          heroFadeMV.set(0);
          projectsFadeMV.set(0);
          scrollInstant(0);
          aboutProgress.set(0);
          aboutTextMV.set(0);
          portraitOverrideMV.set(0.05);
          directorState.isChoreographyActive = false;
          setStagePhase('about-active');
          // Materialize portrait & text automatically while robot finishes wiping/returning home
          startPortraitAutoAssemble();
          startAboutTextAutoReveal();
          startAsyncReturn('lift', 1050, 920);
        }
      );
    };

    // 3. About -> Portrait dissolves into nothingness, robot pulls About left, Projects fades in
    const startAutoPeelLeft = () => {
      directorState.isChoreographyActive = true;
      setStagePhase('auto-peel-left');
      projectsFadeMV.set(0);
      aboutProgress.set(1);
      aboutTextMV.set(1);
      portraitOverrideMV.set(1);

      runTimeline(
        3200,
        (p) => {
          if (p < 0.30) {
            const dissolveT = easeInOutCubic(p / 0.28);
            portraitOverrideMV.set(clamp01(1 - dissolveT));
            peelLipOpMV.set(easeInOutCubic(p / 0.30));
            projectsFadeMV.set(0);
            syncSheetPosition(0, 0);
            directorState.robotPose = 'fly-to-right';
            directorState.robotActionProgress = clamp01(p / 0.30);
          } else if (p < 0.78) {
            portraitOverrideMV.set(0);
            peelLipOpMV.set(1);
            projectsFadeMV.set(0);
            const t = easeInOutCubic((p - 0.30) / 0.48);
            syncSheetPosition(0, -112 * t);
            directorState.robotPose = 'superman-pull';
            directorState.robotActionProgress = t;
          } else {
            portraitOverrideMV.set(0);
            syncSheetPosition(0, -112);
            const t = easeOutCubic((p - 0.78) / 0.22);
            peelLipOpMV.set(1 - t);
            projectsFadeMV.set(t);
            directorState.robotPose = 'wipe-wave';
            directorState.robotActionProgress = t * 0.45;
          }
        },
        () => {
          syncSheetPosition(0, -112);
          projectsFadeMV.set(1);
          peelLipOpMV.set(0);
          portraitOverrideMV.set(0);
          scrollInstant(Math.round(directorState.aboutRunwayPx));
          directorState.isChoreographyActive = false;
          setStagePhase('projects-active');
          startAsyncReturn('peel', 500, 1250);
        }
      );
    };

    // 4. Projects -> Projects fades out, robot swoops left & pulls About back right, photo reforms
    const startAutoUnpeelRight = () => {
      directorState.isChoreographyActive = true;
      setStagePhase('auto-unpeel-right');
      scrollInstant(Math.round(directorState.aboutRunwayPx));
      aboutTextMV.set(1);
      portraitOverrideMV.set(0);

      runTimeline(
        2750,
        (p) => {
          if (p < 0.24) {
            const t = easeInOutCubic(p / 0.24);
            projectsFadeMV.set(1 - t);
            portraitOverrideMV.set(0);
            syncSheetPosition(0, -112);
            peelLipOpMV.set(t * 0.85);
            directorState.robotPose = 'fly-to-left';
            directorState.robotActionProgress = t;
          } else if (p < 0.70) {
            projectsFadeMV.set(0);
            portraitOverrideMV.set(0);
            peelLipOpMV.set(0.85);
            const t = easeInOutCubic((p - 0.24) / 0.46);
            syncSheetPosition(0, -112 * (1 - t));
            directorState.robotPose = 'superman-pull-right';
            directorState.robotActionProgress = t;
          } else {
            projectsFadeMV.set(0);
            syncSheetPosition(0, 0);
            const t = easeInOutCubic((p - 0.70) / 0.30);
            peelLipOpMV.set(0.85 * (1 - t));
            aboutProgress.set(1);
            aboutTextMV.set(1);
            portraitOverrideMV.set(clamp01(0.05 + t * 0.95));
            directorState.robotPose = 'wipe-wave';
            directorState.robotActionProgress = t * 0.4;
          }
        },
        () => {
          syncSheetPosition(0, 0);
          projectsFadeMV.set(0);
          peelLipOpMV.set(0);
          aboutProgress.set(1);
          aboutTextMV.set(1);
          portraitOverrideMV.set(1);
          scrollInstant(Math.round(directorState.aboutRunwayPx * 0.88));
          directorState.isChoreographyActive = false;
          setStagePhase('about-active');
          startAsyncReturn('unpeel', 450, 950);
        }
      );
    };

    // 5. About -> Robot pushes down (leaving manifesto intact without reverse color scrub) -> alt return flight
    let prevStompIdx = -1;
    const startAutoPushDown = () => {
      directorState.isChoreographyActive = true;
      setStagePhase('auto-push-down');
      scrollInstant(0);
      prevStompIdx = -1;
      projectsFadeMV.set(0);
      aboutTextMV.set(1);

      runTimeline(
        3450,
        (p) => {
          if (p < 0.18) {
            syncSheetPosition(0, 0);
            heroFadeMV.set(0);
            directorState.robotPose = 'fly-to-top';
            directorState.robotActionProgress = p / 0.18;
          } else if (p < 0.36) {
            const t = easeInOutCubic((p - 0.18) / 0.18);
            syncSheetPosition(22 * t, 0);
            heroFadeMV.set(0.25 * t);
            directorState.robotPose = 'push-down';
            directorState.robotActionProgress = t;
          } else if (p < 0.62) {
            const t = easeInOutCubic((p - 0.36) / 0.26);
            syncSheetPosition(22 + 70.5 * t, 0);
            heroFadeMV.set(0.25 + 0.63 * t);
            directorState.robotPose = 'push-turbo';
            directorState.robotActionProgress = t;
          } else if (p < 0.94) {
            const subP = (p - 0.62) / 0.32;
            const hopF = subP * 3;
            const idx = Math.min(2, Math.floor(hopF));
            const local = hopF - idx;
            const baseY = [92.5, 93.7, 94.9][idx];
            const nextY = [93.7, 94.9, 96.0][idx];
            const hitT = local < 0.62 ? 0 : easeOutCubic((local - 0.62) / 0.38);
            if (local >= 0.62 && prevStompIdx !== idx) {
              prevStompIdx = idx;
              directorState.stompPulse += 1;
            }
            syncSheetPosition(baseY + (nextY - baseY) * hitT, 0);
            heroFadeMV.set(0.88 + 0.12 * subP);
            directorState.robotPose = 'stomp-jump';
            directorState.stompIndex = idx;
            directorState.robotActionProgress = local;
          } else {
            syncSheetPosition(96, 0);
            heroFadeMV.set(1);
            directorState.robotPose = 'wipe-wave';
            directorState.robotActionProgress = (p - 0.94) / 0.06;
          }
        },
        () => {
          syncSheetPosition(96, 0);
          heroFadeMV.set(1);
          projectsFadeMV.set(0);
          aboutTextMV.set(0);
          portraitOverrideMV.set(0);
          scrollInstant(0);
          directorState.isChoreographyActive = false;
          setStagePhase('hero-idle');
          startAsyncReturn('push', 480, 1400);
        }
      );
    };

    // 6. Projects -> Robot smiles & leaps onto divider line, slow-moonwalks L->R while line rises, stays cheering at top-right perch
    const startAutoProjectsToExp = () => {
      directorState.isChoreographyActive = true;
      setStagePhase('auto-projects-to-exp');
      scrollInstant(Math.round(directorState.aboutRunwayPx));
      const targetLinePct = measureExpLinePct();
      projectsFadeMV.set(1);
      projectsYMV.set(0);
      expRevealMV.set(0);
      expExitMV.set(0);
      expLineOpMV.set(1);
      expLineYMV.set(86);

      runTimeline(
        5800,
        (p) => {
          if (p < 0.10) {
            directorState.robotPose = 'smile-happy';
            directorState.robotActionProgress = p / 0.10;
            expLineYMV.set(86);
            projectsYMV.set(0);
            expRevealMV.set(0);
          } else if (p < 0.24) {
            directorState.robotPose = 'smile-jump';
            directorState.robotActionProgress = (p - 0.10) / 0.14;
            expLineYMV.set(86);
            projectsYMV.set(0);
            expRevealMV.set(0);
          } else if (p < 0.79) {
            const rawT = (p - 0.24) / 0.55;
            const t = easeInOutCubic(rawT);
            directorState.robotPose = 'moonwalk-lr';
            directorState.robotActionProgress = rawT;
            expLineYMV.set(86 + (targetLinePct - 86) * t);
            projectsYMV.set(-108 * t);
            expRevealMV.set(0);
          } else {
            const t = easeOutCubic((p - 0.79) / 0.21);
            projectsFadeMV.set(0);
            projectsYMV.set(-108);
            expLineYMV.set(targetLinePct);
            expRevealMV.set(t);
            directorState.robotPose = 'exp-perch-cheer';
            directorState.robotActionProgress = t;
          }
        },
        () => {
          projectsFadeMV.set(0);
          projectsYMV.set(-108);
          expLineYMV.set(targetLinePct);
          expLineOpMV.set(1);
          expRevealMV.set(1);
          expExitMV.set(0);
          scrollInstant(Math.round(directorState.aboutRunwayPx));
          directorState.isChoreographyActive = false;
          directorState.robotPose = 'exp-perch-cheer';
          setStagePhase('experience-active');
        }
      );
    };

    // 7. Experience -> Past-the-viewer exit, sad pose on line, slow reverse moonwalk R->L down line, bye wave & zigzag home
    const startAutoExpToProjects = () => {
      directorState.isChoreographyActive = true;
      setStagePhase('auto-exp-to-projects');
      scrollInstant(Math.round(directorState.aboutRunwayPx));
      const startLinePct = measureExpLinePct();
      expRevealMV.set(1);
      expExitMV.set(0);
      expLineOpMV.set(1);
      expLineYMV.set(startLinePct);

      runTimeline(
        5800,
        (p) => {
          if (p < 0.22) {
            const t = easeInOutCubic(p / 0.22);
            expExitMV.set(t);
            expLineYMV.set(startLinePct);
            expLineOpMV.set(1);
            directorState.robotPose = 'sad-pose';
            directorState.robotActionProgress = t;
          } else if (p < 0.78) {
            expRevealMV.set(0);
            expExitMV.set(0);
            projectsFadeMV.set(1);
            const rawT = (p - 0.22) / 0.56;
            const t = easeInOutCubic(rawT);
            expLineOpMV.set(1);
            expLineYMV.set(startLinePct + (86 - startLinePct) * t);
            projectsYMV.set(-108 * (1 - t));
            directorState.robotPose = 'moonwalk-rl';
            directorState.robotActionProgress = rawT;
          } else {
            const t = easeOutCubic((p - 0.78) / 0.22);
            projectsYMV.set(0);
            expLineOpMV.set(1 - t);
            directorState.robotPose = 'wipe-wave';
            directorState.robotActionProgress = t;
          }
        },
        () => {
          expRevealMV.set(0);
          expExitMV.set(0);
          expLineOpMV.set(0);
          projectsFadeMV.set(1);
          projectsYMV.set(0);
          scrollInstant(Math.round(directorState.aboutRunwayPx));
          directorState.isChoreographyActive = false;
          setStagePhase('projects-active');
          startAsyncReturn('exp-exit', 420, 1500);
        }
      );
    };

    // 8. Experience -> Heavy Research Box: 1-hand pull -> 2-hand chin-strain stall -> vault left -> brace push -> turbo push -> blueprint scan
    const startAutoExpToResearch = () => {
      directorState.isChoreographyActive = true;
      setStagePhase('auto-exp-to-research');
      scrollInstant(Math.round(directorState.aboutRunwayPx));
      expRevealMV.set(1);
      expExitMV.set(0);
      researchXMV.set(-112);
      researchRevealMV.set(0);
      researchLipOpMV.set(0);

      runTimeline(
        7400,
        (p) => {
          if (p < 0.11) {
            const t = easeInOutCubic(p / 0.11);
            expExitMV.set(t);
            expLineOpMV.set(1 - t);
            researchXMV.set(-112 + 14 * t);
            researchLipOpMV.set(t);
            directorState.robotPose = 'fly-to-left';
            directorState.robotActionProgress = t;
          } else if (p < 0.25) {
            expRevealMV.set(0);
            expExitMV.set(0);
            expLineOpMV.set(0);
            const t = easeOutCubic((p - 0.11) / 0.14);
            researchXMV.set(-98 + 22 * t);
            researchLipOpMV.set(1);
            directorState.robotPose = 'h-pull-1hand';
            directorState.robotActionProgress = t;
          } else if (p < 0.45) {
            const rawT = (p - 0.25) / 0.20;
            const pulse = Math.sin(rawT * Math.PI * 3) * 1.4;
            researchXMV.set(-76 + 2.2 * Math.sin(rawT * Math.PI) + pulse * 0.4);
            researchLipOpMV.set(1);
            directorState.robotPose = 'h-pull-2hand-strain';
            directorState.robotActionProgress = rawT;
          } else if (p < 0.57) {
            const t = easeInOutCubic((p - 0.45) / 0.12);
            researchXMV.set(-75);
            researchLipOpMV.set(1);
            directorState.robotPose = 'vault-left';
            directorState.robotActionProgress = t;
          } else if (p < 0.67) {
            const t = easeInOutCubic((p - 0.57) / 0.10);
            researchXMV.set(-75 + 2.5 * t);
            researchLipOpMV.set(1);
            directorState.robotPose = 'h-push-brace';
            directorState.robotActionProgress = t;
          } else if (p < 0.88) {
            const rawT = (p - 0.67) / 0.21;
            const accelT = rawT * rawT * (1.85 - 0.85 * rawT);
            researchXMV.set(-72.5 * (1 - clamp01(accelT)));
            researchLipOpMV.set(1);
            directorState.robotPose = 'h-push-turbo';
            directorState.robotActionProgress = rawT;
          } else {
            const t = easeOutCubic((p - 0.88) / 0.12);
            researchXMV.set(0);
            researchLipOpMV.set(1 - t);
            researchRevealMV.set(t);
            directorState.robotPose = 'wipe-wave';
            directorState.robotActionProgress = t;
          }
        },
        () => {
          expRevealMV.set(0);
          expExitMV.set(0);
          expLineOpMV.set(0);
          researchXMV.set(0);
          researchLipOpMV.set(0);
          researchRevealMV.set(1);
          scrollInstant(Math.round(directorState.aboutRunwayPx));
          directorState.isChoreographyActive = false;
          setStagePhase('research-active');
          startAsyncReturn('research-enter', 420, 950);
        }
      );
    };

    // 9. Research -> Experience: Content fades -> solo 2-hand pull stalls -> Shadow Clone Jutsu sign + POOF -> dual tandem pull -> hug -> POOF -> back to perch
    const startAutoResearchToExp = () => {
      directorState.isChoreographyActive = true;
      setStagePhase('auto-research-to-exp');
      scrollInstant(Math.round(directorState.aboutRunwayPx));
      const targetLinePct = measureExpLinePct();
      researchXMV.set(0);
      researchRevealMV.set(1);
      researchLipOpMV.set(0);
      directorState.cloneActive = false;
      let cloneSpawned = false;
      let cloneCleared = false;

      runTimeline(
        7900,
        (p) => {
          if (p < 0.14) {
            const t = easeInOutCubic(p / 0.14);
            researchRevealMV.set(1 - t);
            researchLipOpMV.set(t);
            researchXMV.set(0);
            directorState.robotPose = 'fly-to-right';
            directorState.robotActionProgress = t;
          } else if (p < 0.32) {
            researchRevealMV.set(0);
            researchLipOpMV.set(1);
            const rawT = (p - 0.14) / 0.18;
            researchXMV.set(-14 * easeOutCubic(rawT));
            directorState.robotPose = 'h-pull-left-2hand';
            directorState.robotActionProgress = rawT;
          } else if (p < 0.44) {
            researchXMV.set(-14);
            researchLipOpMV.set(1);
            directorState.robotPose = 'jutsu-sign';
            directorState.robotActionProgress = (p - 0.32) / 0.12;
          } else if (p < 0.49) {
            if (!cloneSpawned) {
              cloneSpawned = true;
              directorState.cloneActive = true;
              directorState.cloneSmokePulse += 1;
            }
            researchXMV.set(-14);
            directorState.robotPose = 'dual-pull-left';
            directorState.robotActionProgress = 0;
          } else if (p < 0.80) {
            const rawT = (p - 0.49) / 0.31;
            const t = easeInOutCubic(rawT);
            researchXMV.set(-14 - 98 * t);
            researchLipOpMV.set(1);
            directorState.robotPose = 'dual-pull-left';
            directorState.robotActionProgress = rawT;
            if (rawT > 0.65) {
              const eT = easeOutCubic((rawT - 0.65) / 0.35);
              expRevealMV.set(eT);
              expLineOpMV.set(eT);
              expLineYMV.set(targetLinePct);
            }
          } else if (p < 0.90) {
            researchXMV.set(-112);
            researchLipOpMV.set(0);
            expRevealMV.set(1);
            expLineOpMV.set(1);
            expLineYMV.set(targetLinePct);
            directorState.robotPose = 'clone-hug';
            directorState.robotActionProgress = (p - 0.80) / 0.10;
          } else {
            if (!cloneCleared) {
              cloneCleared = true;
              directorState.cloneActive = false;
              directorState.cloneSmokePulse += 1;
            }
            researchXMV.set(-112);
            expRevealMV.set(1);
            expLineOpMV.set(1);
            directorState.robotPose = 'wipe-wave';
            directorState.robotActionProgress = (p - 0.90) / 0.10;
          }
        },
        () => {
          directorState.cloneActive = false;
          researchXMV.set(-112);
          researchLipOpMV.set(0);
          researchRevealMV.set(0);
          expExitMV.set(0);
          expRevealMV.set(1);
          expLineOpMV.set(1);
          expLineYMV.set(targetLinePct);
          scrollInstant(Math.round(directorState.aboutRunwayPx));
          directorState.isChoreographyActive = false;
          setStagePhase('experience-active');
          startAsyncReturn('research-exit', 320, 920);
        }
      );
    };

    const TOOLKIT_BLOCKS = [
      'toolkit-header',
      'toolkit-0',
      'toolkit-1',
      'toolkit-2',
      'toolkit-3',
      'toolkit-4',
    ] as const;

    const EDU_BLOCKS = [
      'edu-header',
      'edu-0',
      'edu-1',
      'edu-2',
      'edu-certs-0',
      'edu-certs-1',
      'edu-certs-2',
    ] as const;

    // 10. Research -> Toolkit: Blank stage -> think -> snap suitcase -> human section-by-section spray paint -> vanish
    const startAutoResearchToToolkit = () => {
      directorState.isChoreographyActive = true;
      setStagePhase('auto-research-to-toolkit');
      scrollInstant(Math.round(directorState.aboutRunwayPx));
      toolkitRevealMV.set(0);
      toolkitBlockMVs.forEach((mv) => mv.set(0));
      spraySweepMV.set(0);
      directorState.sprayTargetBlockId = null;
      directorState.sprayBlockLocalP = 0;
      directorState.suitcaseVisible = false;
      directorState.suitcaseOpen = false;
      let snapOpen = false;
      let snapClose = false;

      runTimeline(
        9600,
        (p) => {
          if (p < 0.10) {
            const t = easeInOutCubic(p / 0.10);
            researchRevealMV.set(1 - t);
            researchXMV.set(-112 * t);
            toolkitRevealMV.set(0);
            directorState.robotPose = 'fly-down';
            directorState.robotActionProgress = t;
          } else if (p < 0.19) {
            researchRevealMV.set(0);
            researchXMV.set(-112);
            directorState.robotPose = 'think-pose';
            directorState.robotActionProgress = (p - 0.10) / 0.09;
          } else if (p < 0.29) {
            const rawT = (p - 0.19) / 0.10;
            if (!snapOpen) {
              snapOpen = true;
              directorState.snapPulse += 1;
              directorState.suitcaseVisible = true;
              directorState.suitcaseOpen = true;
            }
            directorState.robotPose = rawT < 0.48 ? 'snap-magic' : 'suitcase-swap';
            directorState.robotActionProgress = rawT;
          } else if (p < 0.88) {
            const segP = (p - 0.29) / 0.59;
            const bIdx = Math.min(5, Math.floor(segP * 6));
            const u = segP * 6 - bIdx;
            toolkitRevealMV.set(1);
            directorState.suitcaseVisible = true;
            directorState.suitcaseOpen = true;
            directorState.sprayTargetBlockId = TOOLKIT_BLOCKS[bIdx];
            directorState.sprayBlockLocalP = u;
            directorState.robotPose = u < 0.24 ? 'spray-move' : u < 0.38 ? 'spray-shake' : 'spray-paint';
            directorState.robotActionProgress = u;
            spraySweepMV.set(segP);
            for (let j = 0; j < toolkitBlockMVs.length; j++) {
              if (j < bIdx) {
                toolkitBlockMVs[j].set(1);
              } else if (j > bIdx) {
                toolkitBlockMVs[j].set(0);
              } else {
                toolkitBlockMVs[j].set(u < 0.56 ? 0 : easeOutCubic((u - 0.56) / 0.44));
              }
            }
          } else {
            const rawT = (p - 0.88) / 0.12;
            directorState.sprayTargetBlockId = null;
            directorState.sprayBlockLocalP = 0;
            toolkitRevealMV.set(1);
            toolkitBlockMVs.forEach((mv) => mv.set(1));
            directorState.suitcaseOpen = false;
            if (rawT >= 0.55 && !snapClose) {
              snapClose = true;
              directorState.snapPulse += 1;
              directorState.suitcaseVisible = false;
            }
            directorState.robotPose = rawT < 0.5 ? 'suitcase-swap' : 'snap-magic';
            directorState.robotActionProgress = rawT;
          }
        },
        () => {
          directorState.suitcaseVisible = false;
          directorState.suitcaseOpen = false;
          directorState.sprayTargetBlockId = null;
          directorState.sprayBlockLocalP = 0;
          researchXMV.set(-112);
          researchRevealMV.set(0);
          toolkitRevealMV.set(1);
          toolkitBlockMVs.forEach((mv) => mv.set(1));
          spraySweepMV.set(0);
          scrollInstant(Math.round(directorState.aboutRunwayPx));
          directorState.isChoreographyActive = false;
          setStagePhase('toolkit-active');
          startAsyncReturn('toolkit-enter', 320, 880);
        }
      );
    };

    // 11. Toolkit -> Research reverse: quiet fade out back to Research without robot motion
    const startAutoToolkitToResearch = () => {
      directorState.isChoreographyActive = true;
      setStagePhase('auto-toolkit-to-research');
      scrollInstant(Math.round(directorState.aboutRunwayPx));
      directorState.robotPose = 'home';

      runTimeline(
        1450,
        (p) => {
          if (p < 0.5) {
            const rem = 1 - easeInOutCubic(p / 0.5);
            toolkitRevealMV.set(rem);
            toolkitBlockMVs.forEach((mv) => mv.set(rem));
            researchXMV.set(-112);
            researchRevealMV.set(0);
          } else {
            toolkitRevealMV.set(0);
            toolkitBlockMVs.forEach((mv) => mv.set(0));
            researchXMV.set(0);
            researchRevealMV.set(easeOutCubic((p - 0.5) / 0.5));
          }
        },
        () => {
          toolkitRevealMV.set(0);
          toolkitBlockMVs.forEach((mv) => mv.set(0));
          researchXMV.set(0);
          researchRevealMV.set(1);
          scrollInstant(Math.round(directorState.aboutRunwayPx));
          directorState.isChoreographyActive = false;
          directorState.robotPose = 'home';
          setStagePhase('research-active');
        }
      );
    };

    // 12. Toolkit -> Education: summon suitcase -> clean Toolkit section-by-section -> swap can -> spray paint Education section-by-section -> snap away
    const startAutoToolkitToEdu = () => {
      directorState.isChoreographyActive = true;
      setStagePhase('auto-toolkit-to-edu');
      scrollInstant(Math.round(directorState.aboutRunwayPx));
      toolkitRevealMV.set(1);
      toolkitBlockMVs.forEach((mv) => mv.set(1));
      eduRevealMV.set(0);
      eduBlockMVs.forEach((mv) => mv.set(0));
      directorState.sprayTargetBlockId = null;
      directorState.sprayBlockLocalP = 0;
      directorState.suitcaseVisible = false;
      directorState.suitcaseOpen = false;
      let snapOpen = false;
      let snapClose = false;

      runTimeline(
        21500,
        (p) => {
          if (p < 0.06) {
            const t = easeInOutCubic(p / 0.06);
            if (p > 0.04 && !snapOpen) {
              snapOpen = true;
              directorState.snapPulse += 1;
              directorState.suitcaseVisible = true;
              directorState.suitcaseOpen = true;
            }
            directorState.robotPose = p <= 0.04 ? 'fly-down' : 'snap-magic';
            directorState.robotActionProgress = t;
          } else if (p < 0.34) {
            if (!snapOpen) {
              snapOpen = true;
              directorState.snapPulse += 1;
              directorState.suitcaseVisible = true;
              directorState.suitcaseOpen = true;
            }
            const segP = (p - 0.06) / 0.28;
            const bIdx = Math.min(5, Math.floor(segP * 6));
            const u = segP * 6 - bIdx;
            directorState.sprayTargetBlockId = TOOLKIT_BLOCKS[bIdx];
            directorState.sprayBlockLocalP = u;
            directorState.robotPose = u < 0.22 ? 'spray-move' : u < 0.34 ? 'spray-shake' : 'spray-clean';
            directorState.robotActionProgress = u;
            spraySweepMV.set(segP);
            toolkitRevealMV.set(1);
            for (let j = 0; j < toolkitBlockMVs.length; j++) {
              if (j < bIdx) {
                toolkitBlockMVs[j].set(0);
              } else if (j > bIdx) {
                toolkitBlockMVs[j].set(1);
              } else {
                toolkitBlockMVs[j].set(u < 0.46 ? 1 : 1 - easeInOutCubic((u - 0.46) / 0.54));
              }
            }
            eduRevealMV.set(0);
            eduBlockMVs.forEach((mv) => mv.set(0));
          } else if (p < 0.39) {
            toolkitRevealMV.set(0);
            toolkitBlockMVs.forEach((mv) => mv.set(0));
            eduRevealMV.set(0);
            eduBlockMVs.forEach((mv) => mv.set(0));
            directorState.sprayTargetBlockId = null;
            directorState.sprayBlockLocalP = 0;
            directorState.robotPose = 'suitcase-swap';
            directorState.robotActionProgress = (p - 0.34) / 0.05;
          } else if (p < 0.93) {
            const segP = (p - 0.39) / 0.54;
            const bIdx = Math.min(6, Math.floor(segP * 7));
            const u = segP * 7 - bIdx;
            eduRevealMV.set(1);
            directorState.sprayTargetBlockId = EDU_BLOCKS[bIdx];
            directorState.sprayBlockLocalP = u;
            directorState.robotPose = u < 0.16 ? 'spray-move' : u < 0.26 ? 'spray-shake' : 'spray-paint';
            directorState.robotActionProgress = u;
            spraySweepMV.set(segP);
            for (let j = 0; j < eduBlockMVs.length; j++) {
              if (j < bIdx) {
                eduBlockMVs[j].set(1);
              } else if (j > bIdx) {
                eduBlockMVs[j].set(0);
              } else {
                eduBlockMVs[j].set(u < 0.42 ? 0 : easeOutCubic((u - 0.42) / 0.58));
              }
            }
          } else {
            const rawT = (p - 0.93) / 0.07;
            directorState.sprayTargetBlockId = null;
            directorState.sprayBlockLocalP = 0;
            eduRevealMV.set(1);
            eduBlockMVs.forEach((mv) => mv.set(1));
            directorState.suitcaseOpen = false;
            if (rawT >= 0.55 && !snapClose) {
              snapClose = true;
              directorState.snapPulse += 1;
              directorState.suitcaseVisible = false;
            }
            directorState.robotPose = rawT < 0.5 ? 'suitcase-swap' : 'snap-magic';
            directorState.robotActionProgress = rawT;
          }
        },
        () => {
          directorState.suitcaseVisible = false;
          directorState.suitcaseOpen = false;
          directorState.sprayTargetBlockId = null;
          directorState.sprayBlockLocalP = 0;
          toolkitRevealMV.set(0);
          toolkitBlockMVs.forEach((mv) => mv.set(0));
          eduRevealMV.set(1);
          eduBlockMVs.forEach((mv) => mv.set(1));
          spraySweepMV.set(0);
          scrollInstant(Math.round(directorState.aboutRunwayPx));
          directorState.isChoreographyActive = false;
          setStagePhase('education-active');
          startAsyncReturn('edu-enter', 320, 880);
        }
      );
    };

    // 13. Education -> Toolkit reverse: clean fade out back to Toolkit
    const startAutoEduToToolkit = () => {
      directorState.isChoreographyActive = true;
      setStagePhase('auto-edu-to-toolkit');
      scrollInstant(Math.round(directorState.aboutRunwayPx));
      directorState.robotPose = 'home';

      runTimeline(
        1450,
        (p) => {
          if (p < 0.5) {
            const rem = 1 - easeInOutCubic(p / 0.5);
            eduRevealMV.set(rem);
            eduBlockMVs.forEach((mv) => mv.set(rem));
            toolkitRevealMV.set(0);
            toolkitBlockMVs.forEach((mv) => mv.set(0));
          } else {
            const rev = easeOutCubic((p - 0.5) / 0.5);
            eduRevealMV.set(0);
            eduBlockMVs.forEach((mv) => mv.set(0));
            toolkitRevealMV.set(rev);
            toolkitBlockMVs.forEach((mv) => mv.set(rev));
          }
        },
        () => {
          eduRevealMV.set(0);
          eduBlockMVs.forEach((mv) => mv.set(0));
          toolkitRevealMV.set(1);
          toolkitBlockMVs.forEach((mv) => mv.set(1));
          scrollInstant(Math.round(directorState.aboutRunwayPx));
          directorState.isChoreographyActive = false;
          directorState.robotPose = 'home';
          setStagePhase('toolkit-active');
        }
      );
    };

    // 14. Education -> Connect: robot follows a calm curved scenic road while Connect fades in -> hides behind #contact-message-box
    const startAutoEduToContact = () => {
      directorState.isChoreographyActive = true;
      setStagePhase('auto-edu-to-contact');
      scrollInstant(Math.round(directorState.aboutRunwayPx));
      contactRevealMV.set(0);

      runTimeline(
        5000,
        (p) => {
          if (p < 0.26) {
            const rem = 1 - easeInOutCubic(p / 0.26);
            eduRevealMV.set(rem);
            eduBlockMVs.forEach((mv) => mv.set(rem));
          } else {
            eduRevealMV.set(0);
            eduBlockMVs.forEach((mv) => mv.set(0));
          }
          if (p > 0.24) {
            contactRevealMV.set(easeOutCubic(clamp01((p - 0.24) / 0.64)));
          }
          directorState.robotPose = 'scenic-road';
          directorState.robotActionProgress = p;
        },
        () => {
          eduRevealMV.set(0);
          eduBlockMVs.forEach((mv) => mv.set(0));
          contactRevealMV.set(1);
          scrollInstant(Math.round(directorState.aboutRunwayPx));
          directorState.isChoreographyActive = false;
          directorState.robotPose = 'contact-peekaboo';
          setStagePhase('contact-active');
        }
      );
    };

    // 15. Connect -> Education: Connect fades out, mascot flies back to header perch
    const startAutoContactToEdu = () => {
      directorState.isChoreographyActive = true;
      setStagePhase('auto-contact-to-edu');
      scrollInstant(Math.round(directorState.aboutRunwayPx));
      eduRevealMV.set(0);
      eduBlockMVs.forEach((mv) => mv.set(0));

      runTimeline(
        2100,
        (p) => {
          if (p < 0.55) {
            contactRevealMV.set(1 - easeInOutCubic(p / 0.55));
          } else {
            contactRevealMV.set(0);
          }
          if (p > 0.45) {
            const rev = easeOutCubic((p - 0.45) / 0.55);
            eduRevealMV.set(rev);
            eduBlockMVs.forEach((mv) => mv.set(rev));
          }
          directorState.robotPose = 'fly-home';
          directorState.robotActionProgress = p;
        },
        () => {
          contactRevealMV.set(0);
          eduRevealMV.set(1);
          eduBlockMVs.forEach((mv) => mv.set(1));
          scrollInstant(Math.round(directorState.aboutRunwayPx));
          directorState.isChoreographyActive = false;
          directorState.robotPose = 'home';
          setStagePhase('education-active');
        }
      );
    };

    // If mascot is in a playful idle posture (sit, sleep, pushup, yoga, stretch), stand upright cleanly before departing
    const launchWithStandUpCheck = (startAction: () => void) => {
      if (directorState.robotPose === 'home' && directorState.robotIdleActivity !== 'stand') {
        cancelActiveDirectorAnimations();
        resetIntent();
        directorState.isChoreographyActive = true;
        directorState.robotPose = 'stand-up-ready';
        directorState.robotActionProgress = 0;
        directorState.robotIdleActivity = 'stand';
        notifyDirectorListeners();
        const start = performance.now();
        const standStep = (now: number) => {
          const t = clamp01((now - start) / 440);
          directorState.robotActionProgress = t;
          notifyDirectorListeners();
          if (t < 1) {
            directorState.runRafId = requestAnimationFrame(standStep);
          } else {
            directorState.runRafId = null;
            startAction();
          }
        };
        directorState.runRafId = requestAnimationFrame(standStep);
        return;
      }
      startAction();
    };

    const handleDirection = (dirY: number, dirX: number, isTouch = false) => {
      if (!preloaderDone) return false;
      if (document.body.style.overflow === 'hidden' || document.querySelector('[role="dialog"]')) {
        return false;
      }
      if (isAutoTransitionPhase(directorState.phase)) return true;

      // Cooldown prevents trackpad inertial tail from chaining consecutive transitions
      if (performance.now() - lastPhaseSettleRef.current < 260) {
        return (
          directorState.phase === 'hero-idle' ||
          directorState.phase === 'hero-robot-ready' ||
          directorState.phase === 'about-active' ||
          directorState.phase === 'projects-active' ||
          directorState.phase === 'experience-active' ||
          directorState.phase === 'research-active' ||
          directorState.phase === 'toolkit-active' ||
          directorState.phase === 'education-active' ||
          directorState.phase === 'contact-active'
        );
      }

      const confirmTrigger = (dir: 1 | -1, delta: number) =>
        isTouch ? true : registerScrollIntent(dir, Math.max(Math.abs(delta), 35));

      const phase = directorState.phase;
      const y = window.scrollY;
      const runway = directorState.aboutRunwayPx;

      if (phase === 'hero-idle') {
        if (dirY > 3 && confirmTrigger(1, dirY)) {
          launchWithStandUpCheck(startAutoDescend);
        }
        return true;
      }

      if (phase === 'hero-robot-ready') {
        if (dirY > 3 && confirmTrigger(1, dirY)) {
          startAutoLiftUp();
        }
        return true;
      }

      if (phase === 'about-active') {
        if (dirX > 26 && confirmTrigger(1, dirX)) {
          launchWithStandUpCheck(startAutoPeelLeft);
          return true;
        }
        if (dirY > 3) {
          if (confirmTrigger(1, dirY)) launchWithStandUpCheck(startAutoPeelLeft);
          return true;
        }
        if (dirY < -3) {
          if (confirmTrigger(-1, dirY)) launchWithStandUpCheck(startAutoPushDown);
          return true;
        }
        return true;
      }

      if (phase === 'projects-active') {
        if (runway > 0 && y <= runway + 24) {
          if (dirX < -26 && confirmTrigger(-1, dirX)) {
            launchWithStandUpCheck(startAutoUnpeelRight);
            return true;
          }
          if (dirY < -3) {
            if (confirmTrigger(-1, dirY)) launchWithStandUpCheck(startAutoUnpeelRight);
            return true;
          }
          if (dirY > 3) {
            if (confirmTrigger(1, dirY)) launchWithStandUpCheck(startAutoProjectsToExp);
            return true;
          }
        }
        return false;
      }

      if (phase === 'experience-active') {
        if (runway > 0 && y <= runway + 24) {
          if (dirY < -3) {
            if (confirmTrigger(-1, dirY)) startAutoExpToProjects();
            return true;
          }
          if (dirY > 3) {
            if (confirmTrigger(1, dirY)) startAutoExpToResearch();
            return true;
          }
        }
        return false;
      }

      if (phase === 'research-active') {
        if (dirY < -3 && runway > 0 && y <= runway + 24) {
          if (confirmTrigger(-1, dirY)) startAutoResearchToExp();
          return true;
        }
        if (dirY > 3) {
          if (confirmTrigger(1, dirY)) launchWithStandUpCheck(startAutoResearchToToolkit);
          return true;
        }
        return false;
      }

      if (phase === 'toolkit-active') {
        if (dirY < -3) {
          if (confirmTrigger(-1, dirY)) startAutoToolkitToResearch();
          return true;
        }
        if (dirY > 3) {
          if (confirmTrigger(1, dirY)) launchWithStandUpCheck(startAutoToolkitToEdu);
          return true;
        }
        return false;
      }

      if (phase === 'education-active') {
        if (dirY < -3) {
          if (confirmTrigger(-1, dirY)) startAutoEduToToolkit();
          return true;
        }
        if (dirY > 3) {
          if (confirmTrigger(1, dirY)) launchWithStandUpCheck(startAutoEduToContact);
          return true;
        }
        return false;
      }

      if (phase === 'contact-active') {
        if (dirY < -3) {
          if (confirmTrigger(-1, dirY)) startAutoContactToEdu();
          return true;
        }
        return true;
      }

      return false;
    };

    const onWheel = (e: WheelEvent) => {
      const intercepted = handleDirection(e.deltaY, e.deltaX, false);
      if (intercepted) {
        e.preventDefault();
      }
    };

    let touchStartY = 0;
    let touchStartX = 0;
    let touchHandled = false;
    let touchTarget: HTMLElement | null = null;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      touchStartY = e.touches[0].clientY;
      touchStartX = e.touches[0].clientX;
      touchTarget = e.target as HTMLElement | null;
      touchHandled = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (touchHandled || e.touches.length !== 1) return;
      const dy = touchStartY - e.touches[0].clientY;
      const dx = touchStartX - e.touches[0].clientX;
      if (Math.abs(dy) < 46 && Math.abs(dx) < 46) return;

      // Let horizontal swipes inside ProjectCarousel browse slides naturally
      if (touchTarget?.closest('[data-project-carousel]') && Math.abs(dx) > Math.abs(dy) * 1.1) {
        return;
      }

      // Let inner scrollable content scroll to its top/bottom edge on compact phones before triggering stage transition
      const scrollBox = touchTarget?.closest('[data-stage-scroll]') as HTMLElement | null;
      if (scrollBox && scrollBox.scrollHeight > scrollBox.clientHeight + 6) {
        if (dy > 0 && scrollBox.scrollTop + scrollBox.clientHeight < scrollBox.scrollHeight - 8) {
          return;
        }
        if (dy < 0 && scrollBox.scrollTop > 8) {
          return;
        }
      }

      const intercepted = handleDirection(dy, Math.abs(dx) > Math.abs(dy) * 1.25 ? dx : 0, true);
      if (intercepted) {
        touchHandled = true;
        if (e.cancelable) e.preventDefault();
      }
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false });

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      cancelActiveDirectorAnimations();
      directorState.isChoreographyActive = false;
    };
  }, [preloaderDone, aboutProgress]);

  return (
    <div id="hero-lift-runway" ref={runwayRef} className="relative h-[210vh] overscroll-none">
      <div
        id="about"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0"
      />
      <div
        id="work"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0"
        style={{ top: '52%' }}
      />
      <div
        id="experience"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0"
        style={{ top: '54%' }}
      />
      <div
        id="research"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0"
        style={{ top: '56%' }}
      />
      <div
        id="toolkit"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0"
        style={{ top: '58%' }}
      />
      <div
        id="education"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0"
        style={{ top: '60%' }}
      />
      <div
        id="contact"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0"
        style={{ top: '62%' }}
      />

      <div className="sticky top-0 h-[100svh] w-full overflow-hidden">
        {/* Layer 1: Hero Stage */}
        <motion.div
          style={{ scale: heroScale, opacity: heroFadeMV }}
          className={`relative z-10 flex h-full flex-col justify-between pt-24 pb-8 ${activeStage === 'hero' ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
        >
          <HeroStageContent motionEnabled={true} preloaderDone={preloaderDone} />
        </motion.div>

        {/* Layer 0: Projects Revealed Only After About Clears Left Over Watery Canvas */}
        <motion.div
          id="projects-reveal-layer"
          style={{ opacity: projectsFadeMV, x: projectsX, y: projectsY }}
          className={`absolute inset-0 z-[15] flex items-center ${activeStage === 'work' ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
        >
          <SelectedWork embedded />
        </motion.div>

        {/* Layer 0B: Experience Stage Revealed After Projects Scrolls Off Upward */}
        <motion.div
          id="experience-reveal-layer"
          className={`absolute inset-0 z-[16] flex items-center ${activeStage === 'experience' ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
        >
          <Experience
            embedded
            revealProgress={expRevealMV}
            exitProgress={expExitMV}
          />
        </motion.div>

        {/* Layer 0C: Toolkit Stage (Summoned Suitcase & Magic Spray Paint) */}
        <motion.div
          id="toolkit-stage-layer"
          className={`absolute inset-0 z-[17] flex items-center ${activeStage === 'toolkit' ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
        >
          <Toolkit embedded revealProgress={toolkitRevealMV} />
        </motion.div>

        {/* Shared Interactive Moonwalk Divider Line & Experience Mascot Perch Rail */}
        <motion.div
          aria-hidden="true"
          style={{ top: expLineTop, opacity: expLineOpMV }}
          className="pointer-events-none absolute inset-x-0 z-[18]"
        >
          <div className="monograph-container">
            <div
              id="exp-moonwalk-line"
              className="h-[1px] w-full bg-gradient-to-r from-accent/80 via-border to-transparent shadow-[0_0_10px_rgba(43,217,254,0.35)]"
            />
          </div>
        </motion.div>

        {/* Layer 0D: Education & Certifications Stage */}
        <motion.div
          id="education-stage-layer"
          className={`absolute inset-0 z-[18] flex items-center ${activeStage === 'education' ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
        >
          <Education embedded revealProgress={eduRevealMV} />
        </motion.div>

        {/* Layer 1C: Heavy Sliding Research & Publications Box (Pulled & Turbo-Pushed from Left) */}
        <motion.div
          id="research-stage-sheet"
          style={{ x: researchX }}
          className={`absolute inset-0 z-[19] flex items-center border-r border-border/80 bg-bg/96 backdrop-blur-md shadow-[24px_0_64px_rgba(0,0,0,0.65)] ${activeStage === 'research' ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
        >
          <motion.div
            id="research-right-lip"
            aria-hidden="true"
            style={{ opacity: researchLipOpMV }}
            className="pointer-events-none absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2 h-16 w-[3px] rounded-full bg-accent/85 shadow-[0_0_14px_rgba(43,217,254,0.7)]"
          />

          <Research
            embedded
            revealProgress={researchRevealMV}
          />
        </motion.div>

        {/* Layer 2: Dark/Themed About Sheet */}
        <motion.div
          id="about-lift-sheet"
          style={{ y: sheetY, x: sheetX }}
          className={`absolute inset-0 z-20 flex items-center border-t border-r border-border/80 bg-bg/96 backdrop-blur-md shadow-[0_-20px_60px_rgba(0,0,0,0.65),20px_0_60px_rgba(0,0,0,0.7)] ${activeStage === 'about' ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
        >
          <div
            id="about-lift-lip"
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 h-[3px] w-12 rounded-full bg-accent/85 shadow-[0_0_12px_rgba(43,217,254,0.65)]"
          />

          <motion.div
            id="about-peel-lip"
            aria-hidden="true"
            style={{ opacity: peelLipOpMV }}
            className="pointer-events-none absolute right-0 top-1/2 translate-x-1/2 -translate-y-1/2 h-14 w-[3px] rounded-full bg-accent/85 shadow-[0_0_12px_rgba(43,217,254,0.65)]"
          />

          <div
            data-stage-scroll
            className="monograph-container w-full max-h-[100svh] overflow-y-auto overscroll-contain py-6 pt-20 lg:overflow-visible lg:py-12 lg:pt-20"
          >
            <motion.div style={{ opacity: aboutRevealOpacity }}>
              <AboutGridContent
                words={words}
                progress={aboutTextMV}
                portraitOverride={portraitOverrideMV}
                motionEnabled={true}
                isDark={isDark}
              />
            </motion.div>
          </div>
        </motion.div>

        {/* Layer 2B: Connect & Footer Stage (Transparent background so robot peeks from behind #contact-message-box at z-[9]) */}
        <motion.div
          id="contact-stage-layer"
          className={`absolute inset-0 z-[21] flex items-stretch ${activeStage === 'contact' ? 'pointer-events-auto' : 'pointer-events-none'
            }`}
        >
          <Contact embedded revealProgress={contactRevealMV} />
        </motion.div>
      </div>
    </div>
  );
}

function StackedHeroAndAbout({
  motionEnabled,
  preloaderDone,
  isDark,
  words,
}: {
  motionEnabled: boolean;
  preloaderDone: boolean;
  isDark: boolean;
  words: string[];
}) {
  const heroStageRef = useRef<HTMLDivElement | null>(null);
  const mobileAboutRef = useRef<HTMLDivElement | null>(null);

  const { scrollYProgress: heroScroll } = useScroll({
    target: heroStageRef,
    offset: ['start start', 'end start'],
  });
  const heroScale = useTransform(heroScroll, [0, 1], [1, 0.95]);
  const heroOpacity = useTransform(heroScroll, [0, 0.85], [1, 0.12]);

  const { scrollYProgress: aboutProgress } = useScroll({
    target: mobileAboutRef,
    offset: ['start 85%', 'end end'],
  });
  const aboutRevealOpacity = useTransform(aboutProgress, [0, 0.12], [0.45, 1]);

  return (
    <>
      <section id="identity" className="relative z-10 overflow-x-clip">
        <motion.div
          ref={heroStageRef}
          style={motionEnabled ? { scale: heroScale, opacity: heroOpacity } : undefined}
          className="relative flex min-h-[100svh] flex-col justify-between pt-24 pb-8"
        >
          <HeroStageContent motionEnabled={motionEnabled} preloaderDone={preloaderDone} />
        </motion.div>

        <div
          id="about"
          ref={mobileAboutRef}
          className="relative border-t border-border/80 bg-[#030712]/96 scroll-mt-16"
        >
          <div className="monograph-container py-16">
            <motion.div style={motionEnabled ? { opacity: aboutRevealOpacity } : undefined}>
              <AboutGridContent
                words={words}
                progress={aboutProgress}
                motionEnabled={motionEnabled}
                isDark={isDark}
              />
            </motion.div>
          </div>
        </div>
      </section>

      <SelectedWork />
      <Experience />
      <Research />
      <Toolkit />
      <Education />
      <Contact />
      <Footer />
    </>
  );
}

export function HeroScene() {
  const { motionEnabled, preloaderDone } = useActiveScene();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const words = profile.manifesto.split(' ');
  const usePinnedLift = motionEnabled;

  useEffect(() => {
    if (!usePinnedLift) {
      snapDirectorForChapter('identity');
    }
  }, [usePinnedLift]);

  if (usePinnedLift) {
    return (
      <section id="identity" className="relative z-10 overflow-x-clip">
        <PinnedHeroAndAbout preloaderDone={preloaderDone} isDark={isDark} words={words} />
      </section>
    );
  }

  return (
    <StackedHeroAndAbout
      motionEnabled={motionEnabled}
      preloaderDone={preloaderDone}
      isDark={isDark}
      words={words}
    />
  );
}
