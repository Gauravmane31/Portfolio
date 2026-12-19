'use client';

import { useState } from 'react';
import Image from 'next/image';

type Props = {
  label: string;
  src?: string | null;
  alt?: string;
  priority?: boolean;
  fit?: 'cover' | 'contain';
  variant?: 'desktop' | 'mobile';
};

/**
 * Screenshot card with loading shimmer and error fallback. Renders a faux
 * code-window placeholder whenever `src` is missing or fails to load.
 */
export default function Placeholder({
  label,
  src,
  alt = '',
  priority = false,
  fit = 'cover',
  variant = 'desktop',
}: Props) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    const isMobile = variant === 'mobile';
    return (
      <div
        className={`relative w-full overflow-hidden rounded-xl border border-white/10 bg-[#04111D]/85 ${
          isMobile ? 'aspect-[9/16]' : 'aspect-[16/10]'
        }`}
      >
        {!loaded && (
          <div
            aria-hidden
            className="absolute inset-0 animate-pulse bg-gradient-to-br from-navy-800 via-cyan/[0.06] to-navy-800"
          />
        )}
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          loading={priority ? 'eager' : 'lazy'}
          priority={priority}
          sizes={isMobile ? '(max-width: 768px) 80vw, 320px' : '(min-width:1024px) 540px, 100vw'}
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`transition-opacity duration-300 ${loaded ? 'opacity-100' : 'opacity-0'} ${
            fit === 'contain' ? 'object-contain' : 'object-cover object-top'
          }`}
        />
      </div>
    );
  }

  const widths = ['w-2/3', 'w-1/2', 'w-5/6', 'w-1/3', 'w-3/5', 'w-2/5', 'w-3/4'];
  return (
    <div
      role="img"
      aria-label={failed ? `Failed to load ${label} screenshot` : `Placeholder for ${label} screenshot (TODO: add image)`}
      className="aspect-[16/10] w-full min-w-0 overflow-hidden rounded-xl border border-white/10 bg-navy-800/80"
    >
      <div className="flex min-w-0 items-center gap-1.5 border-b border-white/10 px-3 py-2">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-400/60" />
        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-yellow-300/60" />
        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-400/60" />
        <span className="ml-2 min-w-0 truncate font-mono text-[10px] text-muted">{label}</span>
      </div>
      <div className="space-y-2 p-3 sm:space-y-2.5 sm:p-4">
        {widths.map((w, i) => (
          <div key={i} className={`h-1.5 rounded-full sm:h-2 ${w} ${i % 3 === 0 ? 'bg-cyan/30' : i % 3 === 1 ? 'bg-violet/30' : 'bg-white/10'}`} />
        ))}
        <p className="pt-1 font-mono text-[10px] uppercase tracking-widest text-muted/60 sm:pt-2">
          {failed ? 'Image unavailable' : 'TODO · screenshot'}
        </p>
      </div>
    </div>
  );
}
