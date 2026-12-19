import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('@/app/actions/contact', () => ({ sendContact: vi.fn() }));
// Next.js bundles a React canary with form hooks; stock React 18 in jsdom lacks them.
vi.mock('react-dom', async (orig) => ({
  ...(await orig<typeof import('react-dom')>()),
  useFormState: (_a: unknown, init: unknown) => [init, vi.fn()],
  useFormStatus: () => ({ pending: false }),
}));
import ContactForm from '@/components/ContactForm';

describe('ContactForm', () => {
  it('renders all required fields and the submit button', () => {
    render(<ContactForm />);
    for (const label of ['Name', 'Email', 'Subject', 'Message']) {
      expect((screen.getByLabelText(label) as HTMLInputElement).required).toBe(true);
    }
    expect(screen.getByRole('button', { name: /send message/i })).toBeTruthy();
  });
});
