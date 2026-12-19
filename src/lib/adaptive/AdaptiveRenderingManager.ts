import { detectDeviceCapabilities } from './capabilityDetection';
import { DEFAULT_FRAME_MONITOR_CONFIG, FrameMonitor, type FrameMonitorConfig } from './frameMonitor';
import {
  ADAPTIVE_STORAGE_KEY,
  type AdaptiveSnapshot,
  type AdaptiveTelemetry,
  type BackgroundTelemetry,
  type DeviceCapabilities,
  type PerformanceState,
  type QualityMode,
  type QualityPreference,
  type QualityPreset,
  type WaterTelemetry,
} from './performanceTypes';
import { buildQualityPreset, LAST_RESORT_WATER_GRID_SCALE, ORIGINAL_WATER_DISPLACEMENT, ORIGINAL_WATER_GRID_COLS } from './qualityPresets';

export interface AdaptivePolicyConfig {
  /** Ignore frame drops during initial load / resume to avoid premature downgrades. */
  warmupMs: number;
  /** How long continuous stress must persist before downgrading a tier. */
  stressSustainMs: number;
  /** How long severe stress in LITE must persist before last-resort water grid scaling. */
  criticalSustainMs: number;
  /** How long continuous smooth performance must persist before upgrading a tier. */
  recoverySustainMs: number;
  /** Minimum delay between consecutive downgrades. */
  downgradeCooldownMs: number;
  /** Minimum delay between consecutive upgrades (hysteresis). */
  upgradeCooldownMs: number;
  /** Minimum interval between policy evaluations inside the RAF loop. */
  evaluateIntervalMs: number;
}

export const DEFAULT_ADAPTIVE_POLICY: AdaptivePolicyConfig = {
  warmupMs: 2500,
  stressSustainMs: 3000,
  criticalSustainMs: 4000,
  recoverySustainMs: 8000,
  downgradeCooldownMs: 6000,
  upgradeCooldownMs: 12000,
  evaluateIntervalMs: 500,
};

export interface AdaptiveManagerOptions {
  capabilities?: DeviceCapabilities;
  policy?: Partial<AdaptivePolicyConfig>;
  frameMonitorConfig?: Partial<FrameMonitorConfig>;
  now?: () => number;
  persistPreference?: boolean;
  syncDomAttributes?: boolean;
}

type SnapshotListener = (snapshot: AdaptiveSnapshot) => void;

function isValidPreference(value: unknown): value is QualityPreference {
  return value === 'auto' || value === 'high' || value === 'balanced' || value === 'lite';
}

function readStoredPreference(): QualityPreference {
  if (typeof window === 'undefined') return 'auto';
  try {
    const raw = window.localStorage.getItem(ADAPTIVE_STORAGE_KEY);
    return isValidPreference(raw) ? raw : 'auto';
  } catch {
    return 'auto';
  }
}

function writeStoredPreference(pref: QualityPreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ADAPTIVE_STORAGE_KEY, pref);
  } catch {
    // Ignore storage quota or restricted-mode errors.
  }
}

const MODE_ORDER: readonly Exclude<QualityMode, 'fallback'>[] = ['lite', 'balanced', 'high'];

export class AdaptiveRenderingManager {
  private readonly policy: AdaptivePolicyConfig;
  private readonly nowFn: () => number;
  private readonly persistPreference: boolean;
  private readonly syncDomAttributes: boolean;
  private readonly monitor: FrameMonitor;
  private readonly listeners = new Set<SnapshotListener>();

  private capabilities: DeviceCapabilities;
  private preference: QualityPreference;
  private effectiveMode: QualityMode;
  private preFallbackMode: Exclude<QualityMode, 'fallback'>;
  private performanceState: PerformanceState;

  private waterFallbackActive = false;
  private waterGridScale = 1;
  private webglContextLost = false;
  private webglUnavailable = false;
  private transitionCount = 0;
  private lastTransitionReason = 'initial detection';

  private startedAt = 0;
  private warmupUntil = 0;
  private hasSettledInitialWarmup = false;
  private lastTransitionAt = 0;
  private lastEvaluationAt = 0;
  private stressSince: number | null = null;
  private criticalSince: number | null = null;
  private recoverySince: number | null = null;

  private rafId = 0;
  private monitoring = false;
  private destroyed = false;

  private waterTelemetry: WaterTelemetry;
  private backgroundTelemetry: BackgroundTelemetry;
  private currentPreset: QualityPreset;
  private cachedSnapshot: AdaptiveSnapshot;

