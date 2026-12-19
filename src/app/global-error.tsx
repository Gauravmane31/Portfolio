'use client';

import { useEffect } from 'react';
import { reportError } from '@/lib/monitoring/errorReporter';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error, { boundary: 'app/global-error.tsx' });
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-[#04111D] px-6 text-center font-sans text-[#F1F5F9]">
        <h1 className="text-2xl font-semibold">Unexpected application error</h1>
        <p className="mt-3 max-w-md text-sm text-[#9AAAC0]">
          Please try reloading the page. If the issue persists, try again in a moment.
        </p>
        <button
          type="button"
          onClick={() => reset()}
          className="mt-6 rounded-xl bg-[#54DFF2] px-5 py-2.5 text-sm font-medium text-[#04111D]"
        >
          Reload view
        </button>
      </body>
    </html>
  );
}
