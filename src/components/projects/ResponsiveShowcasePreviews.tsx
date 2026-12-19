'use client';

import { useMemo, useState } from 'react';
import { Expand, Monitor, Smartphone } from 'lucide-react';
import type { ScreenshotItem } from '@/data/portfolio';
import Placeholder from '@/components/Placeholder';
import MediaLightbox, { type LightboxMediaItem } from '@/components/ui/MediaLightbox';

type Props = {
  desktop: ScreenshotItem;
  mobile: ScreenshotItem;
  allGallery: ScreenshotItem[];
  company: string;
};

/**
 * Interactive desktop & mobile hero preview cards for the client showcase page.
 * Clicking either preview opens the full-size lightbox across all 5 screenshots.
 */
export default function ResponsiveShowcasePreviews({ desktop, mobile, allGallery, company }: Props) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const lightboxItems = useMemo<LightboxMediaItem[]>(
    () =>
      allGallery
        .filter((s): s is ScreenshotItem & { src: string } => Boolean(s.src))
        .map((s) => ({
          id: s.id,
          src: s.src,
          alt: s.alt,
          caption: s.caption,
          category: s.title,
        })),
    [allGallery],
  );

  const openFor = (src: string | null) => {
    if (!src) return;
    const idx = lightboxItems.findIndex((item) => item.src === src);
    if (idx >= 0) setLightboxIdx(idx);
  };

  return (
    <>
      <div className="mt-6 grid items-start gap-6 md:grid-cols-[minmax(0,1.45fr)_minmax(0,0.75fr)]">
        <div className="card space-y-3 p-4">
          <div className="flex items-center justify-between gap-2 font-mono text-xs text-cyan">
            <span className="inline-flex items-center gap-2">
              <Monitor size={15} aria-hidden /> {desktop.title}
            </span>
          </div>
          <button
            type="button"
            onClick={() => openFor(desktop.src)}
            disabled={!desktop.src}
            aria-label={`Expand ${desktop.title} screenshot`}
            className="group relative block w-full text-left"
          >
            <Placeholder
              label="shree-balaji-bhel · desktop"
              src={desktop.src}
              alt={desktop.alt}
              variant="desktop"
              priority
            />
            {desktop.src && (
              <span className="absolute right-3 top-3 inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-cyan/30 bg-navy/85 px-2.5 py-1 font-mono text-[10px] text-cyan opacity-90 backdrop-blur transition group-hover:border-cyan">
                <Expand size={12} aria-hidden /> Expand
              </span>
            )}
          </button>
          <p className="text-xs leading-relaxed text-muted">{desktop.caption}</p>
        </div>

        <div className="card space-y-3 p-4">
          <div className="flex items-center gap-2 font-mono text-xs text-violet">
            <Smartphone size={15} aria-hidden /> {mobile.title}
          </div>
          <button
            type="button"
            onClick={() => openFor(mobile.src)}
            disabled={!mobile.src}
            aria-label={`Expand ${mobile.title} screenshot`}
            className="group relative mx-auto block w-full max-w-[260px] text-left"
          >
            <Placeholder
              label="shree-balaji-bhel · mobile"
              src={mobile.src}
              alt={mobile.alt}
              variant="mobile"
              fit="contain"
              priority
            />
            {mobile.src && (
              <span className="absolute right-2.5 top-2.5 inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-cyan/30 bg-navy/85 px-2.5 py-1 font-mono text-[10px] text-cyan opacity-90 backdrop-blur transition group-hover:border-cyan">
                <Expand size={12} aria-hidden /> Expand
              </span>
            )}
          </button>
          <p className="text-xs leading-relaxed text-muted">{mobile.caption}</p>
        </div>
      </div>

      <MediaLightbox
        items={lightboxItems}
        index={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChange={setLightboxIdx}
        label={`${company} previews`}
      />
    </>
  );
}
