'use client';
import { motion } from 'framer-motion';
import { slideUp, stagger, viewportOnce } from '@/lib/motion';

const SECTION_ATMOSPHERE: Record<string, string> = {
  about: 'radial-gradient(60% 45% at 12% 18%, rgba(84,223,242,0.045), transparent 70%)',
  skills: 'radial-gradient(55% 45% at 88% 22%, rgba(84,229,208,0.04), transparent 70%)',
  projects: 'radial-gradient(60% 40% at 50% 10%, rgba(84,223,242,0.04), transparent 72%)',
  experience: 'radial-gradient(50% 50% at 18% 70%, rgba(155,140,255,0.045), transparent 70%)',
  education: 'radial-gradient(55% 45% at 85% 30%, rgba(84,223,242,0.035), transparent 70%)',
  achievements: 'radial-gradient(55% 45% at 20% 25%, rgba(84,229,208,0.04), transparent 70%)',
  leadership: 'radial-gradient(55% 45% at 80% 60%, rgba(155,140,255,0.045), transparent 70%)',
  gallery: 'radial-gradient(60% 45% at 22% 35%, rgba(84,229,208,0.04), transparent 70%)',
  testimonials: 'radial-gradient(60% 50% at 50% 40%, rgba(84,223,242,0.035), transparent 70%)',
  contact: 'radial-gradient(60% 50% at 50% 75%, rgba(155,140,255,0.05), transparent 72%)',
};

type Props = { id: string; eyebrow: string; title: string; intro?: string; children: React.ReactNode };

export default function Section({ id, eyebrow, title, intro, children }: Props) {
  const atmosphere = SECTION_ATMOSPHERE[id];
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="relative scroll-mt-16 px-4 py-16 sm:px-8 sm:py-24 lg:py-28 2xl:py-32"
      style={atmosphere ? { backgroundImage: atmosphere } : undefined}
    >
      <div className="section-rule absolute inset-x-4 top-0 sm:inset-x-8" aria-hidden />
      <div className="liquid-separator bottom-0" aria-hidden />
      <motion.div
        className="mx-auto w-full max-w-6xl 2xl:max-w-7xl"
        variants={stagger(0.12)}
        initial="hidden"
        whileInView="show"
        viewport={viewportOnce}
      >
        <motion.header variants={slideUp} className="mb-8 max-w-2xl sm:mb-12">
          <p className="eyebrow">{eyebrow}</p>
          <h2
            id={`${id}-title`}
            className="mt-3 text-[clamp(1.65rem,3.6vw,2.65rem)] font-semibold leading-tight tracking-tight"
          >
            {title}
          </h2>
          {intro && <p className="mt-3 text-[clamp(0.95rem,1.4vw,1.08rem)] leading-relaxed text-muted sm:mt-4">{intro}</p>}
        </motion.header>
        <motion.div variants={slideUp} className="min-w-0">
          {children}
        </motion.div>
      </motion.div>
    </section>
  );
}
