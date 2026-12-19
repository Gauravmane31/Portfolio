import Hero from '@/components/Hero';
import About from '@/components/About';
import Skills from '@/components/Skills';
import Projects from '@/components/Projects';
import Experience from '@/components/Experience';
import Education from '@/components/Education';
import Achievements from '@/components/Achievements';
import Leadership from '@/components/Leadership';
import PhotoGallery from '@/components/PhotoGallery';
import Testimonials from '@/components/Testimonials';
import Contact from '@/components/Contact';
import { getProjects } from '@/lib/data';
import { site, socials } from '@/data/portfolio';

export const revalidate = 60;

export default async function Home() {
  const projects = await getProjects();
  const sameAs = socials.filter((s) => s.href).map((s) => s.href as string);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        name: site.name,
        description:
          'B.Tech Computer Science and Engineering student interested in full-stack development, AI/ML, systems engineering, and competitive programming.',
        email: site.email,
        ...(site.url ? { url: site.url } : {}),
        alumniOf: {
          '@type': 'CollegeOrUniversity',
          name: site.college,
        },
        sameAs,
      },
      {
        '@type': 'WebSite',
        name: `${site.name} — Portfolio`,
        description: site.tagline,
        ...(site.url ? { url: site.url } : {}),
      },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Hero />
      <About />
      <Skills />
      <Projects projects={projects} />
      <Experience />
      <Education />
      <Achievements />
      <Leadership />
      <PhotoGallery />
      <Testimonials />
      <Contact />
    </>
  );
}
