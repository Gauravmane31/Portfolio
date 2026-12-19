'use client';
import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const STATUS = [
  'Initializing portfolio environment…',
  'Loading visual components…',
  'Preparing interactive experience…',
  'Loading engineering projects…',
  'Experience ready.',
];
const KEY = 'gm-visited';

export default function Preloader({ onDone }: { onDone: () => void }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<'check' | 'show' | 'done'>('check');
  const [progress, setProgress] = useState(0);

  // Decide: skip on repeat visits, shorten under reduced motion.
  useEffect(() => {
    let seen = false;
    try {
      seen = localStorage.getItem(KEY) === '1';
    } catch {}
    if (seen) {
      setPhase('done');
      onDone();
      return;
    }
    setPhase('show');
    document.body.style.overflow = 'hidden';
    const total = reduce ? 550 : 2800;
    const start = performance.now();
    let fallback = 0;
    let readiness = 12;

    const fontsReady = document.fonts?.ready.then(() => { readiness = 72; }) ?? Promise.resolve();
    const timer = setInterval(() => {
      const elapsed = Math.min(100, ((performance.now() - start) / total) * 100);
      const p = Math.max(elapsed * 0.72, Math.min(readiness, elapsed));
      setProgress(p);
      if (p >= 100 || performance.now() - start >= 3200) {
        clearInterval(timer);
        setProgress(100);
        try {
          localStorage.setItem(KEY, '1');
        } catch {}
        setTimeout(() => setPhase('done'), reduce ? 80 : 320);
      }
    }, 32);
    fallback = window.setTimeout(() => {
      readiness = 100;
    }, 2600);
    void fontsReady;
    return () => {
      clearInterval(timer);
      window.clearTimeout(fallback);
      document.body.style.overflow = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase === 'done') document.body.style.overflow = '';
  }, [phase]);

  const status = STATUS[Math.min(STATUS.length - 1, Math.floor((progress / 100) * STATUS.length))];

  return (
    <AnimatePresence onExitComplete={onDone}>
      {phase !== 'done' && (
        <motion.div
          key="preloader"
          role="status"
          aria-live="polite"
          aria-label="Loading"
          className="fixed inset-0 z-[90] flex items-center justify-center bg-navy"
          exit={reduce ? { opacity: 0, transition: { duration: 0.3 } } : { scale: 1.08, opacity: 0, transition: { duration: 0.8, ease: [0.76, 0, 0.24, 1] } }}
        >
          <div className="technical-grid absolute inset-0" aria-hidden />
          <motion.div className="absolute h-80 w-80 rounded-full border border-cyan/10" animate={reduce ? undefined : { rotate: 360, scale: [1, 1.04, 1] }} transition={{ rotate: { duration: 12, repeat: Infinity, ease: 'linear' }, scale: { duration: 3, repeat: Infinity } }} />
          {phase === 'show' && (
            <div className="relative flex w-full max-w-sm flex-col items-center gap-8 px-6">
              <motion.div
                initial={{ opacity: 0, scale: 0.8, rotate: -8 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                transition={{ duration: 0.6 }}
                className="relative flex h-28 w-28 items-center justify-center rounded-[2rem] border border-cyan/30 bg-cyan/[0.025] font-mono text-5xl font-bold text-cyan shadow-[0_0_80px_-28px_rgba(85,217,245,.8)]"
              >
                GM
                {!reduce && (
                  <motion.span
                    aria-hidden
                    className="absolute inset-[-12px] rounded-[2.4rem] border border-violet/25"
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 6, ease: 'linear' }}
                    style={{ borderStyle: 'dashed' }}
                  />
                )}
              </motion.div>
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="w-full">
                <p className="mb-6 text-center font-mono text-[10px] uppercase tracking-[0.28em] text-muted">Gaurav Amol Mane · CSE</p>
                <div className="h-px overflow-hidden rounded-full bg-white/10">
                  <div
                    className="relative h-full rounded-full bg-gradient-to-r from-cyan to-violet shadow-glow"
                    style={{ width: `${progress}%` }}
                  >
                    <span className="absolute right-0 top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-cyan blur-[1px]" />
                  </div>
                </div>
                <div className="mt-4 flex items-start justify-between gap-4 font-mono text-[10px] text-muted">
                  <span>{status}</span>
                  <span className="text-cyan">{Math.round(progress).toString().padStart(2, '0')}%</span>
                </div>
              </motion.div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
