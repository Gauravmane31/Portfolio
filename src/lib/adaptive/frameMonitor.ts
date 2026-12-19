import type { FrameMetrics } from './performanceTypes';

export interface FrameMonitorConfig {
  /** Number of frame deltas stored in the rolling ring buffer. */
  windowSize: number;
  /** Deltas above this threshold are treated as tab stalls/background pauses and ignored. */
  maxValidDeltaMs: number;
  /** Threshold above which a frame counts as dropped (for ~60Hz budget). */
  droppedFrameThresholdMs: number;
  /** Rolling avg frame time above which the device is considered stressed. */
  stressAvgMs: number;
  /** P95 frame time above which the device is considered stressed. */
  stressP95Ms: number;
  /** Dropped-frame percentage above which the device is considered stressed. */
  stressDroppedPct: number;
  /** Severe thresholds used only after all non-water optimizations are exhausted. */
  criticalAvgMs: number;
  criticalP95Ms: number;
  /** Rolling avg frame time below which recovery is permitted. */
  recoveryAvgMs: number;
  /** P95 frame time below which recovery is permitted. */
  recoveryP95Ms: number;
  /** Dropped-frame percentage below which recovery is permitted. */
  recoveryDroppedPct: number;
  /** Minimum sample count before issuing stress/recovery signals. */
  minSamples: number;
}

export const DEFAULT_FRAME_MONITOR_CONFIG: FrameMonitorConfig = {
  windowSize: 120,
  maxValidDeltaMs: 250,
  droppedFrameThresholdMs: 33.4,
  stressAvgMs: 30,
  stressP95Ms: 46,
  stressDroppedPct: 35,
  criticalAvgMs: 46,
  criticalP95Ms: 72,
  recoveryAvgMs: 20,
  recoveryP95Ms: 28,
  recoveryDroppedPct: 10,
  minSamples: 24,
};

/**
 * Allocation-free rolling frame-time monitor using a fixed Float64Array ring buffer.
 */
export class FrameMonitor {
  private readonly config: FrameMonitorConfig;
  private readonly buffer: Float64Array;
  private readonly sortScratch: Float64Array;
  private head = 0;
  private count = 0;
  private lastTimestamp: number | null = null;
  private lastFrameMs = 0;
  private paused = false;

  constructor(config: Partial<FrameMonitorConfig> = {}) {
    this.config = { ...DEFAULT_FRAME_MONITOR_CONFIG, ...config };
    this.buffer = new Float64Array(this.config.windowSize);
    this.sortScratch = new Float64Array(this.config.windowSize);
  }

  public recordFrame(timestampMs: number): number | null {
    if (this.paused) {
      this.lastTimestamp = null;
      return null;
    }

    if (this.lastTimestamp === null) {
      this.lastTimestamp = timestampMs;
      return null;
    }

    const delta = timestampMs - this.lastTimestamp;
    this.lastTimestamp = timestampMs;

    // Ignore non-positive deltas or massive gaps (tab switches, debugger pauses).
    if (delta <= 0 || delta > this.config.maxValidDeltaMs) {
      return null;
    }

    this.pushSample(delta);
    return delta;
  }

  /** Directly push a measured frame duration in milliseconds (useful in tests and benchmarks). */
  public pushSample(deltaMs: number): void {
    if (this.paused || !Number.isFinite(deltaMs) || deltaMs <= 0 || deltaMs > this.config.maxValidDeltaMs) {
      return;
    }
    this.lastFrameMs = deltaMs;
    this.buffer[this.head] = deltaMs;
    this.head = (this.head + 1) % this.config.windowSize;
    if (this.count < this.config.windowSize) {
      this.count++;
    }
  }

  public pause(): void {
    this.paused = true;
    this.lastTimestamp = null;
  }

  public resume(): void {
    this.paused = false;
    this.lastTimestamp = null;
  }

  public reset(): void {
    this.head = 0;
    this.count = 0;
    this.lastTimestamp = null;
    this.lastFrameMs = 0;
    this.buffer.fill(0);
  }

  public getMetrics(): FrameMetrics {
    const n = this.count;
    if (n === 0) {
      return {
        fps: 0,
        avgFrameMs: 0,
        p95FrameMs: 0,
        droppedFramePct: 0,
        sampleCount: 0,
        lastFrameMs: 0,
        isStressed: false,
        isCritical: false,
        isRecovering: false,
      };
    }

    let sum = 0;
    let dropped = 0;
    for (let i = 0; i < n; i++) {
      const v = this.buffer[i];
      sum += v;
      if (v > this.config.droppedFrameThresholdMs) dropped++;
      this.sortScratch[i] = v;
    }

    // Sort only the active slice in-place without allocating a new array.
    this.sortScratch.subarray(0, n).sort();
    const p95Idx = Math.min(n - 1, Math.floor(n * 0.95));
    const avgFrameMs = sum / n;
    const p95FrameMs = this.sortScratch[p95Idx];
    const droppedFramePct = (dropped / n) * 100;
    const fps = avgFrameMs > 0 ? Math.min(240, 1000 / avgFrameMs) : 0;

    const enough = n >= this.config.minSamples;
    const isStressed =
      enough &&
      (avgFrameMs > this.config.stressAvgMs ||
        p95FrameMs > this.config.stressP95Ms ||
        droppedFramePct > this.config.stressDroppedPct);

    const isCritical =
      enough &&
      (avgFrameMs > this.config.criticalAvgMs || p95FrameMs > this.config.criticalP95Ms);

    const isRecovering =
      enough &&
      avgFrameMs < this.config.recoveryAvgMs &&
      p95FrameMs < this.config.recoveryP95Ms &&
      droppedFramePct < this.config.recoveryDroppedPct;

    return {
      fps,
      avgFrameMs,
      p95FrameMs,
      droppedFramePct,
      sampleCount: n,
      lastFrameMs: this.lastFrameMs,
      isStressed,
      isCritical,
      isRecovering,
    };
  }
}
