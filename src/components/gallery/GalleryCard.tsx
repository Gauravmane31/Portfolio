'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import { Expand, ImageIcon } from 'lucide-react';
import type { GalleryItem } from '@/data/gallery';
import { slideUp } from '@/lib/motion';

type Props = {
  item: GalleryItem;
  onOpen: (item: GalleryItem) => void;
};

export default function GalleryCard({ item, onOpen }: Props) {
  const isWide = item.featured || item.aspect === 'wide';
  const spanClass = isWide ? 'md:col-span-2' : '';
  const aspectClass =
    item.aspect === 'portrait'
      ? 'aspect-[4/5]'
      : isWide
        ? 'aspect-[16/10] sm:aspect-[16/9]'
        : 'aspect-[4/3]';

  return (
    <motion.figure
      layout
      variants={slideUp}
      className={`card group relative flex min-w-0 flex-col overflow-hidden ${spanClass}`}
    >
      <div className={`relative w-full overflow-hidden bg-[#04111D]/85 ${aspectClass}`}>
        {item.src ? (
          <button
            type="button"
            onClick={() => onOpen(item)}
            aria-label={`Open photo: ${item.caption}`}
            className="relative block h-full w-full text-left"
          >
            <Image
              src={item.src}
              alt={item.alt}
              fill
              unoptimized
              loading="lazy"
              sizes={isWide ? '(max-width: 768px) 100vw, 760px' : '(max-width: 768px) 100vw, 380px'}
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#04111D]/70 via-transparent to-transparent opacity-60 transition-opacity group-hover:opacity-80" />
            <span className="absolute right-3 top-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-cyan/35 bg-navy/85 px-3 py-1 font-mono text-[11px] text-cyan opacity-90 backdrop-blur transition group-hover:border-cyan">
              <Expand size={13} aria-hidden /> View
            </span>
          </button>
        ) : (
          <div
            role="img"
            aria-label={item.alt}
            className="relative flex h-full w-full flex-col items-center justify-center gap-2.5 bg-gradient-to-br from-[#071C2B]/80 via-[#04111D]/90 to-[#0A2538]/75 p-5 text-center"
          >
            <div className="technical-grid pointer-events-none absolute inset-0 opacity-45" aria-hidden />
            <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan/25 bg-cyan/5 text-cyan">
              <ImageIcon size={20} aria-hidden />
            </span>
            <p className="relative font-mono text-[11px] uppercase tracking-[0.2em] text-cyan/90">
              {item.category} · Photo Slot
            </p>
            {item.expectedPath && (
              <p className="relative break-all font-mono text-[10px] text-muted/75">
                TODO · add image to <span className="text-cyan">{item.expectedPath}</span>
              </p>
            )}
          </div>
        )}
      </div>

      <figcaption className="flex min-w-0 flex-col gap-2 border-t border-white/[0.08] bg-[#071C2B]/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full border border-cyan/25 bg-cyan/5 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-cyan">
            {item.category}
          </span>
          {item.date && <span className="font-mono text-[11px] text-muted">{item.date}</span>}
        </div>
        <p className="break-words text-sm leading-relaxed text-ink/90">{item.caption}</p>
      </figcaption>
    </motion.figure>
  );
}
