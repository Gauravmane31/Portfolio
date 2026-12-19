import Link from 'next/link';

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[70svh] max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <p className="eyebrow">404 · Not Found</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-4 text-sm leading-relaxed text-muted">
        The page you are looking for doesn’t exist or may have moved.
      </p>
      <Link
        href="/"
        className="mt-8 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-cyan px-5 py-2.5 text-sm font-medium text-navy transition hover:shadow-glow"
      >
        Back to homepage
      </Link>
    </section>
  );
}
