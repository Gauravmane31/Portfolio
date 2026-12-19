'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';

type Props = {
  href?: string | null;
  children: React.ReactNode;
  variant?: 'primary' | 'ghost';
  type?: 'button' | 'submit';
  disabled?: boolean;
  download?: boolean;
  todoLabel?: string;
  className?: string;
};

/** Button/link with scale hover and a cursor-following glow (desktop). href === null renders a disabled TODO state. */
export default function GlowButton({
  href,
  children,
  variant = 'ghost',
  type = 'button',
  disabled,
  download,
  todoLabel,
  className = '',
}: Props) {
  const base =
    'glow-follow inline-flex min-h-[44px] max-w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-[box-shadow,background,border] duration-300 sm:px-5 ';
  const look =
    variant === 'primary'
      ? 'bg-cyan text-navy hover:shadow-glow'
      : 'border border-white/15 bg-white/5 text-ink hover:border-cyan/60 hover:shadow-glow';
  const follow = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  const inner = (
    <motion.span
      onMouseMove={follow}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      className={`${base}${look} ${className}`}
    >
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </motion.span>
  );

  if (href === null) {
    return (
      <span
        aria-disabled="true"
        title={todoLabel ?? 'TODO: link not provided yet'}
        className={`${base}cursor-not-allowed border border-dashed border-white/15 text-muted/70 ${className}`}
      >
        {children}
        <span className="font-mono text-[10px] uppercase tracking-wider text-violet">TODO</span>
      </span>
    );
  }
  if (href && download) {
    return (
      <a href={href} download className="inline-block max-w-full rounded-xl">
        {inner}
      </a>
    );
  }
  if (href?.startsWith('/') || href?.startsWith('#')) {
    return (
      <Link href={href} className="inline-block max-w-full rounded-xl">
        {inner}
      </Link>
    );
  }
  if (href) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className="inline-block max-w-full rounded-xl">
        {inner}
      </a>
    );
  }
  return (
    <button type={type} disabled={disabled} className="inline-block max-w-full rounded-xl disabled:opacity-60">
      {inner}
    </button>
  );
}
