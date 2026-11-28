import { motion, useMotionValue, useTransform, type MotionValue } from 'framer-motion';
import { FolioChapter } from '@/components/layout/FolioChapter';
import { Footer } from '@/components/layout/Footer';
import { ContactComposer } from '@/components/interactive/ContactComposer';
import { useActiveScene } from '@/hooks/useActiveScene';

export function Contact({
  embedded = false,
  revealProgress,
}: {
  embedded?: boolean;
  revealProgress?: MotionValue<number>;
}) {
  const { motionEnabled } = useActiveScene();
  const fallback = useMotionValue(1);
  const rMV = revealProgress ?? fallback;
  const stageOp = useTransform(rMV, [0, 0.85], [0, 1]);
  const stageY = useTransform(rMV, [0, 1], [28, 0]);

  if (embedded) {
    return (
      <motion.div
        data-stage-scroll
        style={motionEnabled ? { opacity: stageOp, y: stageY } : undefined}
        className="flex h-full w-full flex-col justify-between pt-16 sm:pt-20 overflow-y-auto overscroll-contain lg:overflow-visible"
      >
        <div className="monograph-container my-auto py-4">
          <div className="mb-6 border-b border-border pb-3">
            <span className="font-mono text-xs font-medium uppercase tracking-[0.2em] text-accent">
              06 / CHAPTER
            </span>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-fg sm:text-4xl lg:text-5xl">
              Connect
            </h2>
          </div>

          <ContactComposer />
        </div>

        <Footer />
      </motion.div>
    );
  }

  return (
    <FolioChapter id="contact" chapterNumber="06" chapterTitle="Connect" className="border-b-0">
      <ContactComposer />
    </FolioChapter>
  );
}
