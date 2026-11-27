import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { J_CROWN_PATH, J_HOOK_PATH, J_WEDGE_PATH } from '@/components/layout/BrandLogo';
import { useActiveScene } from '@/hooks/useActiveScene';

export function Preloader() {
  const { motionEnabled, preloaderDone, setPreloaderDone } = useActiveScene();
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const markWrapRef = useRef<HTMLDivElement | null>(null);
  const strokeGroupRef = useRef<SVGGElement | null>(null);
  const fillGroupRef = useRef<SVGGElement | null>(null);
  const [percent, setPercent] = useState(0);

  useEffect(() => {
    if (!motionEnabled || preloaderDone) {
      setPreloaderDone(true);
      return;
    }

    const strokePaths = strokeGroupRef.current?.querySelectorAll('path');
    const fillGroup = fillGroupRef.current;
    const markWrap = markWrapRef.current;
    const overlay = overlayRef.current;
    if (!strokePaths || !fillGroup || !markWrap || !overlay) {
      setPreloaderDone(true);
      return;
    }

    strokePaths.forEach((path) => {
      const len = path.getTotalLength();
      path.style.strokeDasharray = `${len}`;
      path.style.strokeDashoffset = `${len}`;
    });
    gsap.set(fillGroup, { opacity: 0 });

    const counter = { value: 0 };
    const tl = gsap.timeline({
      onComplete: () => {
        setPreloaderDone(true);
      },
    });

    // Stage 1: Stroke-draw outline of custom J mark with glowing cyan stroke (~1.0s)
    tl.to(
      strokePaths,
      {
        strokeDashoffset: 0,
        duration: 1.0,
        stagger: 0.1,
        ease: 'power2.inOut',
      },
      0
    ).to(
      counter,
      {
        value: 100,
        duration: 1.05,
        ease: 'power2.out',
        onUpdate: () => setPercent(Math.round(counter.value)),
      },
      0
    );

    // Stage 2: Cross-fade outline to solid white geometric mark + short beat
    tl.to(fillGroup, { opacity: 1, duration: 0.3, ease: 'power2.out' }, 0.92)
      .to(strokePaths, { opacity: 0, duration: 0.25, ease: 'power1.out' }, 0.98)
      .to({}, { duration: 0.12 });

    // Stage 3: Cinematic FLIP flight straight into the left-side Hero "#hero-j-anchor" (or navbar fallback)
    tl.add(() => {
      const heroTarget = document.getElementById('hero-j-anchor');
      const heroRect = heroTarget?.getBoundingClientRect();
      const target =
        heroTarget && heroRect && heroRect.width > 0
          ? heroTarget
          : document.getElementById('nav-logo-anchor');
      if (!target || !markWrap) return;

      const from = markWrap.getBoundingClientRect();
      const to = target.getBoundingClientRect();
      const dx = to.left + to.width / 2 - (from.left + from.width / 2);
      const dy = to.top + to.height / 2 - (from.top + from.height / 2);
      const scale = Math.max(to.width / Math.max(from.width, 1), 0.3);

      gsap.to(markWrap, {
        x: dx,
        y: dy,
        scale,
        duration: 0.65,
        ease: 'power3.inOut',
      });
    });

    tl.to(
      overlay,
      {
        opacity: 0,
        duration: 0.45,
        delay: 0.28,
        ease: 'power2.out',
      },
      '>-0.05'
    );

    return () => {
      tl.kill();
    };
  }, [motionEnabled, preloaderDone, setPreloaderDone]);

  if (preloaderDone) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#040814]"
    >
      <div
        ref={markWrapRef}
        className="relative flex h-28 w-28 items-center justify-center sm:h-32 sm:w-32"
      >
        <svg
          viewBox="0 0 64 64"
          className="h-full w-full overflow-visible"
          style={{ filter: 'drop-shadow(0 0 18px rgba(43, 217, 254, 0.38))' }}
        >
          <g ref={strokeGroupRef} fill="none" stroke="#2BD9FE" strokeWidth="1.5" strokeLinejoin="miter">
            <path d={J_CROWN_PATH} />
            <path d={J_WEDGE_PATH} />
            <path d={J_HOOK_PATH} />
          </g>

          <g ref={fillGroupRef}>
            <path d={J_CROWN_PATH} fill="#FFFFFF" />
            <path d={J_WEDGE_PATH} fill="#2BD9FE" />
            <path d={J_HOOK_PATH} fill="#FFFFFF" />
          </g>
        </svg>
      </div>

      <div className="pointer-events-none absolute bottom-10 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.26em] text-[#7D90A8] tabular">
        <span>Initializing</span>
        <span className="text-[#2BD9FE]">{String(percent).padStart(2, '0')}%</span>
      </div>
    </div>
  );
}
