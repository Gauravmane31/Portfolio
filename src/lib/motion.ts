import type { Variants } from 'framer-motion';

// Reduced motion is handled globally by <MotionConfig reducedMotion="user"> (see Providers):
// transform animations are dropped, opacity fades remain.
export const fadeIn: Variants = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: 0.6 } } };
export const slideUp: Variants = {
  hidden: { opacity: 0, y: 32 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
};
export const stagger = (gap = 0.1, delay = 0): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
});
export const viewportOnce = { once: true, margin: '-80px' } as const;
