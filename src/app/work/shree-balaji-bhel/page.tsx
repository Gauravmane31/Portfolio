import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, BadgeCheck, ExternalLink } from 'lucide-react';
import { experience, site } from '@/data/portfolio';
import GlowButton from '@/components/GlowButton';
import Reveal from '@/components/Reveal';
import ProjectGallery from '@/components/projects/ProjectGallery';
import ResponsiveShowcasePreviews from '@/components/projects/ResponsiveShowcasePreviews';

const pageUrl = site.url ? `${site.url}/work/${experience.slug}` : undefined;
const ogImg = experience.desktopPreview.src ?? '/opengraph-image';

export const metadata: Metadata = {
  title: `${experience.company} – Client Work`,
  description: experience.description,
  ...(pageUrl ? { alternates: { canonical: pageUrl } } : {}),
  openGraph: {
    title: `${experience.company} – Client Work`,
    description: experience.description,
    type: 'article',
    images: [ogImg],
    ...(pageUrl ? { url: pageUrl } : {}),
  },
  twitter: {
    card: 'summary_large_image',
    title: `${experience.company} – Client Work`,
    description: experience.description,
    images: [ogImg],
  },
};

export default function ShreeBalajiBhelPage() {
  const e = experience;
  const additionalGallery = e.gallery.filter(
    (item) => item.src !== e.desktopPreview.src && item.src !== e.mobilePreview.src,
  );

  const workJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: `${experience.company} Website`,
    description: experience.description,
    author: { '@type': 'Person', name: site.name },
    keywords: experience.tech.join(', '),
    ...(pageUrl ? { url: pageUrl } : {}),
  };

  return (
    <article className="mx-auto w-full max-w-4xl px-4 pb-20 pt-24 sm:px-8 sm:pb-24 sm:pt-28">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(workJsonLd) }} />
      <Link href="/#experience" className="inline-flex min-h-[44px] items-center gap-2 font-mono text-sm text-muted hover:text-cyan">
        <ArrowLeft size={16} aria-hidden /> Back to Experience
      </Link>

      <Reveal>
        <p className="eyebrow mt-6 sm:mt-8">Client Work · Freelance Showcase</p>
        <h1 className="mt-3 break-words text-[clamp(1.85rem,4.5vw,3rem)] font-bold leading-tight tracking-tight">
          {e.company}
        </h1>
        <p className="mt-2 font-mono text-sm text-cyan sm:text-base">{e.title}</p>
        <p className="mt-3 inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-violet/40 px-3 py-1 font-mono text-xs text-violet">
          <BadgeCheck size={14} className="shrink-0" aria-hidden />
          <span>{e.note}</span>
        </p>
        <p className="mt-5 break-words text-[clamp(1rem,1.5vw,1.125rem)] leading-relaxed text-ink/85">{e.description}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <GlowButton href={e.liveUrl} variant="primary" todoLabel="TODO: add the Shree Balaji Bhel live URL">
            <ExternalLink size={16} aria-hidden /> Live Website
          </GlowButton>
        </div>
      </Reveal>

      <Reveal className="mt-12 sm:mt-14">
        <h2 className="text-xl font-semibold sm:text-2xl">Deliverables & Stack</h2>
        <ul className="mt-4 list-disc space-y-3 pl-5 text-ink/85 marker:text-cyan">
          {e.highlights.map((item) => (
            <li key={item} className="break-words">{item}</li>
          ))}
        </ul>
        <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tech stack">
          {e.tech.map((t) => (
            <li key={t} className="chip">{t}</li>
          ))}
        </ul>
      </Reveal>

      <Reveal className="mt-12 sm:mt-14">
        <h2 className="text-xl font-semibold sm:text-2xl">Desktop & Mobile Previews</h2>
        <ResponsiveShowcasePreviews
          desktop={e.desktopPreview}
          mobile={e.mobilePreview}
          allGallery={e.gallery}
          company={e.company}
        />
      </Reveal>

      <Reveal className="mt-12 sm:mt-14">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold sm:text-2xl">More Sections</h2>
          <span className="font-mono text-xs text-muted">Click any screenshot to expand full-size</span>
        </div>
        <ProjectGallery screenshots={additionalGallery} galleryLabel={`${e.company} additional sections`} />
      </Reveal>
    </article>
  );
}
