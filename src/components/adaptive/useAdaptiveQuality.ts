'use client';

import { useContext } from 'react';
import { AdaptiveRenderingContext } from './AdaptiveRenderingProvider';
import type { AdaptiveRenderingManager } from '@/lib/adaptive/AdaptiveRenderingManager';
import type {
  AdaptiveSnapshot,
  QualityPreference,
  QualityPreset,
} from '@/lib/adaptive/performanceTypes';

export interface UseAdaptiveQualityResult {
  manager: AdaptiveRenderingManager | null;
  snapshot: AdaptiveSnapshot | null;
  preset: QualityPreset | null;
  setPreference: (pref: QualityPreference) => void;
}

const NOOP = () => {};

/**
 * Safe hook to read the current adaptive quality state. Returns null fields
 * when rendered outside AdaptiveRenderingProvider (e.g., standalone tests).
 */
export function useAdaptiveQuality(): UseAdaptiveQualityResult {
  const ctx = useContext(AdaptiveRenderingContext);
  if (!ctx) {
    return {
      manager: null,
      snapshot: null,
      preset: null,
      setPreference: NOOP,
    };
  }
  return {
    manager: ctx.manager,
    snapshot: ctx.snapshot,
    preset: ctx.snapshot?.preset ?? null,
    setPreference: ctx.setPreference,
  };
}
