import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, ExternalLink, Github } from 'lucide-react';
import { projects as staticProjects, site } from '@/data/portfolio';
import { getProjects } from '@/lib/data';
import GlowButton from '@/components/GlowButton';
import Reveal from '@/components/Reveal';
import ProjectGallery, { type GalleryScreenshotSlot } from '@/components/projects/ProjectGallery';
import ProjectVisual from '@/components/visuals/ProjectVisual';

export const revalidate = 60;
type Props = { params: { slug: string } };

export const generateStaticParams = () => staticProjects.map((p) => ({ slug: p.slug }));

export function generateMetadata({ params }: Props): Metadata {
  const p = staticProjects.find((x) => x.slug === params.slug);
  if (!p) return {};
  const pathUrl = site.url ? `${site.url}/projects/${p.slug}` : undefined;
  const coverSrc = p.screenshots.find((s) => Boolean(s.src))?.src ?? '/opengraph-image';
  return {
    title: p.title,
    description: p.summary,
    ...(pathUrl ? { alternates: { canonical: pathUrl } } : {}),
    openGraph: {
      title: p.title,
      description: p.summary,
      type: 'article',
      images: [coverSrc],
      ...(pathUrl ? { url: pathUrl } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: p.title,
      description: p.summary,
      images: [coverSrc],
    },
  };
}

export default async function ProjectPage({ params }: Props) {
  const all = await getProjects();
  const idx = all.findIndex((p) => p.slug === params.slug);
  if (idx < 0) notFound();
  const p = all[idx];
  const next = all[(idx + 1) % all.length];

  // Merge any DB-supplied image URLs into the project's screenshot slots, preserving labels.
  const gallerySlots: GalleryScreenshotSlot[] = p.screenshots.map((slot, i) => ({
    ...slot,
    src: p.images[i] ?? slot.src,
  }));
  if (p.images.length > p.screenshots.length) {
    for (let i = p.screenshots.length; i < p.images.length; i++) {
      gallerySlots.push({
        id: `${p.slug}-extra-${i + 1}`,
        title: `Screenshot ${i + 1}`,
        caption: `${p.title} application screenshot ${i + 1}.`,
        src: p.images[i],
        alt: `${p.title} screenshot ${i + 1}`,
      });
    }
  }

  const projectJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'SoftwareSourceCode',
    name: p.title,
    description: p.summary,
    author: { '@type': 'Person', name: site.name },
    programmingLanguage: p.tech,
    ...(p.github ? { codeRepository: p.github } : {}),
    ...(site.url ? { url: `${site.url}/projects/${p.slug}` } : {}),
  };

  return (
    <article className="mx-auto w-full max-w-4xl px-4 pb-20 pt-24 sm:px-8 sm:pb-24 sm:pt-28">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(projectJsonLd) }} />
      <Link href="/#projects" className="inline-flex min-h-[44px] items-center gap-2 font-mono text-sm text-muted hover:text-cyan">
        <ArrowLeft size={16} aria-hidden /> All projects
      </Link>

      <Reveal>
        <p className="eyebrow mt-6 sm:mt-8">{p.category}</p>
        <h1 className="mt-3 break-words text-[clamp(1.85rem,4.5vw,3rem)] font-bold leading-tight tracking-tight">{p.title}</h1>
        <p className="mt-5 break-words text-[clamp(1rem,1.5vw,1.125rem)] leading-relaxed text-ink/85">{p.summary}</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <GlowButton href={p.github} variant="primary">
            <Github size={16} aria-hidden /> GitHub
          </GlowButton>
          {p.live !== null ? (
            <GlowButton href={p.live}>
              <ExternalLink size={16} aria-hidden /> {p.liveLabel}
            </GlowButton>
          ) : p.slug !== 'forgesim' ? (
            <GlowButton href={null} todoLabel={`TODO: add ${p.title} live URL`}>
              <ExternalLink size={16} aria-hidden /> {p.liveLabel}
            </GlowButton>
          ) : null}
        </div>
      </Reveal>

      <Reveal className="mt-12 sm:mt-14">
        <h2 className="text-xl font-semibold sm:text-2xl">Highlights</h2>
        <ul className="mt-4 list-disc space-y-3 pl-5 text-ink/85 marker:text-cyan">
          {p.bullets.map((b) => (
            <li key={b} className="break-words">{b}</li>
          ))}
        </ul>
        <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tech stack">
          {p.tech.map((t) => (
            <li key={t} className="chip">{t}</li>
          ))}
        </ul>
      </Reveal>

      <Reveal className="mt-12 sm:mt-14">
        <h2 className="text-xl font-semibold sm:text-2xl">Architecture</h2>
        <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {p.architecture.map((n, i) => (
            <li key={n.label} className="card relative min-w-0 p-4">
              <span className="font-mono text-xs text-cyan">0{i + 1}</span>
              <p className="mt-1 break-words font-medium">{n.label}</p>
              <p className="mt-1 break-words text-sm text-muted">{n.detail}</p>
              {i < p.architecture.length - 1 && (
                <ArrowRight aria-hidden size={16} className="absolute -right-3 top-1/2 z-10 hidden -translate-y-1/2 text-cyan lg:block" />
              )}
            </li>
          ))}
        </ol>
        {p.slug === 'forgesim' && (
          <div className="mt-6 space-y-2">
            <ProjectVisual slug="forgesim" />
            <p className="font-mono text-xs text-muted">
              Technical visualization: illustrative 8-worker DAG dependency topology for the C++20 engine.
            </p>
          </div>
        )}
      </Reveal>

      <Reveal className="mt-12 sm:mt-14">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold sm:text-2xl">Screenshots</h2>
          <span className="font-mono text-xs text-muted">Click any uploaded screenshot to inspect full-size</span>
        </div>
        <ProjectGallery screenshots={gallerySlots} galleryLabel={`${p.title} screenshots`} />
      </Reveal>

      <Reveal className="mt-14 border-t border-white/10 pt-8 sm:mt-16">
        <Link href={`/projects/${next.slug}`} className="group flex min-w-0 items-center justify-between gap-4">
          <span className="min-w-0">
            <span className="block font-mono text-xs text-muted">Next project</span>
            <span className="block break-words text-lg group-hover:text-cyan">{next.title}</span>
          </span>
          <ArrowRight className="shrink-0 text-cyan transition group-hover:translate-x-1" aria-hidden />
        </Link>
      </Reveal>
    </article>
  );
}
