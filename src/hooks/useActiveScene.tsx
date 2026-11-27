import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import Lenis from 'lenis';
import { featuredProjects } from '@/data/projects';
import type { ChapterId, ProjectEntry } from '@/types/portfolio';
import { useTheme } from '@/hooks/useTheme';
import {
  contactRevealMV,
  directorState,
  eduRevealMV,
  expRevealMV,
  projectsYMV,
  researchRevealMV,
  researchXMV,
  snapDirectorForChapter,
  toolkitRevealMV,
} from '@/lib/stageDirector';

interface ActiveSceneContextValue {
  activeChapter: ChapterId;
  setActiveChapter: (id: ChapterId) => void;
  jumpToChapter: (id: ChapterId) => void;
  activeProjectId: string;
  setActiveProjectId: (id: string) => void;
  activeProject: ProjectEntry;
  mitmAlertMode: boolean;
  setMitmAlertMode: (alert: boolean) => void;
  ntruClientCount: 3 | 5 | 10 | 20;
  setNtruClientCount: (count: 3 | 5 | 10 | 20) => void;
  motionEnabled: boolean;
  toggleMotion: () => void;
  preloaderDone: boolean;
  setPreloaderDone: (done: boolean) => void;
}

const ActiveSceneContext = createContext<ActiveSceneContextValue | null>(null);

const CHAPTER_ORDER: ChapterId[] = [
  'identity',
  'about',
  'work',
  'experience',
  'research',
  'toolkit',
  'education',
  'contact',
];

function getInitialMotion(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    const saved = localStorage.getItem('portfolio_motion');
    if (saved === 'off') return false;
  } catch {
    // ignore storage restriction
  }
  return true;
}

