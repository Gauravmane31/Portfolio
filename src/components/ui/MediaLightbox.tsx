'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ImageOff, X } from 'lucide-react';

export type LightboxMediaItem = {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  category?: string;
};

type Props = {
  items: LightboxMediaItem[];
  index: number | null;
  onClose: () => void;
  onChange: (index: number) => void;
  label?: string;
};

/**
 * Full-screen accessible lightbox rendered via portal onto document.body so it
 * remains isolated from any SVG displacement filters inside <main>.
 */
export default function MediaLightbox({ items, index, onClose, onChange, label = 'Media preview' }: Props) {
  const isOpen = index !== null && index >= 0 && index < items.length;
  const active = isOpen ? items[index] : null;
  const [loadedSrcs, setLoadedSrcs] = useState<Record<string, boolean>>({});
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isOpen || index === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft' && items.length > 1) {
        e.preventDefault();
        onChange((index - 1 + items.length) % items.length);
      } else if (e.key === 'ArrowRight' && items.length > 1) {
        e.preventDefault();
        onChange((index + 1) % items.length);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, index, items.length, onClose, onChange]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && active && index !== null && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={label}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-[110] flex flex-col items-center justify-center bg-[#020A13]/92 p-4 backdrop-blur-xl sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex w-full max-w-5xl flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                {active.category && <p className="eyebrow truncate">{active.category}</p>}
                <p className="font-mono text-xs text-muted">
                  {index + 1} / {items.length}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close lightbox"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/15 bg-navy/80 text-ink transition hover:border-cyan hover:text-cyan"
              >
                <X size={20} />
              </button>
            </div>

            <div className="relative flex max-h-[72svh] min-h-[240px] w-full items-center justify-center overflow-hidden rounded-2xl border border-cyan/20 bg-[#04111D]/90 p-2 sm:p-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active.id}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.22 }}
                  className="relative flex h-[62svh] w-full items-center justify-center"
                >
                  {failedSrcs[active.src] ? (
                    <div className="flex flex-col items-center gap-2 text-center text-muted">
                      <ImageOff size={28} aria-hidden />
                      <p className="font-mono text-xs">Image failed to load</p>
                    </div>
                  ) : (
                    <>
                      {!loadedSrcs[active.src] && (
                        <div
                          aria-hidden
                          className="absolute inset-0 animate-pulse rounded-lg bg-gradient-to-br from-navy-800 via-cyan/[0.06] to-navy-800"
                        />
                      )}
                      <Image
                        src={active.src}
                        alt={active.alt}
                        fill
                        unoptimized
                        sizes="(max-width: 1024px) 95vw, 1024px"
                        onLoad={() => setLoadedSrcs((prev) => ({ ...prev, [active.src]: true }))}
                        onError={() => setFailedSrcs((prev) => ({ ...prev, [active.src]: true }))}
                        className={`object-contain transition-opacity duration-200 ${
                          loadedSrcs[active.src] ? 'opacity-100' : 'opacity-0'
                        }`}
                      />
                    </>
                  )}
                </motion.div>
              </AnimatePresence>

              {items.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => onChange((index - 1 + items.length) % items.length)}
                    aria-label="Previous image"
                    className="absolute left-3 top-1/2 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-navy/85 text-ink backdrop-blur transition hover:border-cyan hover:text-cyan"
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange((index + 1) % items.length)}
                    aria-label="Next image"
                    className="absolute right-3 top-1/2 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-navy/85 text-ink backdrop-blur transition hover:border-cyan hover:text-cyan"
                  >
                    <ChevronRight size={20} />
                  </button>
                </>
              )}
            </div>

            {active.caption && (
              <p className="mx-auto max-w-2xl break-words text-center text-sm leading-relaxed text-ink/90 sm:text-base">
                {active.caption}
              </p>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
