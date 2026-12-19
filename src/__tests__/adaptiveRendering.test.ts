import { beforeEach, describe, expect, it } from 'vitest';
import { WATER_CONFIG } from '@/components/WaterRipple';
import { AdaptiveRenderingManager } from '@/lib/adaptive/AdaptiveRenderingManager';
import {
  classifyDeviceClass,
  evaluateCapabilityTier,
} from '@/lib/adaptive/capabilityDetection';
import { FrameMonitor } from '@/lib/adaptive/frameMonitor';
import {
  ADAPTIVE_STORAGE_KEY,
  type DeviceCapabilities,
  type QualityMode,
} from '@/lib/adaptive/performanceTypes';
import {
  buildQualityPreset,
  LAST_RESORT_WATER_GRID_SCALE,
  ORIGINAL_WATER_CONFIG,
  ORIGINAL_WATER_DISPLACEMENT,
  ORIGINAL_WATER_GRID_COLS,
} from '@/lib/adaptive/qualityPresets';

function makeCapabilities(overrides: Partial<DeviceCapabilities> = {}): DeviceCapabilities {
  return {
    deviceClass: 'desktop',
    capabilityTier: 'high',
    hardwareConcurrency: 8,
    deviceMemoryGb: 8,
    viewportWidth: 1440,
    viewportHeight: 900,
    devicePixelRatio: 1,
    isCoarsePointer: false,
    isTouchDevice: false,
    prefersReducedMotion: false,
    isDocumentHidden: false,
    canvas2dSupported: true,
    svgFilterSupported: true,
    webgl: {
      webgl1: true,
      webgl2: true,
      renderer: 'ANGLE (Apple M2)',
      vendor: 'Apple',
      isSoftwareRenderer: false,
      initError: null,
    },
    ...overrides,
  };
}

function feedSamples(
  manager: AdaptiveRenderingManager,
  count: number,
  frameMs: number,
  startNow: number,
  stepNowMs = 0,
): number {
  let now = startNow;
  for (let i = 0; i < count; i++) {
    now += stepNowMs;
    manager.pushFrameSample(frameMs, now);
  }
  return now;
}