  constructor(options: AdaptiveManagerOptions = {}) {
    this.policy = { ...DEFAULT_ADAPTIVE_POLICY, ...options.policy };
    this.nowFn = options.now ?? (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
    this.persistPreference = options.persistPreference ?? true;
    this.syncDomAttributes = options.syncDomAttributes ?? true;
    this.monitor = new FrameMonitor({
      ...DEFAULT_FRAME_MONITOR_CONFIG,
      ...options.frameMonitorConfig,
    });

    this.capabilities = options.capabilities ?? detectDeviceCapabilities();
    this.preference = this.persistPreference ? readStoredPreference() : 'auto';
    this.webglUnavailable = !this.capabilities.webgl.webgl1 && !this.capabilities.webgl.webgl2;

    const initialTier = this.capabilities.capabilityTier;
    this.preFallbackMode =
      this.preference !== 'auto' ? this.preference : initialTier;

    if (this.webglUnavailable) {
      this.effectiveMode = 'fallback';
      this.lastTransitionReason = 'WebGL unavailable';
    } else if (this.preference !== 'auto') {
      this.effectiveMode = this.preference;
      this.lastTransitionReason = `manual preference: ${this.preference}`;
    } else {
      this.effectiveMode = initialTier;
      this.lastTransitionReason = `detected capability tier: ${initialTier}`;
    }

    if (this.capabilities.isDocumentHidden) {
      this.performanceState = 'paused';
    } else if (this.capabilities.prefersReducedMotion) {
      this.performanceState = 'reduced-motion';
    } else {
      this.performanceState = 'initializing';
    }

    const now = this.nowFn();
    this.startedAt = now;
    this.warmupUntil = now + this.policy.warmupMs;
    this.lastTransitionAt = now;

    this.waterTelemetry = {
      gridCols: ORIGINAL_WATER_GRID_COLS[this.capabilities.deviceClass],
      gridRows: Math.max(
        40,
        Math.min(
          96,
          Math.round(
            ORIGINAL_WATER_GRID_COLS[this.capabilities.deviceClass] *
              Math.max(
                0.45,
                Math.min(
                  2.2,
                  this.capabilities.viewportHeight / Math.max(1, this.capabilities.viewportWidth),
                ),
              ),
          ),
        ),
      ),
      displacement: ORIGINAL_WATER_DISPLACEMENT[this.capabilities.deviceClass],
      active: false,
      fallbackActive: false,
    };

    this.backgroundTelemetry = {
      width: 0,
      height: 0,
      dustCount: 0,
      bubbleCount: 0,
      webglActive: !this.webglUnavailable,
      contextLost: false,
    };

    this.currentPreset = this.computePreset();
    this.cachedSnapshot = this.buildSnapshot();
    this.applyDomAttributes();
  }

  private computePreset(): QualityPreset {
    return buildQualityPreset(this.effectiveMode, this.capabilities.deviceClass, {
      waterFallbackActive: this.waterFallbackActive,
      waterGridScale: this.waterGridScale,
    });
  }

  private buildSnapshot(): AdaptiveSnapshot {
    return {
      preference: this.preference,
      effectiveMode: this.effectiveMode,
      isManualOverride: this.preference !== 'auto',
      performanceState: this.performanceState,
      capabilities: this.capabilities,
      preset: this.currentPreset,
      waterFallbackActive: this.waterFallbackActive,
      waterGridScale: this.waterGridScale,
      webglContextLost: this.webglContextLost,
      webglUnavailable: this.webglUnavailable,
      transitionCount: this.transitionCount,
      lastTransitionReason: this.lastTransitionReason,
    };
  }

  private applyDomAttributes(): void {
    if (!this.syncDomAttributes || typeof document === 'undefined') return;
    const root = document.documentElement;
    root.dataset.adaptiveQuality = this.effectiveMode;
    root.dataset.decorativeMotion = this.currentPreset.decorative.liquidSeparatorsAnimated
      ? 'full'
      : 'reduced';
  }

  private emit(): void {
    this.currentPreset = this.computePreset();
    this.cachedSnapshot = this.buildSnapshot();
    this.applyDomAttributes();
    this.listeners.forEach((listener) => listener(this.cachedSnapshot));
  }

  private resetSustainTimers(): void {
    this.stressSince = null;
    this.criticalSince = null;
    this.recoverySince = null;
  }

  public getSnapshot(): AdaptiveSnapshot {
    return this.cachedSnapshot;
  }

  public getPreset(): QualityPreset {
    return this.currentPreset;
  }

  public getTelemetry(): AdaptiveTelemetry {
    return {
      metrics: this.monitor.getMetrics(),
      water: { ...this.waterTelemetry },
      background: { ...this.backgroundTelemetry },
    };
  }

  public subscribe(listener: SnapshotListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public setPreference(preference: QualityPreference): void {
    if (this.destroyed || preference === this.preference) return;
    this.preference = preference;
    if (this.persistPreference) {
      writeStoredPreference(preference);
    }

    this.resetSustainTimers();
    this.monitor.reset();
    const now = this.nowFn();
    this.warmupUntil = now + this.policy.warmupMs;
    this.lastTransitionAt = now;

    // Manual switch clears last-resort water fallback immediately.
    this.waterFallbackActive = false;
    this.waterGridScale = 1;

    if (preference === 'auto') {
      this.preFallbackMode = this.capabilities.capabilityTier;
      this.effectiveMode = this.webglUnavailable || this.webglContextLost
        ? 'fallback'
        : this.capabilities.capabilityTier;
      this.lastTransitionReason = 'switched to auto';
    } else {
      this.preFallbackMode = preference;
      this.effectiveMode = this.webglUnavailable || this.webglContextLost
        ? 'fallback'
        : preference;
      this.lastTransitionReason = `manual override: ${preference}`;
    }

    this.transitionCount++;
    if (!this.capabilities.isDocumentHidden && !this.capabilities.prefersReducedMotion) {
      this.performanceState = 'nominal';
    }
    this.emit();
  }

  public recordFrame(timestampMs: number): void {
    if (this.destroyed || this.capabilities.isDocumentHidden || this.capabilities.prefersReducedMotion) {
      return;
    }
    this.monitor.recordFrame(timestampMs);
    if (timestampMs - this.lastEvaluationAt >= this.policy.evaluateIntervalMs) {
      this.lastEvaluationAt = timestampMs;
      this.evaluate(timestampMs);
    }
  }

  /** Push a known frame duration (useful for deterministic unit tests). */
  public pushFrameSample(deltaMs: number, nowMs?: number): void {
    if (this.destroyed) return;
    this.monitor.pushSample(deltaMs);
    if (nowMs !== undefined) {
      this.evaluate(nowMs);
    }
  }

  public evaluate(nowMs: number = this.nowFn()): void {
    if (this.destroyed) return;

    if (this.capabilities.isDocumentHidden) {
      if (this.performanceState !== 'paused') {
        this.performanceState = 'paused';
        this.emit();
      }
      return;
    }

    if (this.capabilities.prefersReducedMotion) {
      if (this.performanceState !== 'reduced-motion') {
        this.performanceState = 'reduced-motion';
        this.emit();
      }
      return;
    }

    // Never auto-switch in manual mode, fallback mode, or during warmup/settle windows.
    if (nowMs < this.warmupUntil) {
      if (!this.hasSettledInitialWarmup && this.performanceState !== 'initializing') {
        this.performanceState = 'initializing';
        this.emit();
      }
      return;
    }
    this.hasSettledInitialWarmup = true;

    const metrics = this.monitor.getMetrics();
    if (this.preference !== 'auto' || this.effectiveMode === 'fallback') {
      if (this.performanceState !== 'nominal' && !metrics.isStressed) {
        this.performanceState = 'nominal';
        this.emit();
      }
      return;
    }

    // Track continuous stress / critical / recovery windows.
    let nextState: PerformanceState = 'nominal';

    if (metrics.isCritical) {
      this.recoverySince = null;
      if (this.stressSince === null) this.stressSince = nowMs;
      if (this.criticalSince === null) this.criticalSince = nowMs;
      nextState = 'critical';
    } else if (metrics.isStressed) {
      this.recoverySince = null;
      this.criticalSince = null;
      if (this.stressSince === null) this.stressSince = nowMs;
      nextState = 'stressed';
    } else if (metrics.isRecovering) {
      this.stressSince = null;
      this.criticalSince = null;
      if (this.recoverySince === null) this.recoverySince = nowMs;
      nextState = 'recovering';
    } else {
      this.resetSustainTimers();
      nextState = 'nominal';
    }

    // Attempt downgrade only after sustained stress AND cooldown elapsed.
    const canDowngrade = nowMs - this.lastTransitionAt >= this.policy.downgradeCooldownMs;
    if (canDowngrade && this.stressSince !== null && nowMs - this.stressSince >= this.policy.stressSustainMs) {
      const idx = MODE_ORDER.indexOf(this.effectiveMode);
      if (idx > 0) {
        const lowerMode = MODE_ORDER[idx - 1];
        this.effectiveMode = lowerMode;
        this.preFallbackMode = lowerMode;
        this.lastTransitionAt = nowMs;
        this.transitionCount++;
        this.lastTransitionReason = `sustained stress (${metrics.avgFrameMs.toFixed(1)}ms avg, ${metrics.p95FrameMs.toFixed(1)}ms p95)`;
        this.resetSustainTimers();
        this.monitor.reset();
        this.warmupUntil = nowMs + 1200;
        this.performanceState = 'stressed';
        this.emit();
        return;
      }

      // Already in LITE: only enable last-resort water grid scaling after severe sustained stress.
      if (
        this.effectiveMode === 'lite' &&
        !this.waterFallbackActive &&
        this.criticalSince !== null &&
        nowMs - this.criticalSince >= this.policy.criticalSustainMs
      ) {
        this.waterFallbackActive = true;
        this.waterGridScale = LAST_RESORT_WATER_GRID_SCALE;
        this.lastTransitionAt = nowMs;
        this.transitionCount++;
        this.lastTransitionReason = `last-resort water grid scale (${metrics.avgFrameMs.toFixed(1)}ms avg)`;
        this.resetSustainTimers();
        this.monitor.reset();
        this.warmupUntil = nowMs + 1500;
        this.performanceState = 'critical';
        this.emit();
        return;
      }
    }

    // Attempt gradual recovery after sustained headroom AND longer upgrade cooldown.
    const canUpgrade = nowMs - this.lastTransitionAt >= this.policy.upgradeCooldownMs;
    if (canUpgrade && this.recoverySince !== null && nowMs - this.recoverySince >= this.policy.recoverySustainMs) {
      // Always restore original full water simulation resolution FIRST.
      if (this.waterFallbackActive) {
        this.waterFallbackActive = false;
        this.waterGridScale = 1;
        this.lastTransitionAt = nowMs;
        this.transitionCount++;
        this.lastTransitionReason = `restored full water grid (${metrics.avgFrameMs.toFixed(1)}ms avg)`;
        this.resetSustainTimers();
        this.monitor.reset();
        this.performanceState = 'recovering';
        this.emit();
        return;
      }

      const idx = MODE_ORDER.indexOf(this.effectiveMode);
      if (idx >= 0 && idx < MODE_ORDER.length - 1) {
        const higherMode = MODE_ORDER[idx + 1];
        this.effectiveMode = higherMode;
        this.preFallbackMode = higherMode;
        this.lastTransitionAt = nowMs;
        this.transitionCount++;
        this.lastTransitionReason = `sustained recovery (${metrics.avgFrameMs.toFixed(1)}ms avg)`;
        this.resetSustainTimers();
        this.monitor.reset();
        this.performanceState = 'recovering';
        this.emit();
        return;
      }
    }

    if (nextState !== this.performanceState) {
      this.performanceState = nextState;
      this.emit();
    }
  }

  public reportWebGLFailure(reason = 'WebGL initialization failed'): void {
    if (this.destroyed) return;
    if (this.effectiveMode !== 'fallback') {
      this.preFallbackMode = this.effectiveMode;
    }
    this.webglUnavailable = true;
    this.effectiveMode = 'fallback';
    this.backgroundTelemetry.webglActive = false;
    this.transitionCount++;
    this.lastTransitionAt = this.nowFn();
    this.lastTransitionReason = reason;
    this.resetSustainTimers();
    this.emit();
  }

  public reportWebGLContextLost(): void {
    if (this.destroyed || this.webglContextLost) return;
    if (this.effectiveMode !== 'fallback') {
      this.preFallbackMode = this.effectiveMode;
    }
    this.webglContextLost = true;
    this.effectiveMode = 'fallback';
    this.backgroundTelemetry.webglActive = false;
    this.backgroundTelemetry.contextLost = true;
    this.transitionCount++;
    this.lastTransitionAt = this.nowFn();
    this.lastTransitionReason = 'WebGL context lost';
    this.resetSustainTimers();
    this.emit();
  }

  public reportWebGLContextRestored(): void {
    if (this.destroyed) return;
    this.webglContextLost = false;
    this.webglUnavailable = false;
    this.backgroundTelemetry.contextLost = false;
    this.backgroundTelemetry.webglActive = true;
    this.effectiveMode = this.preference !== 'auto' ? this.preference : this.preFallbackMode;
    const now = this.nowFn();
    this.warmupUntil = now + this.policy.warmupMs;
    this.lastTransitionAt = now;
    this.transitionCount++;
    this.lastTransitionReason = 'WebGL context restored';
    this.resetSustainTimers();
    this.monitor.reset();
    this.emit();
  }

  public setDocumentHidden(hidden: boolean): void {
    if (this.destroyed || this.capabilities.isDocumentHidden === hidden) return;
    this.capabilities = { ...this.capabilities, isDocumentHidden: hidden };
    this.resetSustainTimers();

    if (hidden) {
      this.monitor.pause();
      this.stopMonitoring();
      this.performanceState = 'paused';
    } else {
      this.monitor.resume();
      this.monitor.reset();
      const now = this.nowFn();
      this.warmupUntil = now + this.policy.warmupMs;
      this.performanceState = this.capabilities.prefersReducedMotion ? 'reduced-motion' : 'initializing';
      if (!this.capabilities.prefersReducedMotion) {
        this.startMonitoring();
      }
    }
    this.emit();
  }

  public setReducedMotion(reduced: boolean): void {
    if (this.destroyed || this.capabilities.prefersReducedMotion === reduced) return;
    this.capabilities = { ...this.capabilities, prefersReducedMotion: reduced };
    this.resetSustainTimers();

    if (reduced) {
      this.monitor.pause();
      this.stopMonitoring();
      this.performanceState = 'reduced-motion';
    } else {
      this.monitor.resume();
      this.monitor.reset();
      this.warmupUntil = this.nowFn() + this.policy.warmupMs;
      this.performanceState = this.capabilities.isDocumentHidden ? 'paused' : 'initializing';
      if (!this.capabilities.isDocumentHidden) {
        this.startMonitoring();
      }
    }
    this.emit();
  }

  public handleResize(): void {
    if (this.destroyed) return;
    // Reuse existing WebGL capability probe so resize never leaks extra GL contexts.
    const next = detectDeviceCapabilities({
      webgl: this.capabilities.webgl,
      canvas2dSupported: this.capabilities.canvas2dSupported,
      svgFilterSupported: this.capabilities.svgFilterSupported,
    });

    const changed =
      next.deviceClass !== this.capabilities.deviceClass ||
      next.devicePixelRatio !== this.capabilities.devicePixelRatio ||
      next.viewportWidth !== this.capabilities.viewportWidth ||
      next.viewportHeight !== this.capabilities.viewportHeight ||
      next.isCoarsePointer !== this.capabilities.isCoarsePointer;

    if (!changed) return;

    this.capabilities = next;
    // Reset warmup briefly after resize/orientation change to ignore layout reflow spikes.
    this.warmupUntil = this.nowFn() + 1200;
    this.resetSustainTimers();
    this.emit();
  }

  /** Mutates telemetry in-place without triggering React re-renders. */
  public reportWaterTelemetry(partial: Partial<WaterTelemetry>): void {
    Object.assign(this.waterTelemetry, partial);
  }

  /** Mutates telemetry in-place without triggering React re-renders. */
  public reportBackgroundTelemetry(partial: Partial<BackgroundTelemetry>): void {
    Object.assign(this.backgroundTelemetry, partial);
  }

  public startMonitoring(): void {
    if (
      this.destroyed ||
      this.monitoring ||
      typeof window === 'undefined' ||
      typeof requestAnimationFrame !== 'function' ||
      this.capabilities.isDocumentHidden ||
      this.capabilities.prefersReducedMotion
    ) {
      return;
    }

    this.monitoring = true;
    const loop = (timestamp: number) => {
      if (!this.monitoring || this.destroyed) return;
      this.recordFrame(timestamp);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public stopMonitoring(): void {
    this.monitoring = false;
    if (this.rafId) {
      if (typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this.rafId);
      }
      this.rafId = 0;
    }
  }

  public getStartedAt(): number {
    return this.startedAt;
  }

  public destroy(): void {
    this.destroyed = true;
    this.stopMonitoring();
    this.listeners.clear();
  }
}
