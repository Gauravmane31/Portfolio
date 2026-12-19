'use client';
import { motion } from 'framer-motion';
import { GraduationCap, School, Landmark } from 'lucide-react';
import { education } from '@/data/portfolio';
import { slideUp, viewportOnce } from '@/lib/motion';
import Section from './Section';

export default function Education() {
  return (
    <Section id="education" eyebrow="05 · Education" title="Education">
      <ol className="relative ml-4 space-y-8 border-l border-cyan/30 pl-6 sm:ml-5 sm:space-y-10 sm:pl-9">
        {education.map((e) => {
          const Icon = e.icon === 'university' ? GraduationCap : School;
          return (
            <motion.li key={e.school} variants={slideUp} initial="hidden" whileInView="show" viewport={viewportOnce} className="relative min-w-0">
              <span className="absolute -left-6 top-5 flex h-8 w-8 -translate-x-1/2 items-center justify-center rounded-full border border-cyan/50 bg-navy text-cyan shadow-glow sm:-left-9 sm:h-9 sm:w-9">
                <Icon size={16} aria-hidden />
              </span>
              <div className="card min-w-0 p-4 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="min-w-0 break-words text-[clamp(1rem,1.8vw,1.15rem)] font-semibold">{e.school}</h3>
                  <span className="shrink-0 font-mono text-xs text-muted">{e.period}</span>
                </div>
                <p className="mt-1 break-words text-sm text-ink/85 sm:text-base">{e.degree}</p>
                <p className="mt-3 inline-flex items-center gap-2 font-mono text-sm text-cyan">
                  <Landmark size={14} className="shrink-0" aria-hidden /> {e.score}
                </p>
              </div>
            </motion.li>
          );
        })}
      </ol>
    </Section>
  );
}