describe('Mandatory Water Configuration Regression Tests', () => {
  it('preserves every single original WATER_CONFIG value verbatim', () => {
    expect(WATER_CONFIG).toEqual({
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
    });
    expect(WATER_CONFIG).toEqual(ORIGINAL_WATER_CONFIG);
  });

  it('preserves original desktop, tablet, and mobile grid and displacement defaults', () => {
    expect(ORIGINAL_WATER_GRID_COLS).toEqual({
      desktop: 144,
      tablet: 104,
      mobile: 68,
    });
    expect(ORIGINAL_WATER_DISPLACEMENT).toEqual({
      desktop: 19,
      tablet: 14,
      mobile: 10,
    });
  });

  it('never alters water simulation parameters across high, balanced, lite, or fallback modes', () => {
    const modes: QualityMode[] = ['high', 'balanced', 'lite', 'fallback'];
    const classes = ['desktop', 'tablet', 'mobile'] as const;

    for (const deviceClass of classes) {
      for (const mode of modes) {
        const preset = buildQualityPreset(mode, deviceClass);
        expect(preset.waterSimulation.lifetimeMs).toBe(WATER_CONFIG.lifetimeMs);
        expect(preset.waterSimulation.dampingDesktop).toBe(WATER_CONFIG.dampingDesktop);
        expect(preset.waterSimulation.dampingTablet).toBe(WATER_CONFIG.dampingTablet);
        expect(preset.waterSimulation.dampingMobile).toBe(WATER_CONFIG.dampingMobile);
        expect(preset.waterSimulation.waveSpeed).toBe(WATER_CONFIG.waveSpeed);
        expect(preset.waterSimulation.moveThrottleMs).toBe(WATER_CONFIG.moveThrottleMs);
        expect(preset.waterSimulation.touchThrottleMs).toBe(WATER_CONFIG.touchThrottleMs);
        expect(preset.waterSimulation.moveStrength).toBe(WATER_CONFIG.moveStrength);
        expect(preset.waterSimulation.clickStrength).toBe(WATER_CONFIG.clickStrength);
        expect(preset.waterSimulation.touchMoveStrength).toBe(WATER_CONFIG.touchMoveStrength);
        expect(preset.waterSimulation.touchTapStrength).toBe(WATER_CONFIG.touchTapStrength);
        expect(preset.waterSimulation.moveRadiusNorm).toBe(WATER_CONFIG.moveRadiusNorm);
        expect(preset.waterSimulation.clickRadiusNorm).toBe(WATER_CONFIG.clickRadiusNorm);
        expect(preset.waterSimulation.displacementDesktop).toBe(WATER_CONFIG.displacementDesktop);
        expect(preset.waterSimulation.displacementTablet).toBe(WATER_CONFIG.displacementTablet);
        expect(preset.waterSimulation.displacementMobile).toBe(WATER_CONFIG.displacementMobile);
        expect(preset.waterSimulation.maxActiveDisturbanceEnergy).toBe(
          WATER_CONFIG.maxActiveDisturbanceEnergy,
        );
        expect(preset.waterSimulation.filterPoolSize).toBe(WATER_CONFIG.filterPoolSize);
        expect(preset.waterSimulation.baseGridCols).toBe(ORIGINAL_WATER_GRID_COLS[deviceClass]);
        expect(preset.waterSimulation.baseDisplacement).toBe(ORIGINAL_WATER_DISPLACEMENT[deviceClass]);
        expect(preset.waterSimulation.gridColsScale).toBe(1);
        expect(preset.waterSimulation.isFallbackScaled).toBe(false);

        // Optical refraction features remain enabled across every quality mode.
        expect(preset.waterRefraction.displacementEnabled).toBe(true);
        expect(preset.waterRefraction.gaussianBlurEnabled).toBe(true);
        expect(preset.waterRefraction.causticsEnabled).toBe(true);
        expect(preset.decorative.cssCausticsEnabled).toBe(true);
      }
    }
  });

  it('reduces background & particle workloads independently without modifying water settings', () => {
    const high = buildQualityPreset('high', 'desktop');
    const balanced = buildQualityPreset('balanced', 'desktop');
    const lite = buildQualityPreset('lite', 'desktop');

    // Background WebGL and particles scale down strictly across tiers.
    expect(balanced.backgroundWebGL.resolutionScale).toBeLessThan(
      high.backgroundWebGL.resolutionScale,
    );
    expect(lite.backgroundWebGL.resolutionScale).toBeLessThan(
      balanced.backgroundWebGL.resolutionScale,
    );
    expect(balanced.particles.dustCountScale).toBeLessThan(high.particles.dustCountScale);
    expect(lite.particles.dustCountScale).toBeLessThan(balanced.particles.dustCountScale);

    // Water simulation config remains strictly equal across all three.
    expect(balanced.waterSimulation).toEqual(high.waterSimulation);
    expect(lite.waterSimulation).toEqual(high.waterSimulation);
  });
});

