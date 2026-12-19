'use client';
import { motion } from 'framer-motion';
import { ArrowUpRight, GitPullRequest, Medal, Star, Trophy, type LucideIcon } from 'lucide-react';
import { achievementStats, achievements, socials } from '@/data/portfolio';
import { slideUp, stagger, viewportOnce } from '@/lib/motion';
import Section from './Section';
import CountUp from './CountUp';
import SocialIcon from './SocialIcon';

const icons: Record<string, LucideIcon> = { star: Star, trophy: Trophy, medal: Medal, git: GitPullRequest };

export default function Achievements() {
  return (
    <Section id="achievements" eyebrow="06 · Achievements" title="Achievements & Profiles">
      <dl className="grid gap-4 sm:grid-cols-2">
        {achievementStats.map((s) => (
          <div key={s.label} className="card min-w-0 p-5 text-center sm:p-6">
            <dd className="font-mono text-[clamp(2.25rem,4.5vw,3rem)] font-bold text-cyan">
              <CountUp value={s.value} decimals={s.decimals} suffix={s.suffix} />
            </dd>
            <dt className="mt-2 break-words text-sm text-ink/90">{s.label}</dt>
            {s.sub && <p className="mt-1 break-words font-mono text-xs text-muted">{s.sub}</p>}
          </div>
        ))}
      </dl>

      <motion.ul
        variants={stagger(0.08)}
        initial="hidden"
        whileInView="show"
        viewport={viewportOnce}
        className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
      >
        {achievements.map((a) => {
          const Icon = icons[a.icon] ?? Medal;
          return (
            <motion.li key={a.title} variants={slideUp} whileHover={{ y: -4 }} className="card flex min-w-0 gap-3.5 p-4 sm:gap-4 sm:p-5">
              <span className="h-fit shrink-0 rounded-lg border border-violet/40 p-2 text-violet">
                <Icon size={20} aria-hidden />
              </span>
              <div className="min-w-0">
                <h3 className="break-words font-medium">{a.title}</h3>
                {a.detail && <p className="mt-1 break-words text-sm text-muted">{a.detail}</p>}
              </div>
            </motion.li>
          );
        })}
      </motion.ul>

      <h3 className="mb-4 mt-12 font-mono text-sm text-muted sm:mt-14">Profiles</h3>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {socials
          .filter((s) => s.href)
          .map((s) => (
            <li key={s.key} className="min-w-0">
              <a
                href={s.href!}
                target="_blank"
                rel="noopener noreferrer"
                className="card group flex min-h-[56px] min-w-0 items-center justify-between gap-3 p-4 hover:border-cyan/40 hover:shadow-glow"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="shrink-0 rounded-lg border border-cyan/25 bg-cyan/5 p-2 text-cyan">
                    <SocialIcon k={s.key} size={18} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-ink group-hover:text-cyan">{s.label}</p>
                    {s.handle && <p className="truncate font-mono text-xs text-muted">{s.handle}</p>}
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs text-cyan">
                  Visit Profile <ArrowUpRight size={14} aria-hidden />
                </span>
              </a>
            </li>
          ))}
      </ul>
    </Section>
  );
}
