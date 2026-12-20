'use client';
import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { ArrowUpRight, Github, ExternalLink } from 'lucide-react';
import type { Project } from '@/data/portfolio';
import GlowButton from './GlowButton';
import ProjectVisual from './visuals/ProjectVisual';

export default function ProjectCard({ project, index }: { project: Project; index: number }) {
  const reduce = useReducedMotion();
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const cover = project.screenshots.find((s) => Boolean(s.src)) ?? null;
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateY = useSpring(x, { stiffness: 150, damping: 18 });
  const rotateX = useSpring(y, { stiffness: 150, damping: 18 });

  const onMove = (e: React.MouseEvent<HTMLElement>) => {
    if (reduce || window.matchMedia('(pointer: coarse)').matches) return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set(((e.clientX - r.left) / r.width - 0.5) * 6);
    y.set(-((e.clientY - r.top) / r.height - 0.5) * 6);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.article
      onMouseMove={onMove}
      onMouseLeave={reset}
      style={{ rotateX, rotateY, transformPerspective: 1000 }}
      className={`card group relative grid min-w-0 gap-6 overflow-hidden p-4 sm:p-6 lg:grid-cols-2 lg:items-center lg:gap-8 lg:p-8 ${
        index % 2 ? 'lg:[&>div:first-child]:order-2' : ''
      }`}
    >
      <div className="relative min-w-0">
        {cover && cover.src && !imgFailed ? (
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-cyan/15 bg-[#04111D]">
            {!imgLoaded && (
              <div
                aria-hidden
                className="absolute inset-0 animate-pulse bg-gradient-to-br from-navy-800 via-cyan/[0.06] to-navy-800"
              />
            )}
            <Image
              src={cover.src}
              alt={cover.alt}
              fill
              unoptimized
              loading="lazy"
              sizes="(max-width: 1024px) 100vw, 560px"
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgFailed(true)}
              className={`object-contain transition-all duration-300 group-hover:scale-[1.015] ${
                imgLoaded ? 'opacity-100' : 'opacity-0'
              }`}
            />
          </div>
        ) : (
          <ProjectVisual slug={project.slug} />
        )}
        <div className="pointer-events-none absolute inset-0 flex items-end rounded-xl bg-gradient-to-t from-navy/90 via-transparent opacity-0 transition-opacity duration-300 group-focus-within:opacity-100 group-hover:opacity-100">
          <span className="m-4 inline-flex items-center gap-1 font-mono text-xs text-cyan">
            View case study <ArrowUpRight size={14} />
          </span>
        </div>
      </div>

      <div className="min-w-0">
        <p className="eyebrow">{project.category}</p>
        <h3 className="mt-2 break-words text-[clamp(1.25rem,2.4vw,1.6rem)] font-semibold leading-snug">
          <Link href={`/projects/${project.slug}`} className="after:absolute after:inset-0 after:content-['']">
            {project.title}
          </Link>
        </h3>
        <p className="mt-3 break-words text-[clamp(0.92rem,1.3vw,1rem)] leading-relaxed text-ink/85">{project.summary}</p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted marker:text-cyan">
          {project.bullets.map((b) => (
            <li key={b} className="break-words">{b}</li>
          ))}
        </ul>
        <ul className="mt-5 flex flex-wrap gap-2" aria-label="Tech stack">
          {project.tech.map((t) => (
            <li key={t} className="chip">{t}</li>
          ))}
        </ul>
        {(project.github || project.live) && (
          <div className="relative z-10 mt-6 flex flex-wrap gap-3">
            {project.github && (
              <GlowButton href={project.github}>
                <Github size={16} aria-hidden /> GitHub
              </GlowButton>
            )}
            {project.live && (
              <GlowButton href={project.live}>
                <ExternalLink size={16} aria-hidden /> {project.liveLabel}
              </GlowButton>
            )}
          </div>
        )}
      </div>
    </motion.article>
  );
}
