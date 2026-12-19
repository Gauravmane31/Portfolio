'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Expand, ImageIcon } from 'lucide-react';
import type { ScreenshotItem } from '@/data/portfolio';
import MediaLightbox, { type LightboxMediaItem } from '@/components/ui/MediaLightbox';

type Props = {
  items: ScreenshotItem[];
  eventTitle: string;
};

/**
 * Renders event photographs as responsive thumbnails with click-to-expand lightbox,
 * or graceful labeled placeholders while awaiting photos in public/images/leadership/.
 */
export default function EventGallery({ items, eventTitle }: Props) {
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const readyItems = useMemo<LightboxMediaItem[]>(
    () =>
      items
        .filter((item): item is ScreenshotItem & { src: string } => Boolean(item.src))
        .map((item) => ({
          id: item.id,
          src: item.src,
          alt: item.alt,
          caption: item.caption,
          category: eventTitle,
        })),
    [items, eventTitle],
  );

  if (!items.length) return null;

  const openItem = (item: ScreenshotItem) => {
    if (!item.src) return;
    const idx = readyItems.findIndex((r) => r.id === item.id);
    if (idx >= 0) setLightboxIdx(idx);
  };

  return (
    <div className="mt-4">
      <div className={`grid gap-3 ${items.length === 1 ? 'grid-cols-1 sm:max-w-[220px]' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {items.map((item) =>
          item.src ? (
            <button
              key={item.id}
              type="button"
              onClick={() => openItem(item)}
              aria-label={`View ${item.title} photo`}
              className="group relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-white/10 bg-navy-800/80 text-left"
            >
              <Image
                src={item.src}
                alt={item.alt}
                fill
                unoptimized
                loading="lazy"
                sizes="(max-width: 640px) 100vw, 240px"
                className="object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-navy/85 via-transparent to-transparent p-2.5 opacity-0 transition-opacity group-hover:opacity-100">
                <span className="truncate font-mono text-[10px] text-cyan">{item.title}</span>
                <Expand size={13} className="shrink-0 text-cyan" aria-hidden />
              </span>
            </button>
          ) : (
            <div
              key={item.id}
              role="img"
              aria-label={`${item.title} photo placeholder`}
              className="flex min-h-[96px] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/15 bg-white/[0.02] p-3 text-center text-muted/70"
            >
              <ImageIcon size={18} aria-hidden />
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted">{item.title}</span>
              <span className="break-all font-mono text-[9px] text-muted/60">TODO · {item.expectedDir}</span>
            </div>
          ),
        )}
      </div>

      <MediaLightbox
        items={readyItems}
        index={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChange={setLightboxIdx}
        label={`${eventTitle} photographs`}
      />
    </div>
  );
}
