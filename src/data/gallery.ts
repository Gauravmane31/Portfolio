/**
 * Centralized manifest for the Photo Gallery section.
 *
 * Adding new photos later:
 * 1. Drop image files into `public/images/gallery/` (e.g. `techumen-session.jpg`).
 * 2. Add or update an entry in `galleryItems` with `src: '/images/gallery/your-file.jpg'`,
 *    meaningful `alt`, `caption`, `category`, and optional `featured` / `aspect` / `date`.
 */

export type GalleryCategory = 'All' | 'Leadership' | 'Events' | 'Engineering' | 'Campus';

export interface GalleryItem {
  id: string;
  src: string | null;
  alt: string;
  caption: string;
  category: Exclude<GalleryCategory, 'All'>;
  featured?: boolean;
  aspect?: 'landscape' | 'portrait' | 'wide';
  date?: string;
  expectedPath?: string;
}

export const galleryCategories: GalleryCategory[] = ['All', 'Leadership', 'Events', 'Engineering', 'Campus'];

export const galleryItems: GalleryItem[] = [
  {
    id: 'gallery-slot-1',
    src: null,
    alt: 'Featured leadership or technical event moment placeholder',
    caption: 'Editable caption — replace with event title or moment once photo is added.',
    category: 'Leadership',
    featured: true,
    aspect: 'wide',
    expectedPath: 'public/images/gallery/',
  },
  {
    id: 'gallery-slot-2',
    src: null,
    alt: 'Community session or workshop photograph placeholder',
    caption: 'Editable caption — describe the session, workshop, or community activity.',
    category: 'Events',
    aspect: 'portrait',
    expectedPath: 'public/images/gallery/',
  },
  {
    id: 'gallery-slot-3',
    src: null,
    alt: 'Engineering build or hackathon photograph placeholder',
    caption: 'Editable caption — add context about the hackathon or engineering milestone.',
    category: 'Engineering',
    aspect: 'landscape',
    expectedPath: 'public/images/gallery/',
  },
  {
    id: 'gallery-slot-4',
    src: null,
    alt: 'Campus chapter collaboration photograph placeholder',
    caption: 'Editable caption — add description of the team or campus photograph.',
    category: 'Campus',
    aspect: 'landscape',
    expectedPath: 'public/images/gallery/',
  },
  {
    id: 'gallery-slot-5',
    src: null,
    alt: 'Technical presentation or mentorship photograph placeholder',
    caption: 'Editable caption — add details for this presentation or mentoring photo.',
    category: 'Leadership',
    aspect: 'portrait',
    expectedPath: 'public/images/gallery/',
  },
  {
    id: 'gallery-slot-6',
    src: null,
    alt: 'Additional personal photography slot placeholder',
    caption: 'Editable caption — add caption matching your uploaded photograph.',
    category: 'Events',
    aspect: 'wide',
    expectedPath: 'public/images/gallery/',
  },
];
