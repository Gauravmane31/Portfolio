import type {
  CapabilityTier,
  DeviceCapabilities,
  DeviceClass,
  WebGLSupportInfo,
} from './performanceTypes';

const SOFTWARE_RENDERER_PATTERN = /swiftshader|llvmpipe|software|mesa offscreen|basic render driver/i;

export function classifyDeviceClass(viewportWidth: number, isCoarsePointer: boolean): DeviceClass {
  // Matches WaterRipple.tsx breakpoints verbatim so defaults stay aligned.
  if (isCoarsePointer || viewportWidth < 768) return 'mobile';
  if (viewportWidth < 1100) return 'tablet';
  return 'desktop';
}

function safeMatchMedia(query: string): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  try {
    return window.matchMedia(query).matches;
  } catch {
    return false;
  }
}

export function probeCanvas2dSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext && canvas.getContext('2d'));
  } catch {
    return false;
  }
}

export function probeSvgFilterSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    return typeof document.createElementNS === 'function' &&
      'SVGFEImageElement' in window &&
      'SVGFEDisplacementMapElement' in window;
  } catch {
    return false;
  }
}

export function probeWebGLSupport(): WebGLSupportInfo {
  const result: WebGLSupportInfo = {
    webgl1: false,
    webgl2: false,
    renderer: null,
    vendor: null,
    isSoftwareRenderer: false,
    initError: null,
  };

  if (typeof document === 'undefined') return result;

  let probeCanvas: HTMLCanvasElement | null = null;
  try {
    probeCanvas = document.createElement('canvas');
    probeCanvas.width = 1;
    probeCanvas.height = 1;

    const opts: WebGLContextAttributes = {
      alpha: false,
      antialias: false,
      powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: false,
    };

    const gl2 = probeCanvas.getContext('webgl2', opts) as WebGL2RenderingContext | null;
    const gl = gl2 ?? (probeCanvas.getContext('webgl', opts) as WebGLRenderingContext | null);

    result.webgl2 = Boolean(gl2);
    result.webgl1 = Boolean(gl);

    if (gl) {
      try {
        const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
        if (debugExt) {
          const renderer = gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL);
          const vendor = gl.getParameter(debugExt.UNMASKED_VENDOR_WEBGL);
          result.renderer = typeof renderer === 'string' ? renderer : null;
          result.vendor = typeof vendor === 'string' ? vendor : null;
        }
      } catch {
        // Browsers may block debug renderer info for fingerprinting protection.
      }

      if (result.renderer && SOFTWARE_RENDERER_PATTERN.test(result.renderer)) {
        result.isSoftwareRenderer = true;
      }

      // Release probe context promptly to stay well under browser context limits.
      try {
        const loseExt = gl.getExtension('WEBGL_lose_context');
        loseExt?.loseContext();
      } catch {
        // Ignore if unsupported.
      }
    }
  } catch (err) {
    result.initError = err instanceof Error ? err.message : 'WebGL probe failed';
  } finally {
    probeCanvas = null;
  }

  return result;
}

export interface CapabilityScoreInput {
  hardwareConcurrency: number | null;
  deviceMemoryGb: number | null;
  webgl: WebGLSupportInfo;
  devicePixelRatio: number;
  deviceClass: DeviceClass;
}

/**
 * Score capability based on actual hardware/feature signals rather than assuming
 * mobile devices are weak. A capable phone with 6-8 cores, ample memory, and WebGL2
 * earns HIGH just like a desktop.
 */
export function evaluateCapabilityTier(input: CapabilityScoreInput): CapabilityTier {
  if (!input.webgl.webgl1 && !input.webgl.webgl2) {
    return 'lite';
  }
  if (input.webgl.isSoftwareRenderer) {
    return 'lite';
  }

  let score = 0;

  if (input.webgl.webgl2) score += 2;
  else if (input.webgl.webgl1) score += 1;

  if (input.hardwareConcurrency !== null) {
    if (input.hardwareConcurrency >= 8) score += 3;
    else if (input.hardwareConcurrency >= 6) score += 2;
    else if (input.hardwareConcurrency >= 4) score += 1;
    else score -= 1;
  } else {
    // Unknown concurrency: assume moderate capability, never punish blindly.
    score += 1;
  }

  if (input.deviceMemoryGb !== null) {
    if (input.deviceMemoryGb >= 8) score += 3;
    else if (input.deviceMemoryGb >= 4) score += 2;
    else if (input.deviceMemoryGb >= 2) score += 0;
    else score -= 2;
  } else {
    // Safari / Firefox do not expose deviceMemory; stay optimistic rather than downgrading.
    score += 1.5;
  }

  // Slight caution for ultra-dense DPR on small/low-core hardware only.
  if (input.devicePixelRatio >= 3 && input.hardwareConcurrency !== null && input.hardwareConcurrency <= 4) {
    score -= 0.5;
  }

  if (score >= 5.5) return 'high';
  if (score >= 3) return 'balanced';
  return 'lite';
}

export interface DetectCapabilitiesOverrides {
  webgl?: WebGLSupportInfo;
  canvas2dSupported?: boolean;
  svgFilterSupported?: boolean;
}

export function detectDeviceCapabilities(
  overrides: DetectCapabilitiesOverrides = {},
): DeviceCapabilities {
  const isBrowser = typeof window !== 'undefined' && typeof document !== 'undefined';

  const viewportWidth = isBrowser ? window.innerWidth : 1440;
  const viewportHeight = isBrowser ? window.innerHeight : 900;
  const devicePixelRatio = isBrowser ? Math.max(1, window.devicePixelRatio || 1) : 1;

  const isCoarsePointer = safeMatchMedia('(pointer: coarse)');
  const prefersReducedMotion = safeMatchMedia('(prefers-reduced-motion: reduce)');
  const isDocumentHidden = isBrowser ? Boolean(document.hidden) : false;

  const nav = isBrowser ? (navigator as Navigator & { deviceMemory?: number }) : null;
  const rawCores = nav?.hardwareConcurrency;
  const hardwareConcurrency =
    typeof rawCores === 'number' && Number.isFinite(rawCores) && rawCores > 0 ? rawCores : null;

  const rawMem = nav?.deviceMemory;
  const deviceMemoryGb =
    typeof rawMem === 'number' && Number.isFinite(rawMem) && rawMem > 0 ? rawMem : null;

  const isTouchDevice =
    isCoarsePointer ||
    (isBrowser && ('ontouchstart' in window || (nav?.maxTouchPoints ?? 0) > 0));

  const deviceClass = classifyDeviceClass(viewportWidth, isCoarsePointer);
  const webgl = overrides.webgl ?? probeWebGLSupport();
  const canvas2dSupported = overrides.canvas2dSupported ?? probeCanvas2dSupport();
  const svgFilterSupported = overrides.svgFilterSupported ?? probeSvgFilterSupport();

  const capabilityTier = evaluateCapabilityTier({
    hardwareConcurrency,
    deviceMemoryGb,
    webgl,
    devicePixelRatio,
    deviceClass,
  });

  return {
    deviceClass,
    capabilityTier,
    hardwareConcurrency,
    deviceMemoryGb,
    viewportWidth,
    viewportHeight,
    devicePixelRatio,
    isCoarsePointer,
    isTouchDevice,
    prefersReducedMotion,
    isDocumentHidden,
    canvas2dSupported,
    svgFilterSupported,
    webgl,
  };
}
