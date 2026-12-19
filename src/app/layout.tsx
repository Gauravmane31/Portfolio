import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { Analytics } from '@vercel/analytics/react';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import './globals.css';
import { site } from '@/data/portfolio';
import Providers from '@/components/Providers';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import BackToTop from '@/components/BackToTop';

const homeTitle = 'Gaurav Mane — Software Engineer | C++ | Full-Stack Development | AI/ML';
const description =
  'Computer Science & Engineering student at Walchand College of Engineering, Sangli building full-stack web apps, AI/ML tools, and parallel C++20 systems.';

const GA_ID_PATTERN = /^(G|AW|GT|DC)-[A-Z0-9-]+$/i;

export const metadata: Metadata = {
  ...(site.url ? { metadataBase: new URL(site.url), alternates: { canonical: site.url } } : {}),
  title: { default: homeTitle, template: `%s | ${site.name}` },
  description,
  authors: [{ name: site.name }],
  creator: site.name,
  robots: { index: true, follow: true },
  openGraph: {
    title: homeTitle,
    description,
    type: 'website',
    siteName: site.name,
    locale: 'en_US',
    ...(site.url ? { url: site.url } : {}),
  },
  twitter: {
    card: 'summary_large_image',
    title: homeTitle,
    description,
  },
};
export const viewport: Viewport = { themeColor: '#04111D', colorScheme: 'dark' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const rawGa = process.env.NEXT_PUBLIC_GA_ID?.trim();
  const ga = rawGa && GA_ID_PATTERN.test(rawGa) ? rawGa : null;

  return (
    <html lang="en">
      <body>
        <a
          href="#main"
          className="sr-only z-[100] rounded-lg bg-cyan px-4 py-2 font-medium text-navy focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <Providers>
          <Navbar />
          <main id="main">{children}</main>
          <Footer />
          <BackToTop />
        </Providers>
        <Analytics />
        {ga && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${ga}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
