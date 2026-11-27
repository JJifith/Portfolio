// Bespoke geometric "J" monogram with chamfered top bar, negative-space wedge notch, and curved hook

export const J_CROWN_PATH = 'M13 11 H51 L44.5 19.5 H19.5 L13 11 Z';
export const J_WEDGE_PATH = 'M12 22.5 H24 L17.5 30 H12 V22.5 Z';
export const J_HOOK_PATH =
  'M35.5 22.5 H44.5 V37.5 C44.5 48.5 36.2 54.5 24 54.5 C16.6 54.5 11.4 51.2 9 46.2 L16.6 41.2 C18.3 44.3 21.1 46.2 24.8 46.2 C31.2 46.2 35.5 42.4 35.5 36.5 V22.5 Z';

export function BrandLogo({
  size = 36,
  svgClassName,
}: {
  size?: number;
  svgClassName?: string;
}) {
  return (
    <span className="group inline-flex items-center gap-3 select-none">
      <svg
        width={svgClassName ? undefined : size}
        height={svgClassName ? undefined : size}
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={`shrink-0 transition-transform duration-300 group-hover:scale-105 ${svgClassName ?? ''}`}
      >
        <path d={J_CROWN_PATH} className="fill-fg transition-colors duration-200" />
        <path d={J_WEDGE_PATH} className="fill-accent transition-colors duration-200" />
        <path d={J_HOOK_PATH} className="fill-fg transition-colors duration-200" />
      </svg>
    </span>
  );
}
