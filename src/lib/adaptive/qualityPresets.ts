import type {
  DeviceClass,
  QualityMode,
  QualityPreset,
  WaterSimulationSettings,
} from './performanceTypes';

/**
 * Exact baseline mirror of WATER_CONFIG from src/components/WaterRipple.tsx.
 * Enforced by unit regression tests so adaptive presets can never silently alter
 * the original underwater interaction physics or optical settings.
 */
export const ORIGINAL_WATER_CONFIG = {
  lifetimeMs: 980,
  dampingDesktop: 0.948,
  dampingTablet: 0.94,
  dampingMobile: 0.932,
  waveSpeed: 0.23,
  moveThrottleMs: 14,
  touchThrottleMs: 28,
  moveStrength: 0.52,
  clickStrength: 1.18,
  touchMoveStrength: 0.42,
  touchTapStrength: 0.96,
  moveRadiusNorm: 0.036,
  clickRadiusNorm: 0.06,
  displacementDesktop: 19,
  displacementTablet: 14,
  displacementMobile: 10,
  maxActiveDisturbanceEnergy: 0.0025,
  filterPoolSize: 4,
} as const;

export const ORIGINAL_WATER_GRID_COLS: Record<DeviceClass, number> = {
  desktop: 144,
  tablet: 104,
  mobile: 68,
} as const;

export const ORIGINAL_WATER_DISPLACEMENT: Record<DeviceClass, number> = {
  desktop: ORIGINAL_WATER_CONFIG.displacementDesktop,
  tablet: ORIGINAL_WATER_CONFIG.displacementTablet,
  mobile: ORIGINAL_WATER_CONFIG.displacementMobile,
} as const;

/** Last-resort water grid scale, applied ONLY after exhausting all non-water optimizations. */
export const LAST_RESORT_WATER_GRID_SCALE = 0.82;

export function getWaterSimulationSettings(
  deviceClass: DeviceClass,
  waterFallbackActive = false,
  customGridScale?: number,
): WaterSimulationSettings {
  const effectiveScale = waterFallbackActive
    ? Math.max(0.7, Math.min(1, customGridScale ?? LAST_RESORT_WATER_GRID_SCALE))
    : 1;

  return {
    ...ORIGINAL_WATER_CONFIG,
    baseGridCols: ORIGINAL_WATER_GRID_COLS[deviceClass],
    baseDisplacement: ORIGINAL_WATER_DISPLACEMENT[deviceClass],
    gridColsScale: effectiveScale,
    isFallbackScaled: effectiveScale < 1,
  };
}

export interface BuildPresetOptions {
  waterFallbackActive?: boolean;
  waterGridScale?: number;
}

/**
 * Build a quality preset with strictly separated categories so optimizing
 * background shader, particle, or decorative layers never weakens the water effect.
 */
export function buildQualityPreset(
  mode: QualityMode,
  deviceClass: DeviceClass,
  options: BuildPresetOptions = {},
): QualityPreset {
  const isMobile = deviceClass === 'mobile';
  const waterSimulation = getWaterSimulationSettings(
    deviceClass,
    Boolean(options.waterFallbackActive),
    options.waterGridScale,
  );

  // Original water refraction stays active across every quality mode.
  const waterRefraction = {
    displacementEnabled: true,
    gaussianBlurEnabled: true,
    causticsEnabled: true,
    causticsDprCap: isMobile ? 1 : 1.5,
  } as const;

  switch (mode) {
    case 'high':
      return {
        mode,
        waterSimulation,
        waterRefraction,
        backgroundWebGL: {
          enabled: true,
          resolutionScale: isMobile ? 0.25 : 0.35,
          targetFps: isMobile ? 30 : 60,
        },
        particles: {
          enabled: true,
          dustCountScale: 1,
          bubbleCountScale: 1,
          maxDpr: isMobile ? 1 : 2,
          targetFps: isMobile ? 30 : 60,
        },
        decorative: {
          cssCausticsEnabled: true,
          cssCausticsAnimated: true,
          liquidSeparatorsAnimated: true,
          ambientGlowBlobs: true,
        },
        nonEssential: {
          gridBgEnabled: true,
          lightRayOverlays: true,
        },
      };

    case 'balanced':
      return {
        mode,
        waterSimulation,
        waterRefraction,
        backgroundWebGL: {
          enabled: true,
          resolutionScale: isMobile ? 0.2 : 0.28,
          targetFps: isMobile ? 24 : 45,
        },
        particles: {
          enabled: true,
          dustCountScale: 0.65,
          bubbleCountScale: 0.7,
          maxDpr: isMobile ? 1 : 1.5,
          targetFps: isMobile ? 24 : 45,
        },
        decorative: {
          cssCausticsEnabled: true,
          cssCausticsAnimated: true,
          liquidSeparatorsAnimated: true,
          ambientGlowBlobs: true,
        },
        nonEssential: {
          gridBgEnabled: true,
          lightRayOverlays: false,
        },
      };

    case 'lite':
      return {
        mode,
        waterSimulation,
        waterRefraction,
        backgroundWebGL: {
          enabled: true,
          resolutionScale: isMobile ? 0.14 : 0.2,
          targetFps: isMobile ? 20 : 30,
        },
        particles: {
          enabled: true,
          dustCountScale: 0.3,
          bubbleCountScale: 0.25,
          maxDpr: 1,
          targetFps: isMobile ? 20 : 30,
        },
        decorative: {
          cssCausticsEnabled: true,
          cssCausticsAnimated: true,
          liquidSeparatorsAnimated: false,
          ambientGlowBlobs: false,
        },
        nonEssential: {
          gridBgEnabled: false,
          lightRayOverlays: false,
        },
      };

    case 'fallback':
      return {
        mode,
        waterSimulation,
        waterRefraction,
        backgroundWebGL: {
          enabled: false,
          resolutionScale: 0,
          targetFps: 0,
        },
        particles: {
          enabled: true,
          dustCountScale: 0.5,
          bubbleCountScale: 0.5,
          maxDpr: 1,
          targetFps: isMobile ? 24 : 30,
        },
        decorative: {
          cssCausticsEnabled: true,
          cssCausticsAnimated: true,
          liquidSeparatorsAnimated: true,
          ambientGlowBlobs: true,
        },
        nonEssential: {
          gridBgEnabled: true,
          lightRayOverlays: true,
        },
      };
  }
}
