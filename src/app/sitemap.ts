import type { MetadataRoute } from 'next';
import { experience, projects, site } from '@/data/portfolio';

export default function sitemap(): MetadataRoute.Sitemap {
  // Never emit placeholder domains (like example.com) in sitemap.xml.
  if (!site.url) return [];
  const now = new Date();
  return [
    { url: site.url, lastModified: now, priority: 1 },
    ...projects.map((p) => ({
      url: `${site.url}/projects/${p.slug}`,
      lastModified: now,
      priority: 0.8,
    })),
    { url: `${site.url}/work/${experience.slug}`, lastModified: now, priority: 0.8 },
  ];
}
