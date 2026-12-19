'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Expand, ImageIcon } from 'lucide-react';
import MediaLightbox, { type LightboxMediaItem } from '@/components/ui/MediaLightbox';

export type GalleryScreenshotSlot = {
  id: string;
  title: string;
  caption: string;
  src: string | null;
  alt: string;
  variant?: 'desktop' | 'mobile';
  expectedDir?: string;
};

type Props = {
  screenshots: GalleryScreenshotSlot[];
  galleryLabel?: string;
};

/**
 * Interactive screenshot gallery with main preview, thumbnail switcher, keyboard
 * navigation, and click-to-expand lightbox. Renders graceful placeholders when
 * screenshots are still awaiting asset files.
 */
export default function ProjectGallery({ screenshots, galleryLabel = 'Screenshot gallery' }: Props) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [loadedSrcs, setLoadedSrcs] = useState<Record<string, boolean>>({});
  const [failedSrcs, setFailedSrcs] = useState<Record<string, boolean>>({});

  const safeIdx = Math.min(activeIdx, Math.max(0, screenshots.length - 1));
  const current = screenshots[safeIdx];

  const readyItems = useMemo<LightboxMediaItem[]>(
    () =>
      screenshots
        .filter((s): s is GalleryScreenshotSlot & { src: string } => Boolean(s.src) && !failedSrcs[s.src!])
        .map((s) => ({
          id: s.id,
          src: s.src,
          alt: s.alt,
          caption: s.caption,
          category: s.title,
        })),
    [screenshots, failedSrcs],
  );

  if (!screenshots.length || !current) return null;

  const openLightbox = (slot: GalleryScreenshotSlot) => {
    if (!slot.src || failedSrcs[slot.src]) return;
    const idx = readyItems.findIndex((item) => item.id === slot.id);
    if (idx >= 0) setLightboxIdx(idx);
  };

  const step = (delta: number) => {
    setActiveIdx((prev) => (prev + delta + screenshots.length) % screenshots.length);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (screenshots.length <= 1 || lightboxIdx !== null) return;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    }
  };

  const isMobilePreview = current.variant === 'mobile';
  const currentFailed = Boolean(current.src && failedSrcs[current.src]);
  const currentLoaded = Boolean(current.src && loadedSrcs[current.src]);
  const thumbColsClass =
    screenshots.length >= 5
      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
      : screenshots.length === 3
        ? 'grid-cols-2 sm:grid-cols-3'
        : 'grid-cols-2 sm:grid-cols-4';

  return (
    <div aria-label={galleryLabel} onKeyDown={onKeyDown} className="space-y-4">
      <div className="card relative overflow-hidden p-3 sm:p-5">
        <div className="relative flex min-h-[220px] items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[#04111D]/85">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className={`relative w-full ${
                isMobilePreview ? 'mx-auto aspect-[9/16] max-w-[300px] py-2' : 'aspect-[16/10]'
              }`}
            >
              {current.src && !currentFailed ? (
                <button
                  type="button"
                  onClick={() => openLightbox(current)}
                  aria-label={`Expand ${current.title} screenshot`}
                  className="group relative block h-full w-full overflow-hidden rounded-lg text-left"
                >
                  {!currentLoaded && (
                    <div
                      aria-hidden
                      className="absolute inset-0 animate-pulse bg-gradient-to-br from-navy-800 via-cyan/[0.06] to-navy-800"
                    />
                  )}
                  <Image
                    src={current.src}
                    alt={current.alt}
                    fill
                    unoptimized
                    loading={safeIdx === 0 ? 'eager' : 'lazy'}
                    sizes="(max-width: 768px) 100vw, 896px"
                    onLoad={() => setLoadedSrcs((prev) => ({ ...prev, [current.src!]: true }))}
                    onError={() => setFailedSrcs((prev) => ({ ...prev, [current.src!]: true }))}
                    className={`object-contain transition-all duration-300 group-hover:scale-[1.015] ${
                      currentLoaded ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                  <span className="absolute right-3 top-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-cyan/30 bg-navy/85 px-3 py-1 font-mono text-[11px] text-cyan opacity-90 backdrop-blur transition group-hover:border-cyan">
                    <Expand size={13} aria-hidden /> Expand
                  </span>
                </button>
              ) : (
                <div
                  role="img"
                  aria-label={`${current.title} screenshot placeholder`}
                  className="flex h-full w-full flex-col justify-between bg-navy-800/75 p-4 sm:p-6"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-red-400/60" />
                      <span className="h-2.5 w-2.5 rounded-full bg-yellow-300/60" />
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/60" />
                      <span className="ml-2 truncate font-mono text-xs text-cyan">{current.title}</span>
                    </div>
                    <span className="shrink-0 rounded-full border border-white/10 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">
                      {currentFailed ? 'Image unavailable' : 'Pending image'}
                    </span>
                  </div>

                  <div className="my-auto flex flex-col items-center gap-3 py-6 text-center">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-cyan/25 bg-cyan/5 text-cyan">
                      <ImageIcon size={22} aria-hidden />
                    </span>
                    <p className="max-w-md break-words text-sm text-ink/90">{current.caption}</p>
                    {current.expectedDir && !currentFailed && (
                      <p className="break-all font-mono text-[11px] text-muted">
                        Place genuine screenshot in <span className="text-cyan">{current.expectedDir}</span>
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 opacity-40">
                    <div className="h-2 rounded-full bg-cyan/30" />
                    <div className="h-2 rounded-full bg-violet/30" />
                    <div className="h-2 rounded-full bg-white/15" />
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {screenshots.length > 1 && (
            <>
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous screenshot"
                className="absolute left-2.5 top-1/2 z-10 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-navy/85 text-ink backdrop-blur transition hover:border-cyan hover:text-cyan"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next screenshot"
                className="absolute right-2.5 top-1/2 z-10 inline-flex min-h-[44px] min-w-[44px] -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-navy/85 text-ink backdrop-blur transition hover:border-cyan hover:text-cyan"
              >
                <ChevronRight size={18} />
              </button>
            </>
          )}
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="break-words text-sm font-medium text-ink">{current.title}</p>
            <p className="break-words text-xs text-muted">{current.caption}</p>
          </div>
          <span className="shrink-0 font-mono text-xs text-muted">
            {safeIdx + 1} / {screenshots.length}
          </span>
        </div>
      </div>

      {screenshots.length > 1 && (
        <div role="tablist" aria-label="Screenshot thumbnails" className={`grid gap-3 ${thumbColsClass}`}>
          {screenshots.map((item, idx) => {
            const active = idx === safeIdx;
            const thumbFailed = Boolean(item.src && failedSrcs[item.src]);
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveIdx(idx)}
                className={`group relative overflow-hidden rounded-xl border p-2 text-left transition ${
                  active
                    ? 'border-cyan/60 bg-cyan/[0.08] shadow-glow'
                    : 'border-white/10 bg-navy-800/60 hover:border-cyan/30'
                }`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-[#04111D]">
                  {item.src && !thumbFailed ? (
                    <Image
                      src={item.src}
                      alt={item.alt}
                      fill
                      unoptimized
                      loading="lazy"
                      sizes="200px"
                      onError={() => setFailedSrcs((prev) => ({ ...prev, [item.src!]: true }))}
                      className="object-cover object-top"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-muted/60">
                      <ImageIcon size={16} aria-hidden />
                    </div>
                  )}
                </div>
                <p className={`mt-1.5 truncate font-mono text-[11px] ${active ? 'text-cyan' : 'text-muted'}`}>
                  {item.title}
                </p>
              </button>
            );
          })}
        </div>
      )}

      <MediaLightbox
        items={readyItems}
        index={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChange={setLightboxIdx}
        label={galleryLabel}
      />
    </div>
  );
}
