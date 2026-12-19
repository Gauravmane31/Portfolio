import { site, socials } from '@/data/portfolio';
import SocialIcon from './SocialIcon';

export default function Footer() {
  return (
    <footer className="border-t border-white/5 px-4 py-10 sm:px-8">
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left 2xl:max-w-7xl">
        <p className="text-sm text-muted">
          © {new Date().getFullYear()} {site.name}. All rights reserved.
        </p>
        <ul className="flex flex-wrap justify-center gap-2">
          {socials
            .filter((s) => s.href)
            .map((s) => (
              <li key={s.key}>
                <a
                  href={s.href!}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-muted transition hover:text-cyan hover:shadow-glow"
                >
                  <SocialIcon k={s.key} />
                </a>
              </li>
            ))}
        </ul>
      </div>
    </footer>
  );
}
