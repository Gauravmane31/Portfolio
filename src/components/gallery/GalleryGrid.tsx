'use client';

import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { galleryCategories, galleryItems, type GalleryCategory, type GalleryItem } from '@/data/gallery';
import { stagger } from '@/lib/motion';
import MediaLightbox, { type LightboxMediaItem } from '@/components/ui/MediaLightbox';
import GalleryCard from './GalleryCard';

export default function GalleryGrid() {
  const [activeCategory, setActiveCategory] = useState<GalleryCategory>('All');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  const visibleItems = useMemo(
    () => (activeCategory === 'All' ? galleryItems : galleryItems.filter((item) => item.category === activeCategory)),
    [activeCategory],
  );

  const lightboxMedia = useMemo<LightboxMediaItem[]>(
    () =>
      visibleItems
        .filter((item): item is GalleryItem & { src: string } => Boolean(item.src))
        .map((item) => ({
          id: item.id,
          src: item.src,
          alt: item.alt,
          caption: item.caption,
          category: item.category,
        })),
    [visibleItems],
  );

  const handleOpen = (item: GalleryItem) => {
    if (!item.src) return;
    const idx = lightboxMedia.findIndex((m) => m.id === item.id);
    if (idx >= 0) setLightboxIdx(idx);
  };

  return (
    <div className="space-y-8">
      <div role="group" aria-label="Filter gallery by category" className="flex flex-wrap gap-2">
        {galleryCategories.map((category) => (
          <button
            key={category}
            type="button"
            aria-pressed={activeCategory === category}
            onClick={() => setActiveCategory(category)}
            className={`relative min-h-[40px] rounded-full px-3.5 py-1.5 font-mono text-xs transition-colors sm:px-4 ${
              activeCategory === category ? 'text-navy' : 'border border-white/10 text-muted hover:text-ink'
            }`}
          >
            {activeCategory === category && (
              <motion.span
                layoutId="gallery-tab"
                className="absolute inset-0 rounded-full bg-cyan shadow-glow"
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative">{category}</span>
          </button>
        ))}
      </div>

      <motion.div
        layout
        variants={stagger(0.08)}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, margin: '-60px' }}
        className="grid grid-flow-dense items-start gap-5 md:grid-cols-2 lg:grid-cols-3"
      >
        {visibleItems.map((item) => (
          <GalleryCard key={item.id} item={item} onOpen={handleOpen} />
        ))}
      </motion.div>

      <MediaLightbox
        items={lightboxMedia}
        index={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChange={setLightboxIdx}
        label="Photo Gallery lightbox"
      />
    </div>
  );
}
