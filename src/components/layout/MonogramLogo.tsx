import { motion, useReducedMotion } from 'framer-motion';

export function MonogramLogo({ size = 34 }: { size?: number }) {
  const prefersReduced = useReducedMotion();

  return (
    <span className="group inline-flex items-center gap-3 select-none">
      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 44 40"
        fill="none"
        aria-hidden="true"
        className="shrink-0 overflow-visible"
        whileHover={prefersReduced ? undefined : { scale: 1.06 }}
        transition={{ type: 'spring', stiffness: 400, damping: 24 }}
      >
        {/* Architectural double-J geometric mark with chamfered terminals */}
        <path
          d="M15 6V24.5L9.5 30H5M26 6V27L19 34H13.5"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="square"
          className="text-fg transition-colors duration-200 group-hover:text-accent"
        />
        <path
          d="M11 6H19M22 6H32"
          stroke="hsl(var(--accent))"
          strokeWidth="2.8"
          strokeLinecap="square"
        />
        <polygon
          points="35,25.5 39.5,30 35,34.5 30.5,30"
          fill="hsl(var(--accent))"
          className="transition-transform duration-300 origin-center group-hover:rotate-45"
        />
      </motion.svg>
      <span className="hidden sm:inline-block font-display text-sm font-semibold uppercase tracking-[0.14em] text-fg whitespace-nowrap">
        Jifith <span className="font-serif-italic text-lg normal-case tracking-normal text-accent">Joseph</span>
      </span>
    </span>
  );
}
