'use client';
import { useEffect, useRef } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { CheckCircle2, Loader2, Send, TriangleAlert } from 'lucide-react';
import { sendContact } from '@/app/actions/contact';
import type { ContactState } from '@/lib/validation';
import GlowButton from './GlowButton';

const initial: ContactState = { status: 'idle', message: '' };
const field =
  'w-full min-w-0 rounded-xl border border-white/10 bg-white/5 px-3.5 py-3 text-sm text-ink outline-none transition placeholder:text-muted/60 focus:border-cyan focus:shadow-glow aria-[invalid=true]:border-red-400/70 sm:px-4 sm:text-base';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <GlowButton type="submit" variant="primary" disabled={pending} className="w-full sm:w-auto">
      {pending ? (
        <>
          <Loader2 size={16} className="animate-spin" aria-hidden /> Sending…
        </>
      ) : (
        <>
          <Send size={16} aria-hidden /> Send Message
        </>
      )}
    </GlowButton>
  );
}

function FormFields({ state }: { state: ContactState }) {
  const { pending } = useFormStatus();

  const fields = [
    { name: 'name', label: 'Name', type: 'text', auto: 'name' },
    { name: 'email', label: 'Email', type: 'email', auto: 'email' },
    { name: 'subject', label: 'Subject', type: 'text', auto: 'off' },
  ] as const;

  return (
    <fieldset disabled={pending} aria-busy={pending} className="min-w-0 space-y-5 disabled:opacity-80">
      {fields.map((f) => (
        <div key={f.name} className="min-w-0">
          <label htmlFor={f.name} className="mb-1.5 block text-sm text-muted">
            {f.label}
          </label>
          <input
            id={f.name}
            name={f.name}
            type={f.type}
            required
            autoComplete={f.auto}
            maxLength={f.name === 'subject' ? 150 : 200}
            aria-invalid={!!state.errors?.[f.name]}
            aria-describedby={state.errors?.[f.name] ? `${f.name}-err` : undefined}
            className={field}
          />
          {state.errors?.[f.name] && (
            <p id={`${f.name}-err`} className="mt-1 break-words text-sm text-red-300">
              {state.errors[f.name]}
            </p>
          )}
        </div>
      ))}
      <div className="min-w-0">
        <label htmlFor="message" className="mb-1.5 block text-sm text-muted">
          Message
        </label>
        <textarea
          id="message"
          name="message"
          rows={5}
          required
          minLength={10}
          maxLength={3000}
          aria-invalid={!!state.errors?.message}
          aria-describedby={state.errors?.message ? 'message-err' : undefined}
          className={`${field} resize-y`}
        />
        {state.errors?.message && (
          <p id="message-err" className="mt-1 break-words text-sm text-red-300">
            {state.errors.message}
          </p>
        )}
      </div>

      {/* Honeypot - hidden from people and assistive tech, bots fill it */}
      <div aria-hidden className="pointer-events-none absolute h-0 w-0 overflow-hidden opacity-0">
        <label>
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
        <Submit />
        <p
          role="status"
          aria-live="polite"
          className={`flex items-center gap-2 break-words text-sm ${
            state.status === 'success' ? 'text-emerald-300' : 'text-red-300'
          }`}
        >
          {state.status === 'success' && <CheckCircle2 size={16} className="shrink-0" aria-hidden />}
          {state.status === 'error' && <TriangleAlert size={16} className="shrink-0" aria-hidden />}
          {state.message}
        </p>
      </div>
    </fieldset>
  );
}

export default function ContactForm() {
  const [state, action] = useFormState(sendContact, initial);
  const ref = useRef<HTMLFormElement>(null);
  const lastSubmitRef = useRef(0);

  useEffect(() => {
    if (state.status === 'success') {
      ref.current?.reset();
    }
  }, [state]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    const now = Date.now();
    // Guard against accidental double-clicks firing duplicate actions within 1.5s.
    if (now - lastSubmitRef.current < 1500) {
      event.preventDefault();
      return;
    }
    lastSubmitRef.current = now;
  };

  return (
    <form
      ref={ref}
      action={action}
      onSubmit={handleSubmit}
      className="card relative min-w-0 p-4 sm:p-8"
      aria-label="Contact form"
    >
      <FormFields state={state} />
    </form>
  );
}
