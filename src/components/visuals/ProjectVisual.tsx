'use client';

import { motion } from 'framer-motion';

export default function ProjectVisual({ slug }: { slug: string }) {
  if (slug === 'forgesim') {
    const nodes = [
      [18, 24],
      [42, 16],
      [68, 28],
      [30, 48],
      [58, 48],
      [82, 56],
      [44, 76],
      [72, 82],
    ];
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-cyan/15 bg-[#080d1b]">
        <div className="technical-grid absolute inset-0" />
        <svg className="absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          {[
            [18, 24, 42, 16],
            [42, 16, 68, 28],
            [18, 24, 30, 48],
            [42, 16, 58, 48],
            [68, 28, 82, 56],
            [30, 48, 44, 76],
            [58, 48, 44, 76],
            [58, 48, 72, 82],
            [82, 56, 72, 82],
          ].map((l, i) => (
            <motion.line
              key={i}
              x1={l[0]}
              y1={l[1]}
              x2={l[2]}
              y2={l[3]}
              stroke={i % 3 === 0 ? '#55D9F5' : '#9885FF'}
              strokeOpacity=".38"
              strokeWidth=".35"
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              transition={{ delay: i * 0.05, duration: 0.8 }}
            />
          ))}
        </svg>
        {nodes.map(([x, y], i) => (
          <motion.div
            key={i}
            className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-sm border border-cyan/60 bg-navy sm:h-3 sm:w-3"
            style={{ left: `${x}%`, top: `${y}%` }}
            animate={{
              boxShadow: ['0 0 0 rgba(85,217,245,0)', '0 0 18px rgba(85,217,245,.8)', '0 0 0 rgba(85,217,245,0)'],
            }}
            transition={{ duration: 2.4, delay: i * 0.22, repeat: Infinity }}
          />
        ))}
        <div className="absolute bottom-2.5 left-2.5 rounded-md border border-white/10 bg-navy/85 px-2 py-1 font-mono text-[9px] text-cyan sm:bottom-3 sm:left-3">
          TECHNICAL VISUALIZATION · DAG / 8 WORKERS
        </div>
      </div>
    );
  }
  if (slug === 'skill-lens') {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-cyan/15 bg-[#080d1b] p-3 sm:p-5">
        <div className="technical-grid absolute inset-0" />
        <div className="relative grid h-full min-w-0 grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] gap-2 sm:gap-3">
          <div className="min-w-0 overflow-hidden rounded-lg border border-white/10 bg-navy/75 p-2 sm:p-3">
            <div className="mb-2 flex gap-1 sm:mb-3">
              <i className="h-2 w-2 rounded-full bg-red-400/60" />
              <i className="h-2 w-2 rounded-full bg-yellow-300/60" />
              <i className="h-2 w-2 rounded-full bg-cyan/60" />
            </div>
            {['function assess(candidate) {', '  const score = ai.evaluate();', '  return skillGap(score);', '}'].map((line, i) => (
              <motion.p
                key={line}
                initial={{ opacity: 0, x: -8 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.14 }}
                className="mt-1 truncate font-mono text-[8px] text-muted sm:mt-2 sm:text-[11px]"
              >
                <span className="mr-1.5 text-cyan/50 sm:mr-2">{i + 1}</span>
                {line}
              </motion.p>
            ))}
          </div>
          <div className="grid min-w-0 gap-2 sm:gap-3">
            <div className="min-w-0 overflow-hidden rounded-lg border border-violet/20 bg-violet/[0.04] p-2 sm:p-3">
              <p className="truncate font-mono text-[8px] text-muted sm:text-[9px]">ASSESSMENT</p>
              <motion.div className="mt-2 h-1.5 rounded-full bg-cyan sm:mt-3" initial={{ width: 0 }} whileInView={{ width: '78%' }} />
            </div>
            <div className="grid min-w-0 grid-cols-2 gap-1.5 sm:gap-2">
              {['37 APIs', '11 tables'].map((v) => (
                <div
                  key={v}
                  className="flex min-w-0 items-center justify-center truncate rounded-lg border border-white/10 p-1.5 text-center font-mono text-[8px] text-cyan sm:p-2 sm:text-[9px]"
                >
                  {v}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-violet/15 bg-[#080d1b] p-3 sm:p-5">
      <div className="technical-grid absolute inset-0" />
      <div className="relative flex h-full min-w-0 items-center gap-2.5 sm:gap-4">
        <div className="w-[42%] min-w-0 space-y-1.5 sm:space-y-2">
          {[72, 58, 84].map((w, i) => (
            <motion.div
              key={i}
              className="rounded border border-violet/20 bg-violet/[0.04] p-1.5 sm:p-2"
              animate={{ x: [0, 4, 0] }}
              transition={{ duration: 3 + i, repeat: Infinity }}
            >
              <div className="h-1.5 rounded bg-violet/30" style={{ width: `${w}%` }} />
            </motion.div>
          ))}
        </div>
        <motion.div
          className="h-px flex-1 bg-gradient-to-r from-violet/60 to-cyan/60"
          animate={{ scaleX: [0.2, 1, 0.2] }}
          transition={{ duration: 3, repeat: Infinity }}
        />
        <div className="w-[40%] min-w-0 overflow-hidden rounded-lg border border-cyan/20 bg-cyan/[0.035] p-2 sm:p-3">
          <p className="truncate font-mono text-[8px] text-muted sm:text-[9px]">RANKING</p>
          {[94, 86, 79].map((v, i) => (
            <div key={v} className="mt-2 flex items-center gap-1.5 font-mono text-[8px] sm:mt-3 sm:gap-2 sm:text-[9px]">
              <span className="shrink-0 text-cyan">0{i + 1}</span>
              <div className="h-1 flex-1 bg-white/10">
                <motion.div className="h-full bg-cyan" initial={{ width: 0 }} whileInView={{ width: `${v}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
