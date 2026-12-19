'use client';

import { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdaptiveRenderingManager } from '@/lib/adaptive/AdaptiveRenderingManager';
import type { AdaptiveSnapshot, QualityPreference } from '@/lib/adaptive/performanceTypes';

export interface AdaptiveRenderingContextValue {
  manager: AdaptiveRenderingManager | null;
  snapshot: AdaptiveSnapshot | null;
  setPreference: (pref: QualityPreference) => void;
}

export const AdaptiveRenderingContext = createContext<AdaptiveRenderingContextValue | null>(null);

export default function AdaptiveRenderingProvider({ children }: { children: React.ReactNode }) {
  const managerRef = useRef<AdaptiveRenderingManager | null>(null);
  const [snapshot, setSnapshot] = useState<AdaptiveSnapshot | null>(null);

  useEffect(() => {
    const manager = new AdaptiveRenderingManager();
    managerRef.current = manager;
    setSnapshot(manager.getSnapshot());

    const unsubscribe = manager.subscribe((next) => {
      setSnapshot(next);
    });

    manager.startMonitoring();

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMotionChange = (e: MediaQueryListEvent) => manager.setReducedMotion(e.matches);
    const onVisibilityChange = () => manager.setDocumentHidden(document.hidden);

    let resizeRaf = 0;
    const scheduleResize = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        manager.handleResize();
      });
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => scheduleResize())
        : null;
    resizeObserver?.observe(document.documentElement);

    window.addEventListener('resize', scheduleResize, { passive: true });
    window.addEventListener('orientationchange', scheduleResize, { passive: true });
    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery.addEventListener('change', onMotionChange);

    return () => {
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      resizeObserver?.disconnect();
      window.removeEventListener('resize', scheduleResize);
      window.removeEventListener('orientationchange', scheduleResize);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery.removeEventListener('change', onMotionChange);
      unsubscribe();
      manager.destroy();
      managerRef.current = null;
    };
  }, []);

  const setPreference = useCallback((pref: QualityPreference) => {
    managerRef.current?.setPreference(pref);
  }, []);

  const value = useMemo<AdaptiveRenderingContextValue>(
    () => ({
      manager: managerRef.current,
      snapshot,
      setPreference,
    }),
    [snapshot, setPreference],
  );

  return (
    <AdaptiveRenderingContext.Provider value={value}>
      {children}
    </AdaptiveRenderingContext.Provider>
  );
}
