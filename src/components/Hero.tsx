'use client';
import { motion } from 'framer-motion';
import { ArrowDown, Download } from 'lucide-react';
import { getSocial, heroMetrics, site } from '@/data/portfolio';
import { fadeIn, slideUp, stagger } from '@/lib/motion';
import { useIntro } from './IntroContext';
import GlowButton from './GlowButton';
import CountUp from './CountUp';
import SocialIcon from './SocialIcon';
import HeroVisual from './visuals/HeroVisual';

export default function Hero() {
  const { ready } = useIntro();
  const gh = getSocial('github');
  const li = getSocial('linkedin');
  const words = site.tagline.split(' ');

  return (
    <section
      id="home"
      aria-labelledby="home-title"
      className="relative flex min-h-[100svh] items-center overflow-hidden px-4 pb-14 pt-24 sm:px-8 sm:pb-16 sm:pt-28"
    >
      <div className="technical-grid absolute inset-0 opacity-50" aria-hidden />
      <div className="pointer-events-none absolute left-[8%] top-[18%] h-52 w-52 rounded-full bg-cyan/[0.07] blur-[110px] sm:h-64 sm:w-64" aria-hidden />

      <motion.div
        className="relative mx-auto grid w-full max-w-7xl items-center gap-10 lg:grid-cols-[1.04fr_.96fr] lg:gap-8 xl:grid-cols-[1.02fr_.98fr] xl:gap-12 2xl:max-w-[90rem]"
        variants={stagger(0.14, 0.1)}
        initial="hidden"
        animate={ready ? 'show' : 'hidden'}
      >
        <div className="min-w-0">
          <motion.p variants={slideUp} className="eyebrow flex items-center gap-3">
            <span className="h-px w-6 bg-cyan sm:w-8" />
            Hello, I’m
          </motion.p>
          <motion.h1
            id="home-title"
            variants={slideUp}
            className="mt-4 break-words pb-2 text-[clamp(2.35rem,8.2vw,6.8rem)] font-semibold leading-[0.94] tracking-[-0.045em] sm:mt-5"
          >
            <span className="block">{site.name.split(' ')[0]}</span>{' '}
            <span className="text-gradient block">{site.name.split(' ').slice(1).join(' ')}</span>
          </motion.h1>
          <motion.p variants={slideUp} className="mt-4 font-mono text-[clamp(0.85rem,1.4vw,1rem)] text-violet sm:mt-5">
            {site.role}
          </motion.p>

          <motion.p
            variants={stagger(0.07)}
            className="mt-5 max-w-2xl text-[clamp(1.2rem,3vw,2.25rem)] font-medium leading-tight text-ink/95 sm:mt-6"
            aria-label={site.tagline}
          >
            {words.map((w, i) => (
              <motion.span key={i} variants={fadeIn} aria-hidden className="mr-[0.28em] inline-block">
                {w}
              </motion.span>
            ))}
          </motion.p>

          <motion.div variants={slideUp} className="mt-7 flex flex-wrap gap-3 sm:mt-8">
            <GlowButton href={site.resumeUrl} variant="primary" download>
              <Download size={16} aria-hidden /> Download Resume
            </GlowButton>
            <GlowButton href={gh.href}>
              <SocialIcon k="github" size={16} /> GitHub
            </GlowButton>
            <GlowButton href={li.href}>
              <SocialIcon k="linkedin" size={16} /> LinkedIn
            </GlowButton>
          </motion.div>

          <motion.dl variants={slideUp} className="mt-8 grid max-w-2xl grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2">
            {heroMetrics.map((m) => (
              <div key={m.label} className="min-w-0 border-l border-cyan/30 pl-4">
                <dt className="mt-1 text-xs text-muted">{m.label}</dt>
                <dd className="font-mono text-[clamp(1.85rem,4vw,2.5rem)] font-bold text-cyan">
                  <CountUp value={m.value} decimals={m.decimals} suffix={m.suffix} />
                </dd>
              </div>
            ))}
          </motion.dl>
        </div>

        <motion.div variants={slideUp} className="w-full min-w-0">
          <HeroVisual />
        </motion.div>
      </motion.div>

      <motion.a
        href="#about"
        aria-label="Scroll to About"
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 text-muted hover:text-cyan lg:block"
        animate={{ y: [0, 8, 0] }}
        transition={{ repeat: Infinity, duration: 2 }}
      >
        <ArrowDown size={22} />
      </motion.a>
    </section>
  );
}
