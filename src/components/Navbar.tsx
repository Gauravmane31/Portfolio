'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { navItems, site } from '@/data/portfolio';

export default function Navbar() {
  const [active, setActive] = useState<string>('home');
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const els = navItems.map((n) => document.getElementById(n.id)).filter(Boolean) as HTMLElement[];
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-40% 0px -55% 0px' },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background,border] duration-300 ${
        scrolled
          ? 'border-b border-cyan/[0.14] bg-[#071C2B]/80 shadow-[0_12px_40px_-28px_rgba(84,223,242,.5)] backdrop-blur-xl'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between px-4 sm:px-8 2xl:max-w-[90rem]"
      >
        <Link
          href="/#home"
          className="inline-flex min-h-[44px] items-center font-mono text-base font-bold text-cyan sm:text-lg"
          aria-label={`${site.name} – home`}
        >
          {'<'}GM{' />'}
        </Link>

        <ul className="hidden items-center gap-0.5 xl:flex 2xl:gap-1.5">
          {navItems.map((n) => (
            <li key={n.id}>
              <Link
                href={`/#${n.id}`}
                aria-current={active === n.id ? 'true' : undefined}
                className={`group relative block whitespace-nowrap px-2.5 py-2 font-mono text-xs transition-colors 2xl:px-3 2xl:text-[13px] ${
                  active === n.id ? 'text-cyan' : 'text-muted hover:text-ink'
                }`}
              >
                {n.label}
                {active === n.id ? (
                  <motion.span layoutId="nav-underline" className="absolute inset-x-2 -bottom-0.5 h-px bg-cyan shadow-glow" />
                ) : (
                  <span className="absolute inset-x-2 -bottom-0.5 h-px origin-left scale-x-0 bg-ink/50 transition-transform group-hover:scale-x-100" />
                )}
              </Link>
            </li>
          ))}
        </ul>

        <button
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-ink hover:bg-white/5 xl:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.ul
            id="mobile-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="max-h-[calc(100svh-4rem)] overflow-y-auto border-t border-white/10 bg-[#04111D]/95 px-4 pb-3 backdrop-blur-xl sm:px-8 xl:hidden"
          >
            {navItems.map((n) => (
              <li key={n.id}>
                <Link
                  href={`/#${n.id}`}
                  onClick={() => setOpen(false)}
                  className={`flex min-h-[44px] items-center py-2.5 font-mono text-sm ${
                    active === n.id ? 'text-cyan' : 'text-muted hover:text-ink'
                  }`}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </header>
  );
}
