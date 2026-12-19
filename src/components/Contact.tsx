'use client';
import { Mail, Phone } from 'lucide-react';
import { site, socials } from '@/data/portfolio';
import Section from './Section';
import ContactForm from './ContactForm';
import SocialIcon from './SocialIcon';

export default function Contact() {
  return (
    <Section id="contact" eyebrow="10 · Contact" title="Let’s build something impactful.">
      <div className="relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#101A2D]/45 p-4 sm:p-8">
        <div className="pointer-events-none absolute -right-28 -top-28 h-80 w-80 rounded-full bg-violet/10 blur-[100px]" aria-hidden />
        <div className="relative grid min-w-0 gap-8 lg:grid-cols-2 lg:gap-10">
          <div className="min-w-0 space-y-6">
            <ul className="space-y-4">
              <li>
                <a href={`mailto:${site.email}`} className="card group flex min-w-0 items-center gap-3.5 p-4 hover:shadow-glow sm:gap-4">
                  <Mail className="shrink-0 text-cyan" aria-hidden />
                  <span className="min-w-0 break-all text-sm sm:break-words sm:text-base">
                    <span className="block font-mono text-xs text-muted">Email</span>
                    {site.email}
                  </span>
                </a>
              </li>
              <li>
                <a
                  href={`tel:${site.phone.replace(/[^+\d]/g, '')}`}
                  className="card group flex min-w-0 items-center gap-3.5 p-4 hover:shadow-glow sm:gap-4"
                >
                  <Phone className="shrink-0 text-cyan" aria-hidden />
                  <span className="min-w-0 break-words text-sm sm:text-base">
                    <span className="block font-mono text-xs text-muted">Phone</span>
                    {site.phone}
                  </span>
                </a>
              </li>
            </ul>
            <ul className="flex flex-wrap gap-3" aria-label="Social profiles">
              {socials
                .filter((s) => s.href && ['github', 'linkedin', 'codolio'].includes(s.key))
                .map((s) => (
                  <li key={s.key}>
                    <a
                      href={s.href!}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.label}
                      className="card flex h-11 w-11 items-center justify-center hover:text-cyan hover:shadow-glow sm:h-12 sm:w-12"
                    >
                      <SocialIcon k={s.key} size={20} />
                    </a>
                  </li>
                ))}
            </ul>
          </div>
          <div className="min-w-0">
            <ContactForm />
          </div>
        </div>
      </div>
    </Section>
  );
}