describe('Device Capability Detection', () => {
  it('aligns device classification breakpoints with WaterRipple.tsx', () => {
    expect(classifyDeviceClass(1440, false)).toBe('desktop');
    expect(classifyDeviceClass(1100, false)).toBe('desktop');
    expect(classifyDeviceClass(1099, false)).toBe('tablet');
    expect(classifyDeviceClass(768, false)).toBe('tablet');
    expect(classifyDeviceClass(767, false)).toBe('mobile');
    expect(classifyDeviceClass(1280, true)).toBe('mobile');
  });

  it('awards HIGH tier to a capable mobile device (does not penalize small screens)', () => {
    const tier = evaluateCapabilityTier({
      hardwareConcurrency: 8,
      deviceMemoryGb: 8,
      devicePixelRatio: 3,
      deviceClass: 'mobile',
      webgl: {
        webgl1: true,
        webgl2: true,
        renderer: 'Apple GPU',
        vendor: 'Apple',
        isSoftwareRenderer: false,
        initError: null,
      },
    });
    expect(tier).toBe('high');
  });

  it('handles missing hardwareConcurrency and deviceMemory gracefully', () => {
    const tier = evaluateCapabilityTier({
      hardwareConcurrency: null,
      deviceMemoryGb: null,
      devicePixelRatio: 2,
      deviceClass: 'tablet',
      webgl: {
        webgl1: true,
        webgl2: true,
        renderer: null,
        vendor: null,
        isSoftwareRenderer: false,
        initError: null,
      },
    });
    expect(tier).toBe('balanced');
  });

  it('classifies software renderers and unavailable WebGL as LITE', () => {
    expect(
      evaluateCapabilityTier({
        hardwareConcurrency: 8,
        deviceMemoryGb: 16,
        devicePixelRatio: 1,
        deviceClass: 'desktop',
        webgl: {
          webgl1: true,
          webgl2: false,
          renderer: 'Google SwiftShader',
          vendor: 'Google',
          isSoftwareRenderer: true,
          initError: null,
        },
      }),
    ).toBe('lite');

    expect(
      evaluateCapabilityTier({
        hardwareConcurrency: 8,
        deviceMemoryGb: 16,
        devicePixelRatio: 1,
        deviceClass: 'desktop',
        webgl: {
          webgl1: false,
          webgl2: false,
          renderer: null,
          vendor: null,
          isSoftwareRenderer: false,
          initError: null,
        },
      }),
    ).toBe('lite');
  });
});

describe('FrameMonitor', () => {
  it('computes rolling avg, p95, FPS, and ignores huge tab-switch gaps', () => {
    const monitor = new FrameMonitor({ windowSize: 60, minSamples: 10 });
    let t = 0;
    for (let i = 0; i < 20; i++) {
      t += 16;
      monitor.recordFrame(t);
    }
    // Simulate a 5-second background tab gap (should be ignored).
    t += 5000;
    monitor.recordFrame(t);
    t += 16;
    monitor.recordFrame(t);

    const m = monitor.getMetrics();
    expect(m.sampleCount).toBe(20);
    expect(m.avgFrameMs).toBeCloseTo(16, 1);
    expect(m.p95FrameMs).toBeCloseTo(16, 1);
    expect(m.fps).toBeCloseTo(62.5, 0);
    expect(m.isStressed).toBe(false);
    expect(m.isRecovering).toBe(true);
  });

  it('detects sustained dropped frames and critical stress', () => {
    const monitor = new FrameMonitor({ minSamples: 10 });
    for (let i = 0; i < 30; i++) {
      monitor.pushSample(52);
    }
    const m = monitor.getMetrics();
    expect(m.droppedFramePct).toBe(100);
    expect(m.isStressed).toBe(true);
    expect(m.isCritical).toBe(true);
  });
});

