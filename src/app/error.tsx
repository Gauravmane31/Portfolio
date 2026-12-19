'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { reportError } from '@/lib/monitoring/errorReporter';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error, { boundary: 'app/error.tsx' });
  }, [error]);

  return (
    <section className="mx-auto flex min-h-[70svh] max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink">
        Unable to load this view
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-muted">
        An unexpected error occurred. You can retry loading this page or return to the homepage.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-cyan px-5 py-2.5 text-sm font-medium text-navy transition hover:shadow-glow"
        >
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-medium text-ink transition hover:border-cyan/60"
        >
          Return home
        </Link>
      </div>
    </section>
  );
}
