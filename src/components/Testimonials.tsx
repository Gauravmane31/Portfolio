import { getApprovedTestimonials } from '@/lib/data';
import TestimonialsView from './TestimonialsView';

/** Server Component: fetches approved testimonials; empty state shown when none exist. */
export default async function Testimonials() {
  return <TestimonialsView items={await getApprovedTestimonials()} />;
}
