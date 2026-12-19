'use client';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { about, site } from '@/data/portfolio';
import Section from './Section';

export default function About() {
  return (
    <Section id="about" eyebrow="01 · About" title="About Me">
      <div className="grid items-center gap-8 sm:gap-12 lg:grid-cols-[minmax(240px,320px)_1fr]">
        <motion.div
          whileHover={{ rotate: -1.5, scale: 1.02 }}
          className="relative mx-auto w-full max-w-[240px] sm:max-w-[290px] lg:max-w-xs"
        >
          <div className="pointer-events-none absolute -inset-2 rounded-3xl bg-gradient-to-br from-cyan/25 to-violet/25 blur-xl" aria-hidden />
          <div className="glass relative aspect-[4/5] overflow-hidden rounded-3xl">
            {site.profileImage ? (
              <Image
                src={site.profileImage}
                alt={`Portrait of ${site.name}`}
                fill
                priority
                unoptimized
                sizes="(max-width: 640px) 240px, 320px"
                className="object-cover object-top"
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-4 text-center" role="img" aria-label="Profile photo placeholder">
                <span className="font-mono text-6xl font-bold text-cyan sm:text-7xl">{site.initials}</span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-muted">TODO · add public/profile.jpg</span>
              </div>
            )}
          </div>
        </motion.div>

        <div className="min-w-0">
          <div className="space-y-4 text-[clamp(0.98rem,1.45vw,1.125rem)] leading-relaxed text-ink/85 sm:space-y-5">
            {about.paragraphs.map((p) => (
              <p key={p} className="break-words">{p}</p>
            ))}
          </div>
          <ul className="mt-7 flex flex-wrap gap-2.5 sm:mt-8 sm:gap-3" aria-label="Interests">
            {about.interests.map((i) => (
              <motion.li key={i} whileHover={{ y: -3 }} className="chip border-cyan/30 text-cyan">
                {i}
              </motion.li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}
