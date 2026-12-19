import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import AdaptiveRenderingProvider from '@/components/adaptive/AdaptiveRenderingProvider';
import PerformanceSettings from '@/components/adaptive/PerformanceSettings';
import PerformanceDebugPanel from '@/components/adaptive/PerformanceDebugPanel';
import { ADAPTIVE_STORAGE_KEY } from '@/lib/adaptive/performanceTypes';

function mockBrowserApis() {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    writable: true,
    value: vi.fn().mockReturnValue(null),
  });
}

describe('Adaptive UI Components', () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockBrowserApis();
  });

  it('opens PerformanceSettings, switches quality modes, persists, and closes on Escape', async () => {
    render(
      <AdaptiveRenderingProvider>
        <PerformanceSettings />
      </AdaptiveRenderingProvider>,
    );

    const trigger = screen.getByRole('button', { name: /visual quality settings/i });
    fireEvent.click(trigger);

    expect(screen.getByRole('dialog')).toBeTruthy();
    const liteRadio = screen.getByRole('radio', { name: /lite/i });
    fireEvent.click(liteRadio);

    expect(liteRadio.getAttribute('aria-checked')).toBe('true');
    expect(window.localStorage.getItem(ADAPTIVE_STORAGE_KEY)).toBe('lite');

    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('does not render PerformanceDebugPanel in production mode', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const { container } = render(
      <AdaptiveRenderingProvider>
        <PerformanceDebugPanel />
      </AdaptiveRenderingProvider>,
    );
    expect(container.querySelector('aside')).toBeNull();
    vi.unstubAllEnvs();
  });
});