describe('AdaptiveRenderingManager', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('ignores isolated spikes and warmup period before downgrading', () => {
    let now = 0;
    const manager = new AdaptiveRenderingManager({
      capabilities: makeCapabilities({ capabilityTier: 'high' }),
      now: () => now,
      persistPreference: false,
      syncDomAttributes: false,
    });

    // Heavy frames during initial warmup must NOT trigger a downgrade.
    now = feedSamples(manager, 30, 60, 1000);
    expect(manager.getSnapshot().effectiveMode).toBe('high');

    // Only 3 isolated bad frames after warmup must NOT trigger a downgrade.
    now = 4000;
    feedSamples(manager, 3, 60, now);
    expect(manager.getSnapshot().effectiveMode).toBe('high');
    manager.destroy();
  });

  it('downgrades HIGH -> BALANCED -> LITE before ever scaling water grid, then recovers water FIRST', () => {
    let now = 0;
    const manager = new AdaptiveRenderingManager({
      capabilities: makeCapabilities({ capabilityTier: 'high' }),
      now: () => now,
      policy: {
        warmupMs: 1000,
        stressSustainMs: 2000,
        criticalSustainMs: 3000,
        recoverySustainMs: 4000,
        downgradeCooldownMs: 3000,
        upgradeCooldownMs: 5000,
      },
      frameMonitorConfig: { minSamples: 10 },
      persistPreference: false,
      syncDomAttributes: false,
    });

    // Sustained stress in HIGH -> BALANCED (water untouched!)
    now = 2000;
    feedSamples(manager, 20, 38, now);
    now = 4500;
    manager.evaluate(now);
    expect(manager.getSnapshot().effectiveMode).toBe('balanced');
    expect(manager.getSnapshot().performanceState).toBe('stressed');
    // Post-downgrade settle window must not flicker back to 'initializing'.
    manager.evaluate(4800);
    expect(manager.getSnapshot().performanceState).toBe('stressed');
    now = 6600;
    manager.evaluate(now);
    expect(manager.getSnapshot().waterFallbackActive).toBe(false);
    expect(manager.getSnapshot().waterGridScale).toBe(1);

    // Sustained stress in BALANCED -> LITE (water STILL untouched!)
    now = 10000;
    feedSamples(manager, 20, 38, now);
    manager.evaluate(now);
    now = 12500;
    manager.evaluate(now);
    expect(manager.getSnapshot().effectiveMode).toBe('lite');
    expect(manager.getSnapshot().waterFallbackActive).toBe(false);
    expect(manager.getSnapshot().waterGridScale).toBe(1);

    // Sustained CRITICAL stress in LITE -> last-resort water grid scaling (displacement/physics intact!)
    now = 16000;
    feedSamples(manager, 20, 60, now);
    manager.evaluate(now);
    now = 19500;
    manager.evaluate(now);
    expect(manager.getSnapshot().effectiveMode).toBe('lite');
    expect(manager.getSnapshot().waterFallbackActive).toBe(true);
    expect(manager.getSnapshot().waterGridScale).toBe(LAST_RESORT_WATER_GRID_SCALE);
    expect(manager.getSnapshot().preset.waterSimulation.displacementDesktop).toBe(19);
    expect(manager.getSnapshot().preset.waterSimulation.clickStrength).toBe(1.18);

    // Sustained recovery restores full water grid FIRST before raising tier!
    now = 25000;
    feedSamples(manager, 20, 14, now);
    manager.evaluate(now);
    now = 29500;
    manager.evaluate(now);
    expect(manager.getSnapshot().waterFallbackActive).toBe(false);
    expect(manager.getSnapshot().waterGridScale).toBe(1);
    expect(manager.getSnapshot().effectiveMode).toBe('lite');

    // Further sustained recovery: LITE -> BALANCED
    now = 35000;
    feedSamples(manager, 20, 14, now);
    manager.evaluate(now);
    now = 39500;
    manager.evaluate(now);
    expect(manager.getSnapshot().effectiveMode).toBe('balanced');
    manager.destroy();
  });

  it('respects manual override and persists preference in localStorage', () => {
    let now = 0;
    const manager = new AdaptiveRenderingManager({
      capabilities: makeCapabilities({ capabilityTier: 'high' }),
      now: () => now,
      policy: { warmupMs: 500, stressSustainMs: 500, downgradeCooldownMs: 500 },
      frameMonitorConfig: { minSamples: 5 },
      persistPreference: true,
      syncDomAttributes: false,
    });

    manager.setPreference('high');
    expect(manager.getSnapshot().isManualOverride).toBe(true);
    expect(window.localStorage.getItem(ADAPTIVE_STORAGE_KEY)).toBe('high');

    // Even severe sustained stress must NOT override manual selection.
    now = 5000;
    feedSamples(manager, 20, 80, now);
    now = 10000;
    manager.evaluate(now);
    expect(manager.getSnapshot().effectiveMode).toBe('high');

    // New manager instance reads persisted preference.
    const manager2 = new AdaptiveRenderingManager({
      capabilities: makeCapabilities({ capabilityTier: 'lite' }),
      persistPreference: true,
      syncDomAttributes: false,
    });
    expect(manager2.getSnapshot().preference).toBe('high');
    expect(manager2.getSnapshot().effectiveMode).toBe('high');

    // Returning to Auto resumes capability-based mode.
    manager2.setPreference('auto');
    expect(manager2.getSnapshot().isManualOverride).toBe(false);
    expect(manager2.getSnapshot().effectiveMode).toBe('lite');
    expect(window.localStorage.getItem(ADAPTIVE_STORAGE_KEY)).toBe('auto');

    manager.destroy();
    manager2.destroy();
  });

  it('falls back gracefully on WebGL unavailability, context loss, and restores cleanly', () => {
    const noGlManager = new AdaptiveRenderingManager({
      capabilities: makeCapabilities({
        webgl: {
          webgl1: false,
          webgl2: false,
          renderer: null,
          vendor: null,
          isSoftwareRenderer: false,
          initError: 'disabled',
        },
      }),
      persistPreference: false,
      syncDomAttributes: false,
    });
    expect(noGlManager.getSnapshot().effectiveMode).toBe('fallback');
    expect(noGlManager.getSnapshot().webglUnavailable).toBe(true);
    // SVG water ripple remains active in safe fallback!
    expect(noGlManager.getSnapshot().preset.waterRefraction.displacementEnabled).toBe(true);
    expect(noGlManager.getSnapshot().preset.decorative.cssCausticsEnabled).toBe(true);
    noGlManager.destroy();

    const liveManager = new AdaptiveRenderingManager({
      capabilities: makeCapabilities({ capabilityTier: 'high' }),
      persistPreference: false,
      syncDomAttributes: false,
    });
    expect(liveManager.getSnapshot().effectiveMode).toBe('high');
    liveManager.reportWebGLContextLost();
    expect(liveManager.getSnapshot().effectiveMode).toBe('fallback');
    expect(liveManager.getSnapshot().webglContextLost).toBe(true);
    liveManager.reportWebGLContextRestored();
    expect(liveManager.getSnapshot().effectiveMode).toBe('high');
    expect(liveManager.getSnapshot().webglContextLost).toBe(false);
    liveManager.destroy();
  });

  it('pauses on hidden tab and respects reduced-motion preference', () => {
    const manager = new AdaptiveRenderingManager({
      capabilities: makeCapabilities({ capabilityTier: 'high' }),
      persistPreference: false,
      syncDomAttributes: false,
    });
    manager.setDocumentHidden(true);
    expect(manager.getSnapshot().performanceState).toBe('paused');
    manager.setDocumentHidden(false);
    expect(manager.getSnapshot().performanceState).toBe('initializing');

    manager.setReducedMotion(true);
    expect(manager.getSnapshot().performanceState).toBe('reduced-motion');
    manager.setReducedMotion(false);
    expect(manager.getSnapshot().performanceState).toBe('initializing');
    manager.destroy();
  });

  it('falls back safely when localStorage contains malformed data', () => {
    window.localStorage.setItem(ADAPTIVE_STORAGE_KEY, 'corrupted-mode');
    const manager = new AdaptiveRenderingManager({
      capabilities: makeCapabilities({ capabilityTier: 'balanced' }),
      persistPreference: true,
      syncDomAttributes: false,
    });
    expect(manager.getSnapshot().preference).toBe('auto');
    expect(manager.getSnapshot().effectiveMode).toBe('balanced');
    manager.destroy();
  });
});
