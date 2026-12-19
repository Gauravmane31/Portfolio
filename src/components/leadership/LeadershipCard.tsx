'use client';

import { motion } from 'framer-motion';
import { Award, CalendarCheck2, Users } from 'lucide-react';
import type { LeadershipRole } from '@/data/portfolio';
import { slideUp, stagger, viewportOnce } from '@/lib/motion';
import CountUp from '@/components/CountUp';
import EventGallery from './EventGallery';

export default function LeadershipCard({ role }: { role: LeadershipRole }) {
  const isCurrent = role.status === 'current';

  return (
    <article
      className={`card min-w-0 p-5 sm:p-8 ${
        isCurrent ? 'border-aqua/30 shadow-[0_0_40px_-25px_rgba(84,229,208,0.45)]' : ''
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3.5">
          <span
            className={`mt-0.5 shrink-0 rounded-xl border p-2.5 ${
              isCurrent
                ? 'border-aqua/40 bg-aqua/10 text-aqua'
                : 'border-violet/35 bg-violet/10 text-violet'
            }`}
          >
            {isCurrent ? <Award size={20} aria-hidden /> : <Users size={20} aria-hidden />}
          </span>
          <div className="min-w-0">
            <h3 className="break-words text-lg font-semibold sm:text-xl">
              {role.designation} — {role.shortOrg}
            </h3>
            <p className={`mt-0.5 break-words font-mono text-xs sm:text-sm ${isCurrent ? 'text-aqua' : 'text-cyan'}`}>
              {role.organization}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1 font-mono text-xs ${
            isCurrent
              ? 'border-emerald-400/40 bg-emerald-400/10 text-emerald-300'
              : 'border-white/15 bg-white/5 text-muted'
          }`}
        >
          {isCurrent ? (
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" aria-hidden />
          ) : (
            <CalendarCheck2 size={13} aria-hidden />
          )}
          {role.statusLabel}
        </span>
      </div>

      <p className="mt-4 break-words text-sm leading-relaxed text-ink/85 sm:text-base">{role.description}</p>

      {role.responsibilities.length > 0 && (
        <ul className="mt-4 list-disc space-y-1.5 pl-5 text-sm text-muted marker:text-cyan">
          {role.responsibilities.map((item) => (
            <li key={item} className="break-words">{item}</li>
          ))}
        </ul>
      )}

      {role.stats.length > 0 && (
        <dl
          className={`mt-6 grid gap-3 sm:gap-4 ${
            role.stats.length === 1 ? 'sm:max-w-xs sm:grid-cols-1' : 'sm:grid-cols-3'
          }`}
        >
          {role.stats.map((s) => (
            <div key={s.label} className="min-w-0 rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <dd
                className={`font-mono text-[clamp(1.75rem,3.5vw,2rem)] font-bold ${
                  isCurrent ? 'text-aqua' : 'text-violet'
                }`}
              >
                <CountUp value={s.value} suffix={s.suffix} />
              </dd>
              <dt className="break-words text-sm text-muted">{s.label}</dt>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-8">
        <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-muted">
          {isCurrent ? 'Featured Initiative' : 'Key Activities'}
        </p>

        <motion.ol
          variants={stagger(0.1)}
          initial="hidden"
          whileInView="show"
          viewport={viewportOnce}
          className={`relative ml-2.5 space-y-6 border-l pl-5 sm:ml-4 sm:pl-8 ${
            isCurrent ? 'border-aqua/30' : 'border-violet/30'
          }`}
        >
          {role.events.map((event) => (
            <motion.li key={event.id} variants={slideUp} className="relative min-w-0">
              <span
                className={`absolute -left-5 top-5 h-3 w-3 -translate-x-1/2 rounded-full sm:-left-8 ${
                  isCurrent ? 'bg-aqua shadow-glow' : 'bg-violet shadow-glow-violet'
                }`}
              />
              <div className="rounded-2xl border border-white/10 bg-[#04111D]/55 p-4 sm:p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h4 className="break-words text-base font-semibold text-ink sm:text-lg">{event.title}</h4>
                  {event.subtitle && (
                    <span className="font-mono text-xs text-cyan">{event.subtitle}</span>
                  )}
                </div>

                <p className="mt-2 break-words text-sm leading-relaxed text-ink/80">{event.detail}</p>

                {event.highlights && event.highlights.length > 0 && (
                  <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-muted marker:text-cyan">
                    {event.highlights.map((h) => (
                      <li key={h} className="break-words">{h}</li>
                    ))}
                  </ul>
                )}

                {event.topics.length > 0 && (
                  <ul className="mt-3.5 flex flex-wrap gap-2" aria-label="Topics">
                    {event.topics.map((t) => (
                      <li key={t} className="chip">{t}</li>
                    ))}
                  </ul>
                )}

                <EventGallery items={event.gallery} eventTitle={event.title} />
              </div>
            </motion.li>
          ))}
        </motion.ol>
      </div>
    </article>
  );
}
