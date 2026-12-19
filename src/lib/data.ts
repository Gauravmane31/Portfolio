import 'server-only';
import { getPublicClient } from '@/lib/supabase/client';
import { projects as staticProjects, type Project } from '@/data/portfolio';

export type Testimonial = { id: string; author: string; role: string | null; quote: string; avatar_url: string | null };

export async function getApprovedTestimonials(): Promise<Testimonial[]> {
  const db = getPublicClient();
  if (!db) return [];
  const { data, error } = await db
    .from('testimonials')
    .select('id, author, role, quote, avatar_url')
    .eq('approved', true)
    .order('created_at', { ascending: false });
  if (error) {
    console.error('[data] getApprovedTestimonials failed:', error.message);
    return [];
  }
  return data ? (data as Testimonial[]) : [];
}

/** Static config is the source of truth; DB rows (edited in /admin) can override links and images. */
export async function getProjects(): Promise<Project[]> {
  const db = getPublicClient();
  if (!db) return staticProjects;
  const { data, error } = await db.from('projects').select('slug, github_url, live_url, image_paths');
  if (error) {
    console.error('[data] getProjects failed:', error.message);
    return staticProjects;
  }
  if (!data) return staticProjects;
  return staticProjects.map((p) => {
    const row = data.find((r) => r.slug === p.slug);
    return row
      ? {
          ...p,
          github: row.github_url || p.github,
          live: row.live_url || p.live,
          images: Array.isArray(row.image_paths) && row.image_paths.length ? row.image_paths : p.images,
        }
      : p;
  });
}
