import { MotionConfig } from 'framer-motion';
import { ThemeProvider } from '@/hooks/useTheme';
import { ActiveSceneProvider } from '@/hooks/useActiveScene';
import { Preloader } from '@/components/preloader/Preloader';
import { LatticeFieldCanvas } from '@/components/canvas/LatticeFieldCanvas';
import { ParticleRibbon } from '@/components/canvas/ParticleRibbon';
import { CursorReticle } from '@/components/canvas/CursorReticle';
import { Navbar } from '@/components/layout/Navbar';
import { HeroRobotCompanion } from '@/components/interactive/HeroRobotCompanion';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { HeroScene } from '@/components/hero/HeroScene';

export function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ThemeProvider>
        <ActiveSceneProvider>
          <div className="relative min-h-screen w-full overflow-x-clip bg-bg text-fg">
            <Preloader />
            <LatticeFieldCanvas />
            <ParticleRibbon />
            <CursorReticle />
            <Navbar />
            <HeroRobotCompanion />
            <ThemeToggle />
            <main id="main-content" className="relative z-10">
              <HeroScene />
            </main>
          </div>
        </ActiveSceneProvider>
      </ThemeProvider>
    </MotionConfig>
  );
}

export default App;
