import { Moon, Sun } from 'lucide-react';
import { motion } from 'framer-motion';
import { useTheme } from '@/hooks/useTheme';
import { useActiveScene } from '@/hooks/useActiveScene';

// Bottom-right floating tactile pill switch (Ref 6)
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const { motionEnabled } = useActiveScene();
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      data-cursor={isDark ? 'LIGHT' : 'DARK'}
      className="fixed bottom-5 right-5 z-40 inline-flex h-10 w-[72px] items-center rounded-full border border-border bg-card/85 p-1 shadow-xl backdrop-blur-md transition-colors hover:border-accent"
    >
      <motion.span
        layout
        transition={
          motionEnabled ? { type: 'spring', stiffness: 420, damping: 28 } : { duration: 0 }
        }
        className={`flex h-7 w-7 items-center justify-center rounded-full bg-fg text-bg shadow-sm ${
          isDark ? 'ml-auto' : 'mr-auto'
        }`}
      >
        {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
      </motion.span>
    </button>
  );
}
