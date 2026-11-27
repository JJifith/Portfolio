import { useActiveScene } from '@/hooks/useActiveScene';

interface DepthPhotoProps {
  src: string;
  depthSrc?: string;
  alt: string;
  className?: string;
}

// Clean, distortion-free full-bleed right-anchored portrait with soft multi-edge blending in both Dark and Light themes
export function DepthPhoto({ src, alt, className = '' }: DepthPhotoProps) {
  const { preloaderDone } = useActiveScene();

  return (
    <div
      className={`relative h-full w-full overflow-hidden transition-opacity duration-1000 ${
        preloaderDone ? 'opacity-100' : 'opacity-0'
      } ${className}`}
    >
      {/* Subtle atmospheric glow behind subject shoulders */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[8%] top-[18%] h-[58%] w-[36%] rounded-full bg-accent/15 blur-3xl dark:bg-accent/20"
      />

      {/* Razor-sharp photographic subject (zero warping on hover) */}
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="h-full w-full object-cover object-[86%_18%] sm:object-[78%_22%] contrast-[1.06] brightness-95 dark:brightness-90 dark:contrast-[1.08]"
        style={{
          WebkitMaskImage:
            'linear-gradient(to right, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.42) 38%, rgba(0,0,0,0.96) 62%, #000 100%)',
          maskImage:
            'linear-gradient(to right, rgba(0,0,0,0.06) 0%, rgba(0,0,0,0.42) 38%, rgba(0,0,0,0.96) 62%, #000 100%)',
        }}
      />

      {/* Soft top & bottom fade so there are zero rectangular seams */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-bg to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-bg via-bg/55 to-transparent"
      />
    </div>
  );
}
