'use client';

import Section from './Section';
import GalleryGrid from './gallery/GalleryGrid';

export default function PhotoGallery() {
  return (
    <Section
      id="gallery"
      eyebrow="08 · Photo Gallery"
      title="Photo Gallery"
      intro="Moments from leadership initiatives, engineering events, and campus life."
    >
      <GalleryGrid />
    </Section>
  );
}
