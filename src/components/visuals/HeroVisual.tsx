'use client';

import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import { useEffect } from 'react';

export default function HeroVisual() {
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 110, damping: 24 });
  const sy = useSpring(py, { stiffness: 110, damping: 24 });
  const rotateX = useTransform(sy, [-0.5, 0.5], [8, -8]);
  const rotateY = useTransform(sx, [-0.5, 0.5], [-8, 8]);

  useEffect(() => {
    if (reduce || !window.matchMedia('(pointer: fine)').matches) return;
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return;
      px.set(event.clientX / window.innerWidth - 0.5);
      py.set(event.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [px, py, reduce]);

  return (
    <motion.div
      aria-hidden
      style={reduce ? undefined : { rotateX, rotateY, transformPerspective: 900 }}
      className="relative mx-auto aspect-square w-full max-w-[280px] overflow-hidden sm:max-w-[380px] md:max-w-[430px] lg:max-w-[560px] xl:max-w-[630px] 2xl:max-w-[660px]"
    >
      <div className="absolute inset-[12%] rounded-full border border-cyan/15" />
      <motion.div
        className="absolute inset-[18%] rounded-full border border-dashed border-violet/35"
        animate={reduce ? undefined : { rotate: 360 }}
        transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
      />
      <motion.div
        className="absolute inset-[28%] rotate-45 overflow-hidden rounded-[24%] border border-cyan/50 bg-cyan/[0.025] shadow-[0_0_70px_-20px_rgba(85,217,245,.5)]"
        animate={reduce ? undefined : { rotate: [45, 55, 45], scale: [1, 1.03, 1] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
      >
        <div className="absolute inset-[18%] border border-violet/35" />
        <div className="absolute left-1/2 top-1/2 h-px w-[120%] -translate-x-1/2 bg-gradient-to-r from-transparent via-cyan/60 to-transparent" />
        <div className="absolute left-1/2 top-1/2 h-[120%] w-px -translate-y-1/2 bg-gradient-to-b from-transparent via-violet/60 to-transparent" />
      </motion.div>
      {[
        ['left-[8%] top-[38%]', '01'],
        ['right-[9%] top-[24%]', '02'],
        ['bottom-[10%] left-[28%]', '03'],
        ['right-[20%] bottom-[8%]', '04'],
      ].map(([pos, index], i) => (
        <motion.div
          key={index}
          className={`absolute ${pos} flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-navy/80 font-mono text-[9px] text-cyan sm:h-10 sm:w-10`}
          animate={reduce ? undefined : { y: [0, i % 2 ? -8 : 8, 0] }}
          transition={{ duration: 4 + i, repeat: Infinity, ease: 'easeInOut' }}
        >
          {index}
        </motion.div>
      ))}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 500 500" fill="none">
        <motion.path
          d="M70 190 C170 120 330 130 430 120 M140 410 C180 300 260 250 390 430"
          stroke="url(#signal)"
          strokeWidth="1"
          initial={{ opacity: 0, strokeDasharray: 800, strokeDashoffset: 800 }}
          animate={{ opacity: 0.45, strokeDashoffset: 0 }}
          transition={{ duration: 2, delay: 0.5 }}
        />
        <defs>
          <linearGradient id="signal">
            <stop stopColor="#55D9F5" />
            <stop offset="1" stopColor="#9885FF" />
          </linearGradient>
        </defs>
      </svg>
    </motion.div>
  );
}
