import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getConfiguredSiteUrl } from '@/lib/seo';
import { site } from '@/data/portfolio';

describe('Resume & SEO Configuration', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('points site.resumeUrl to the actual resume PDF inside public/', () => {
    expect(site.resumeUrl).toBe('/images/resume/Gaurav_mane_CSE1.pdf');
    const diskPath = path.resolve(process.cwd(), 'public', site.resumeUrl.replace(/^\/+/, ''));
    expect(fs.existsSync(diskPath)).toBe(true);
    const bytes = fs.readFileSync(diskPath);
    expect(bytes.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(bytes.subarray(Math.max(0, bytes.length - 64)).toString('latin1')).toContain('%%EOF');
  });

  it('rejects unset, malformed, and placeholder domains while accepting real origins', () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    expect(getConfiguredSiteUrl()).toBeNull();

    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://example.com');
    expect(getConfiguredSiteUrl()).toBeNull();

    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://your-domain.com');
    expect(getConfiguredSiteUrl()).toBeNull();

    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'not-a-url');
    expect(getConfiguredSiteUrl()).toBeNull();

    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://gauravmane.dev/');
    expect(getConfiguredSiteUrl()).toBe('https://gauravmane.dev');
  });

  it('never emits fake example.com URLs in sitemap or robots when domain is unconfigured', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', '');
    vi.resetModules();
    const { default: sitemap } = await import('@/app/sitemap');
    const { default: robots } = await import('@/app/robots');

    expect(sitemap()).toEqual([]);
    const r = robots();
    expect(r.sitemap).toBeUndefined();
    expect(r.rules).toMatchObject({ allow: '/', disallow: ['/admin', '/auth'] });
  });

  it('emits full canonical URLs in sitemap and robots when NEXT_PUBLIC_SITE_URL is configured', async () => {
    vi.stubEnv('NEXT_PUBLIC_SITE_URL', 'https://gauravmane.dev');
    vi.resetModules();
    const { default: sitemap } = await import('@/app/sitemap');
    const { default: robots } = await import('@/app/robots');

    const entries = sitemap();
    expect(entries.map((e) => e.url)).toEqual([
      'https://gauravmane.dev',
      'https://gauravmane.dev/projects/skill-lens',
      'https://gauravmane.dev/projects/resume-screening-ranking',
      'https://gauravmane.dev/projects/forgesim',
      'https://gauravmane.dev/work/shree-balaji-bhel',
    ]);
    expect(robots().sitemap).toBe('https://gauravmane.dev/sitemap.xml');
  });
});
