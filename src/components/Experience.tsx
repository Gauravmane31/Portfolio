'use client';
import Link from 'next/link';
import { ArrowUpRight, BadgeCheck, ExternalLink } from 'lucide-react';
import { experience } from '@/data/portfolio';
import Section from './Section';
import GlowButton from './GlowButton';
import Placeholder from './Placeholder';

export default function Experience() {
  const e = experience;
  const secondaryPreview = e.gallery.find((item) => item.id === 'balaji-gallery-menu') ?? e.mobilePreview;
  return (
    <Section id="experience" eyebrow="04 · Experience" title="Experience / Client Work">
      <article className="card group relative grid min-w-0 gap-6 p-4 sm:gap-8 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:p-8">
        <div className="min-w-0">
          <p className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-violet/40 px-3 py-1 font-mono text-xs text-violet">
            <BadgeCheck size={14} className="shrink-0" aria-hidden />
            <span className="break-words">{e.note}</span>
          </p>
          <h3 className="mt-4 break-words text-[clamp(1.25rem,2.4vw,1.6rem)] font-semibold leading-snug">
            <Link href={`/work/${e.slug}`} className="transition-colors hover:text-cyan">
              {e.title}
            </Link>
          </h3>
          <p className="font-mono text-sm text-cyan sm:text-base">{e.company}</p>
          <p className="mt-4 break-words text-[clamp(0.92rem,1.3vw,1rem)] leading-relaxed text-ink/85">{e.description}</p>
          <ul className="mt-5 flex flex-wrap gap-2" aria-label="Tech stack">
            {e.tech.map((t) => (
              <li key={t} className="chip">{t}</li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <GlowButton href={`/work/${e.slug}`} variant="primary">
              Inspect Showcase <ArrowUpRight size={16} aria-hidden />
            </GlowButton>
            <GlowButton href={e.liveUrl} todoLabel="TODO: add the Shree Balaji Bhel live URL">
              <ExternalLink size={16} aria-hidden /> Live Site
            </GlowButton>
          </div>
        </div>
        <Link
          href={`/work/${e.slug}`}
          aria-label={`Inspect ${e.company} website previews`}
          className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2"
        >
          <Placeholder
            label="shree-balaji-bhel · hero"
            src={e.desktopPreview.src}
            alt={e.desktopPreview.alt}
          />
          <Placeholder
            label="shree-balaji-bhel · menu"
            src={secondaryPreview.src}
            alt={secondaryPreview.alt}
          />
        </Link>
      </article>
    </Section>
  );
}
