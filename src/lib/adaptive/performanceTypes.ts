export type QualityMode = 'high' | 'balanced' | 'lite' | 'fallback';

export type QualityPreference = 'auto' | 'high' | 'balanced' | 'lite';

export type DeviceClass = 'desktop' | 'tablet' | 'mobile';

export type CapabilityTier = 'high' | 'balanced' | 'lite';

export type PerformanceState =
  | 'initializing'
  | 'nominal'
  | 'stressed'
  | 'critical'
  | 'recovering'
  | 'paused'
  | 'reduced-motion';

export interface WebGLSupportInfo {
  webgl1: boolean;
  webgl2: boolean;
  renderer: string | null;
  vendor: string | null;
  isSoftwareRenderer: boolean;
  initError: string | null;
}

export interface DeviceCapabilities {
  deviceClass: DeviceClass;
  capabilityTier: CapabilityTier;
  hardwareConcurrency: number | null;
  deviceMemoryGb: number | null;
  viewportWidth: number;
  viewportHeight: number;
  devicePixelRatio: number;
  isCoarsePointer: boolean;
  isTouchDevice: boolean;
  prefersReducedMotion: boolean;
  isDocumentHidden: boolean;
  canvas2dSupported: boolean;
  svgFilterSupported: boolean;
  webgl: WebGLSupportInfo;
}

export interface WaterSimulationSettings {
  readonly lifetimeMs: number;
  readonly dampingDesktop: number;
  readonly dampingTablet: number;
  readonly dampingMobile: number;
  readonly waveSpeed: number;
  readonly moveThrottleMs: number;
  readonly touchThrottleMs: number;
  readonly moveStrength: number;
  readonly clickStrength: number;
  readonly touchMoveStrength: number;
  readonly touchTapStrength: number;
  readonly moveRadiusNorm: number;
  readonly clickRadiusNorm: number;
  readonly displacementDesktop: number;
  readonly displacementTablet: number;
  readonly displacementMobile: number;
  readonly maxActiveDisturbanceEnergy: number;
  readonly filterPoolSize: number;
  readonly baseGridCols: number;
  readonly baseDisplacement: number;
  /** Strictly 1 unless absolute last-resort water fallback is explicitly triggered. */
  readonly gridColsScale: number;
  readonly isFallbackScaled: boolean;
}

export interface WaterRefractionSettings {
  readonly displacementEnabled: boolean;
  readonly gaussianBlurEnabled: boolean;
  readonly causticsEnabled: boolean;
  readonly causticsDprCap: number;
}

export interface BackgroundWebGLSettings {
  readonly enabled: boolean;
  readonly resolutionScale: number;
  readonly targetFps: number;
}

export interface ParticleSettings {
  readonly enabled: boolean;
  readonly dustCountScale: number;
  readonly bubbleCountScale: number;
  readonly maxDpr: number;
  readonly targetFps: number;
}

export interface DecorativeSettings {
  readonly cssCausticsEnabled: boolean;
  readonly cssCausticsAnimated: boolean;
  readonly liquidSeparatorsAnimated: boolean;
  readonly ambientGlowBlobs: boolean;
}

export interface NonEssentialSettings {
  readonly gridBgEnabled: boolean;
  readonly lightRayOverlays: boolean;
}

export interface QualityPreset {
  readonly mode: QualityMode;
  readonly waterSimulation: WaterSimulationSettings;
  readonly waterRefraction: WaterRefractionSettings;
  readonly backgroundWebGL: BackgroundWebGLSettings;
  readonly particles: ParticleSettings;
  readonly decorative: DecorativeSettings;
  readonly nonEssential: NonEssentialSettings;
}

export interface FrameMetrics {
  fps: number;
  avgFrameMs: number;
  p95FrameMs: number;
  droppedFramePct: number;
  sampleCount: number;
  lastFrameMs: number;
  isStressed: boolean;
  isCritical: boolean;
  isRecovering: boolean;
}

export interface WaterTelemetry {
  gridCols: number;
  gridRows: number;
  displacement: number;
  active: boolean;
  fallbackActive: boolean;
}

export interface BackgroundTelemetry {
  width: number;
  height: number;
  dustCount: number;
  bubbleCount: number;
  webglActive: boolean;
  contextLost: boolean;
}

export interface AdaptiveSnapshot {
  preference: QualityPreference;
  effectiveMode: QualityMode;
  isManualOverride: boolean;
  performanceState: PerformanceState;
  capabilities: DeviceCapabilities;
  preset: QualityPreset;
  waterFallbackActive: boolean;
  waterGridScale: number;
  webglContextLost: boolean;
  webglUnavailable: boolean;
  transitionCount: number;
  lastTransitionReason: string;
}

export interface AdaptiveTelemetry {
  metrics: FrameMetrics;
  water: WaterTelemetry;
  background: BackgroundTelemetry;
}

export const ADAPTIVE_STORAGE_KEY = 'gm-adaptive-quality-pref';
