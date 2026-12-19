'use client';
import { useState } from 'react';
import Image from 'next/image';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, MessageSquareQuote } from 'lucide-react';
import type { Testimonial } from '@/lib/data';
import Section from './Section';

export default function TestimonialsView({ items }: { items: Testimonial[] }) {
  const [i, setI] = useState(0);
  const t = items[i];
  const go = (d: number) => setI((n) => (n + d + items.length) % items.length);

  return (
    <Section id="testimonials" eyebrow="09 · Testimonials" title="Testimonials">
      {!t ? (
        <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#101A2D]/55 px-4 py-12 text-center sm:px-6 sm:py-16">
          <span
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-serif text-[8rem] leading-none text-cyan/[0.035] sm:text-[14rem]"
          >
            “
          </span>
          <MessageSquareQuote className="relative mx-auto text-violet" size={32} aria-hidden />
          <p className="relative mt-5 font-mono text-xs uppercase tracking-[0.24em] text-cyan">Awaiting verified voices</p>
          <p className="relative mx-auto mt-3 max-w-md break-words text-sm leading-relaxed text-muted">
            Approved client or collaborator feedback will appear here. No testimonials are fabricated.
          </p>
        </div>
      ) : (
        <div className="card relative overflow-hidden p-5 sm:p-10" aria-roledescription="carousel" aria-label="Testimonials">
          <AnimatePresence mode="wait">
            <motion.figure
              key={t.id}
              initial={{ opacity: 0, x: 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 }}
              transition={{ duration: 0.35 }}
              aria-live="polite"
              className="min-w-0"
            >
              <blockquote className="break-words text-[clamp(1rem,2vw,1.25rem)] leading-relaxed">“{t.quote}”</blockquote>
              <figcaption className="mt-6 flex min-w-0 items-center gap-3">
                {t.avatar_url && <Image src={t.avatar_url} alt="" width={44} height={44} className="shrink-0 rounded-full object-cover" />}
                <div className="min-w-0">
                  <p className="break-words font-medium">{t.author}</p>
                  {t.role && <p className="break-words text-sm text-muted">{t.role}</p>}
                </div>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
          {items.length > 1 && (
            <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
              <span className="mr-2 font-mono text-xs text-muted">
                {i + 1} / {items.length}
              </span>
              <button
                onClick={() => go(-1)}
                aria-label="Previous testimonial"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/15 hover:border-cyan hover:text-cyan"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={() => go(1)}
                aria-label="Next testimonial"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-white/15 hover:border-cyan hover:text-cyan"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>
      )}
    </Section>
  );
}