export function ActiveSceneProvider({ children }: { children: ReactNode }) {
  const { theme } = useTheme();
  const [activeChapter, setActiveChapter] = useState<ChapterId>('identity');
  const [activeProjectId, setActiveProjectId] = useState<string>(featuredProjects[0].id);
  const [mitmAlertMode, setMitmAlertMode] = useState(false);
  const [ntruClientCount, setNtruClientCount] = useState<3 | 5 | 10 | 20>(5);
  const [motionEnabled, setMotionEnabled] = useState<boolean>(getInitialMotion);
  const [preloaderDone, setPreloaderDone] = useState<boolean>(() => !getInitialMotion());

  const activeProject =
    featuredProjects.find((p) => p.id === activeProjectId) ?? featuredProjects[0];

  const toggleMotion = () => {
    setMotionEnabled((prev) => {
      const next = !prev;
      if (!next) setPreloaderDone(true);
      try {
        localStorage.setItem('portfolio_motion', next ? 'on' : 'off');
      } catch {
        // ignore
      }
      return next;
    });
  };

  // Smooth inertia scroll on desktop fine pointers when motion is enabled
  useEffect(() => {
    if (!motionEnabled) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const lenis = new Lenis({
      duration: 1.65,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.68,
      virtualScroll: () => {
        if (document.body.style.overflow === 'hidden') return false;
        if (document.querySelector('[role="dialog"]')) return false;
        if (directorState.isChoreographyActive) return false;
        if (window.innerWidth < 640) return true;
        if (
          directorState.phase === 'hero-idle' ||
          directorState.phase === 'hero-robot-ready' ||
          directorState.phase === 'about-active' ||
          directorState.phase === 'projects-active' ||
          directorState.phase === 'experience-active' ||
          directorState.phase === 'research-active' ||
          directorState.phase === 'toolkit-active' ||
          directorState.phase === 'education-active' ||
          directorState.phase === 'contact-active'
        ) {
          return false;
        }
        return true;
      },
      anchors: false,
      autoToggle: true,
      stopInertiaOnNavigate: true,
    });

    directorState.scrollToY = (y: number, immediate = false) => {
      lenis.scrollTo(y, { immediate });
    };

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      directorState.scrollToY = null;
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [motionEnabled]);

  const jumpToChapter = (chapter: ChapterId) => {
    const usePinned = motionEnabled && typeof window !== 'undefined' && window.innerWidth >= 640;

    if (!usePinned) {
      const target = document.getElementById(chapter);
      if (target) {
        target.scrollIntoView({ behavior: motionEnabled ? 'smooth' : 'auto' });
      }
      setActiveChapter(chapter);
      return;
    }

    snapDirectorForChapter(chapter);

    let targetY = 0;
    if (chapter === 'identity') {
      targetY = 0;
    } else if (chapter === 'about') {
      targetY = Math.round(directorState.aboutRunwayPx * 0.55);
    } else {
      targetY = Math.round(directorState.aboutRunwayPx);
    }

    if (directorState.scrollToY) {
      directorState.scrollToY(targetY, true);
    } else {
      window.scrollTo({ top: targetY, behavior: 'instant' as ScrollBehavior });
    }
    setActiveChapter(chapter);
  };

  // Intercept in-page chapter links (Hero CTA, brand logo, Navbar, footer links) so pinned stage snaps cleanly
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      const anchor = (e.target as HTMLElement | null)?.closest('a[href^="#"]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const hash = anchor.getAttribute('href')?.slice(1) as ChapterId | undefined;
      if (!hash || !CHAPTER_ORDER.includes(hash)) return;
      e.preventDefault();
      jumpToChapter(hash);
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  });

  // Deterministic chapter tracking driven by scrollY, bounding rects, and stage director state
  useEffect(() => {
    const computeActive = () => {
      const vh = window.innerHeight || 800;
      const triggerY = vh * 0.42;
      const usePinned = motionEnabled && window.innerWidth >= 640;

      if (usePinned) {
        const { phase, sheetY, sheetX } = directorState;
        if (phase === 'contact-active') {
          setActiveChapter('contact');
        } else if (phase === 'auto-edu-to-contact') {
          setActiveChapter(contactRevealMV.get() > 0.25 ? 'contact' : 'education');
        } else if (phase === 'auto-contact-to-edu') {
          setActiveChapter(eduRevealMV.get() > 0.25 ? 'education' : 'contact');
        } else if (phase === 'education-active') {
          setActiveChapter('education');
        } else if (phase === 'auto-toolkit-to-edu') {
          setActiveChapter(eduRevealMV.get() > 0.2 ? 'education' : 'toolkit');
        } else if (phase === 'auto-edu-to-toolkit') {
          setActiveChapter(toolkitRevealMV.get() > 0.2 ? 'toolkit' : 'education');
        } else if (phase === 'toolkit-active') {
          setActiveChapter('toolkit');
        } else if (phase === 'auto-research-to-toolkit') {
          setActiveChapter(toolkitRevealMV.get() > 0.2 ? 'toolkit' : 'research');
        } else if (phase === 'auto-toolkit-to-research') {
          setActiveChapter(researchRevealMV.get() > 0.2 ? 'research' : 'toolkit');
        } else if (phase === 'research-active') {
          setActiveChapter('research');
        } else if (phase === 'auto-exp-to-research') {
          setActiveChapter(researchRevealMV.get() > 0.2 ? 'research' : 'experience');
        } else if (phase === 'auto-research-to-exp') {
          setActiveChapter(researchXMV.get() < -55 ? 'experience' : 'research');
        } else if (phase === 'experience-active') {
          setActiveChapter('experience');
        } else if (phase === 'auto-projects-to-exp') {
          setActiveChapter(expRevealMV.get() > 0.2 ? 'experience' : 'work');
        } else if (phase === 'auto-exp-to-projects') {
          setActiveChapter(projectsYMV.get() > -50 ? 'work' : 'experience');
        } else if (phase === 'projects-active') {
          setActiveChapter('work');
        } else if (phase === 'about-active') {
          setActiveChapter('about');
        } else if (phase === 'auto-peel-left') {
          setActiveChapter(sheetX < -75 ? 'work' : 'about');
        } else if (phase === 'auto-unpeel-right') {
          setActiveChapter(sheetX > -55 ? 'about' : 'work');
        } else if (phase === 'auto-lift-up') {
          setActiveChapter(sheetY < 35 ? 'about' : 'identity');
        } else if (phase === 'auto-push-down') {
          setActiveChapter(sheetY > 45 ? 'identity' : 'about');
        } else {
          setActiveChapter('identity');
        }
        return;
      }

      const scrollBottom = window.scrollY + vh;
      const docHeight = document.documentElement.scrollHeight;
      if (docHeight > vh + 40 && scrollBottom >= docHeight - 24) {
        setActiveChapter('contact');
        return;
      }

      let active: ChapterId = 'identity';
      for (const id of CHAPTER_ORDER) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= triggerY) {
          active = id;
        }
      }
      setActiveChapter(active);
    };

    computeActive();
    directorState.listeners.add(computeActive);
    window.addEventListener('scroll', computeActive, { passive: true });
    window.addEventListener('resize', computeActive, { passive: true });

    return () => {
      directorState.listeners.delete(computeActive);
      window.removeEventListener('scroll', computeActive);
      window.removeEventListener('resize', computeActive);
    };
  }, [motionEnabled]);

  // Reset MitM alert override when switching away from QuantumChat
  useEffect(() => {
    if (activeProjectId !== 'quantumchat' && mitmAlertMode) {
      setMitmAlertMode(false);
    }
  }, [activeProjectId, mitmAlertMode]);

  // Apply dynamic environment CSS custom properties for active project scene
  useEffect(() => {
    const root = document.documentElement;
    const isDark = theme === 'dark';

    if (activeProjectId === 'quantumchat' && mitmAlertMode) {
      root.style.setProperty('--scene-accent', isDark ? '20 90% 56%' : '17 88% 42%');
      root.style.setProperty('--scene-wash', isDark ? '17 45% 12%' : '17 75% 95%');
      return;
    }

    const { sceneTheme } = activeProject;
    root.style.setProperty(
      '--scene-accent',
      isDark ? sceneTheme.accentDark : sceneTheme.accentLight
    );
    root.style.setProperty(
      '--scene-wash',
      isDark ? sceneTheme.washDark : sceneTheme.washLight
    );
  }, [activeProject, activeProjectId, mitmAlertMode, theme]);

  return (
    <ActiveSceneContext.Provider
      value={{
        activeChapter,
        setActiveChapter,
        jumpToChapter,
        activeProjectId,
        setActiveProjectId,
        activeProject,
        mitmAlertMode,
        setMitmAlertMode,
        ntruClientCount,
        setNtruClientCount,
        motionEnabled,
        toggleMotion,
        preloaderDone,
        setPreloaderDone,
      }}
    >
      {children}
    </ActiveSceneContext.Provider>
  );
}

export function useActiveScene() {
  const ctx = useContext(ActiveSceneContext);
  if (!ctx) throw new Error('useActiveScene must be used inside ActiveSceneProvider');
  return ctx;
}
