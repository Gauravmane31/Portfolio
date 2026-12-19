'use client';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Code2, Cpu, Database, Layout, Server, Wrench, type LucideIcon } from 'lucide-react';
import { skillCategories } from '@/data/portfolio';
import Section from './Section';

const icons: Record<string, LucideIcon> = { code: Code2, layout: Layout, server: Server, database: Database, wrench: Wrench, cpu: Cpu };

export default function Skills() {
  const [active, setActive] = useState('All');
  const tabs = ['All', ...skillCategories.map((c) => c.name)];
  const shown = active === 'All' ? skillCategories : skillCategories.filter((c) => c.name === active);

  return (
    <Section id="skills" eyebrow="02 · Skills" title="Technical Ecosystem" intro="Explore the tools and engineering foundations behind the work.">
      <div role="group" aria-label="Filter skills by category" className="mb-8 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            aria-pressed={active === t}
            onClick={() => setActive(t)}
            className={`relative min-h-[40px] rounded-full px-3.5 py-1.5 font-mono text-xs transition-colors sm:px-4 ${
              active === t ? 'text-navy' : 'border border-white/10 text-muted hover:text-ink'
            }`}
          >
            {active === t && (
              <motion.span
                layoutId="skill-tab"
                className="absolute inset-0 rounded-full bg-cyan shadow-glow"
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative">{t}</span>
          </button>
        ))}
      </div>

      <motion.ul layout className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        <AnimatePresence mode="popLayout">
          {shown.map((cat) => {
            const Icon = icons[cat.icon] ?? Code2;
            return (
              <motion.li
                key={cat.name}
                layout
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="card group relative min-w-0 overflow-hidden p-5 sm:p-6"
              >
                <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full border border-cyan/10 transition-transform duration-500 group-hover:scale-125" />
                <div className="mb-4 flex min-w-0 items-center gap-3">
                  <span className="shrink-0 rounded-lg border border-cyan/30 p-2 text-cyan transition group-hover:bg-cyan group-hover:text-navy group-hover:shadow-glow">
                    <Icon size={20} aria-hidden />
                  </span>
                  <h3 className="min-w-0 break-words font-semibold">{cat.name}</h3>
                </div>
                <ul className="flex flex-wrap gap-2">
                  {cat.skills.map((s) => (
                    <motion.li key={s} whileHover={{ y: -2 }} className="chip transition-colors hover:border-cyan/50 hover:text-cyan">
                      {s}
                    </motion.li>
                  ))}
                </ul>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </motion.ul>
    </Section>
  );
}
