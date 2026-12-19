'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { SlidersHorizontal, X } from 'lucide-react';
import { useAdaptiveQuality } from './useAdaptiveQuality';
import type { QualityMode, QualityPreference } from '@/lib/adaptive/performanceTypes';

const OPTIONS: readonly { value: QualityPreference; label: string; hint: string }[] = [
  { value: 'auto', label: 'Auto', hint: 'Adapts while prioritizing water quality' },
  { value: 'high', label: 'High', hint: 'Full shader, particles, and original water' },
  { value: 'balanced', label: 'Balanced', hint: 'Lighter background, full original water' },
  { value: 'lite', label: 'Lite', hint: 'Minimal background effects, water preserved' },
];

const MODE_LABELS: Record<QualityMode, string> = {
  high: 'High',
  balanced: 'Balanced',
  lite: 'Lite',
  fallback: 'Safe Fallback',
};

export default function PerformanceSettings() {
  const { snapshot, setPreference } = useAdaptiveQuality();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const headingId = useId();

  useEffect(() => {
    if (!open) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  if (!snapshot) return null;

  const activePref = snapshot.preference;
  const activeModeLabel = MODE_LABELS[snapshot.effectiveMode];

  return (
    <div ref={containerRef} className="fixed bottom-4 left-4 z-40 sm:bottom-6 sm:left-6">
      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="dialog"
            aria-labelledby={headingId}
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            className="glass mb-3 w-[min(18rem,calc(100vw-2rem))] rounded-2xl p-4 shadow-[0_20px_50px_-24px_rgba(0,0,0,0.95)]"
          >
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h3 id={headingId} className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan">
                  Visual Quality
                </h3>
                <p className="mt-0.5 text-[11px] text-muted" aria-live="polite">
                  Active: <span className="text-ink">{activeModeLabel}</span>
                  {snapshot.isManualOverride ? ' (manual)' : ' (auto)'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
                aria-label="Close visual quality settings"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted transition hover:bg-white/5 hover:text-ink"
              >
                <X size={15} />
              </button>
            </div>

            <div role="radiogroup" aria-label="Rendering quality mode" className="grid gap-1.5">
              {OPTIONS.map((opt) => {
                const selected = activePref === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setPreference(opt.value)}
                    className={`flex min-h-[44px] w-full flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition ${
                      selected
                        ? 'border-cyan/60 bg-cyan/[0.12] text-ink shadow-[0_0_20px_-10px_rgba(84,223,242,0.8)]'
                        : 'border-white/10 bg-white/[0.02] text-muted hover:border-cyan/30 hover:text-ink'
                    }`}
                  >
                    <span className="flex w-full items-center justify-between gap-2 font-mono text-xs font-medium">
                      <span>{opt.label}</span>
                      {selected && (
                        <span className="h-2 w-2 rounded-full bg-cyan shadow-[0_0_8px_rgba(84,223,242,0.9)]" aria-hidden />
                      )}
                    </span>
                    <span className="mt-0.5 text-[11px] leading-snug text-muted">{opt.hint}</span>
                  </button>
                );
              })}
            </div>

            {snapshot.webglUnavailable && (
              <p className="mt-3 rounded-lg border border-cyan/20 bg-cyan/[0.06] px-2.5 py-2 text-[11px] leading-snug text-ice/90">
                WebGL is unavailable. Running Safe Fallback with SVG water ripples preserved.
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`Visual quality settings (currently ${activeModeLabel})`}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-full border border-cyan/30 bg-navy/80 px-3 text-cyan shadow-[0_10px_28px_-14px_rgba(0,0,0,0.9)] backdrop-blur-md transition hover:border-cyan/60 hover:shadow-glow"
      >
        <SlidersHorizontal size={16} />
        <span className="hidden font-mono text-[11px] uppercase tracking-[0.16em] text-ink sm:inline">
          {activePref === 'auto' ? `Auto · ${activeModeLabel}` : activeModeLabel}
        </span>
      </button>
    </div>
  );
}
