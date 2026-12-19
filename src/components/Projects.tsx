import type { Project } from '@/data/portfolio';
import Section from './Section';
import ProjectCard from './ProjectCard';
import Reveal from './Reveal';

export default function Projects({ projects }: { projects: Project[] }) {
  return (
    <Section id="projects" eyebrow="03 · Projects" title="Featured Work" intro="Three projects spanning AI, NLP and systems programming. Open any card for the full case study.">
      <div className="space-y-10">
        {projects.map((p, i) => (
          <Reveal key={p.slug}><ProjectCard project={p} index={i} /></Reveal>
        ))}
      </div>
    </Section>
  );
}
