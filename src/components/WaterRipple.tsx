'use client';

import { useEffect, useRef } from 'react';
import { useAdaptiveQuality } from './adaptive/useAdaptiveQuality';

/**
 * Central configuration for the 2D shallow-water wave simulation and live DOM
 * optical refraction. Settling time (~980ms) sits within the 800-1200ms target.
 */
export const WATER_CONFIG = {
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

type DeviceTier = 'desktop' | 'tablet' | 'mobile';

function getDeviceTier(vw: number, coarse: boolean): DeviceTier {
  if (coarse || vw < 768) return 'mobile';
  if (vw < 1100) return 'tablet';
  return 'desktop';
}

function getGridSize(vw: number, vh: number, tier: DeviceTier, gridColsScale = 1) {
  const baseCols = tier === 'desktop' ? 144 : tier === 'tablet' ? 104 : 68;
  const targetCols = gridColsScale < 1 ? Math.max(48, Math.round(baseCols * gridColsScale)) : baseCols;
  const aspect = Math.max(0.45, Math.min(2.2, vh / Math.max(1, vw)));
  const rows = Math.max(40, Math.min(96, Math.round(targetCols * aspect)));
  return { cols: targetCols, rows };
}

export default function WaterRipple() {
  const causticCanvasRef = useRef<HTMLCanvasElement>(null);
  const filterRefs = useRef<(SVGFilterElement | null)[]>([]);
  const feImageRefs = useRef<(SVGFEImageElement | null)[]>([]);
  const feDispRefs = useRef<(SVGFEDisplacementMapElement | null)[]>([]);
  const { manager, snapshot } = useAdaptiveQuality();
  const managerRef = useRef(manager);
  const gridScaleRef = useRef(1);
  const fallbackActiveRef = useRef(false);
  const resizeHookRef = useRef<(() => void) | null>(null);
  const telemetryHookRef = useRef<(() => void) | null>(null);

  managerRef.current = manager;

  useEffect(() => {
    const nextScale = snapshot?.preset.waterSimulation.gridColsScale ?? 1;
    const nextFallback = snapshot?.waterFallbackActive ?? false;
    const scaleChanged = nextScale !== gridScaleRef.current;
    gridScaleRef.current = nextScale;
    fallbackActiveRef.current = nextFallback;
    if (scaleChanged) {
      resizeHookRef.current?.();
    } else if (manager) {
      telemetryHookRef.current?.();
    }
  }, [manager, snapshot?.preset.waterSimulation.gridColsScale, snapshot?.waterFallbackActive]);

  useEffect(() => {
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarseQuery = window.matchMedia('(pointer: coarse)');
    let reduced = motionQuery.matches;
    let coarse = coarseQuery.matches;

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let tier: DeviceTier = getDeviceTier(vw, coarse);
    let { cols, rows } = getGridSize(vw, vh, tier, gridScaleRef.current);

    const reportTelemetry = (isActive: boolean) => {
      const displacement =
        tier === 'desktop'
          ? WATER_CONFIG.displacementDesktop
          : tier === 'tablet'
            ? WATER_CONFIG.displacementTablet
            : WATER_CONFIG.displacementMobile;
      managerRef.current?.reportWaterTelemetry({
        gridCols: cols,
        gridRows: rows,
        displacement,
        active: isActive,
        fallbackActive: fallbackActiveRef.current,
      });
    };

    // Double-buffered shallow-water height fields (preallocated, zero per-frame GC).
    let hPrev = new Float32Array(cols * rows);
    let hCurr = new Float32Array(cols * rows);
    let hNext = new Float32Array(cols * rows);

    // Offscreen canvas encoding surface normals (R = dx, G = dy) for <feDisplacementMap>.
    const mapCanvas = document.createElement('canvas');
    mapCanvas.width = cols;
    mapCanvas.height = rows;
    const mapCtx = mapCanvas.getContext('2d', { willReadFrequently: false });
    let mapImgData = mapCtx ? mapCtx.createImageData(cols, rows) : null;

    // Caustic specular highlight buffer (upscaled smoothly onto causticCanvasRef).
    const specCanvas = document.createElement('canvas');
    specCanvas.width = cols;
    specCanvas.height = rows;
    const specCtx = specCanvas.getContext('2d', { willReadFrequently: false });
    let specImgData = specCtx ? specCtx.createImageData(cols, rows) : null;

    const touchedElements = new Set<HTMLElement>();
    let targetNodes: HTMLElement[] = [];
    let rafId = 0;
    let running = false;
    let lastInputTime = 0;
    let lastFrameTime = 0;
    let lastMoveDispatch = 0;
    let lastTouchDispatch = 0;
    let lastPtrX = -1;
    let lastPtrY = -1;
    let lastTouchX = -1;
    let lastTouchY = -1;
    let seedCounter = 1;

    const refreshTargets = () => {
      targetNodes = Array.from(
        document.querySelectorAll<HTMLElement>('main > section, main > article, footer'),
      );
    };

    const clearAllFilters = () => {
      touchedElements.forEach((el) => {
        if (el.style.filter) el.style.filter = '';
      });
      touchedElements.clear();
    };

    const resetSimulation = () => {
      hPrev.fill(0);
      hCurr.fill(0);
      hNext.fill(0);
      clearAllFilters();
      const canvas = causticCanvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        ctx?.clearRect(0, 0, canvas.width, canvas.height);
      }
      running = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      reportTelemetry(false);
    };

    const syncCausticCanvasSize = () => {
      const canvas = causticCanvasRef.current;
      if (!canvas) return;
      const dpr = tier === 'mobile' ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(vw * dpr));
      canvas.height = Math.max(1, Math.round(vh * dpr));
    };

    const handleResize = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      coarse = coarseQuery.matches;
      tier = getDeviceTier(vw, coarse);
      const nextSize = getGridSize(vw, vh, tier, gridScaleRef.current);
      if (nextSize.cols !== cols || nextSize.rows !== rows) {
        cols = nextSize.cols;
        rows = nextSize.rows;
        hPrev = new Float32Array(cols * rows);
        hCurr = new Float32Array(cols * rows);
        hNext = new Float32Array(cols * rows);
        mapCanvas.width = cols;
        mapCanvas.height = rows;
        specCanvas.width = cols;
        specCanvas.height = rows;
        mapImgData = mapCtx ? mapCtx.createImageData(cols, rows) : null;
        specImgData = specCtx ? specCtx.createImageData(cols, rows) : null;
      }
      syncCausticCanvasSize();
      clearAllFilters();
      reportTelemetry(running);
    };
    resizeHookRef.current = handleResize;
    telemetryHookRef.current = () => reportTelemetry(running);

    /**
     * Inject an organic localized disturbance into the height field.
     * Uses slight azimuthal modulation and velocity wake alignment so waves look
     * fluid and organic rather than rigid radar rings.
     */
    const injectDisturbance = (
      clientX: number,
      clientY: number,
      strength: number,
      radiusNorm: number,
      vx = 0,
      vy = 0,
    ) => {
      if (reduced || vw <= 0 || vh <= 0) return;

      const gxCenter = (clientX / vw) * cols;
      const gyCenter = (clientY / vh) * rows;
      const minGrid = Math.min(cols, rows);
      const rGrid = Math.max(2.2, minGrid * radiusNorm);
      const rCeil = Math.ceil(rGrid * 2.4);

      const speed = Math.hypot(vx, vy);
      const dirX = speed > 0.5 ? vx / speed : 0;
      const dirY = speed > 0.5 ? vy / speed : 0;
      const phaseSeed = (seedCounter++ * 1.6180339) % (Math.PI * 2);

      const minX = Math.max(1, Math.floor(gxCenter - rCeil));
      const maxX = Math.min(cols - 2, Math.ceil(gxCenter + rCeil));
      const minY = Math.max(1, Math.floor(gyCenter - rCeil));
      const maxY = Math.min(rows - 2, Math.ceil(gyCenter + rCeil));

      for (let y = minY; y <= maxY; y++) {
        const dy = y - gyCenter;
        for (let x = minX; x <= maxX; x++) {
          const dx = x - gxCenter;
          const distSq = dx * dx + dy * dy;
          if (distSq > rCeil * rCeil) continue;

          const dist = Math.sqrt(distSq);
          const angle = Math.atan2(dy, dx);
          // Subtle organic irregularity so ripples never look like sterile circles
          const organic =
            1 +
            0.14 * Math.sin(angle * 3 + phaseSeed) +
            0.09 * Math.cos(angle * 5 - phaseSeed * 1.7);
          // Slight wake elongation along movement direction
          const wakeBias = speed > 1 ? 1 + 0.16 * ((dx * dirX + dy * dirY) / (rGrid + 0.5)) : 1;
          const sigma = rGrid * organic;
          const falloff = Math.exp(-distSq / (2 * sigma * sigma));
          // Zero-mean Mexican-hat-like gentle displacement profile produces cleaner waves
          const profile = (1 - 0.45 * (dist / (sigma + 0.001))) * falloff;
          const idx = y * cols + x;
          hCurr[idx] = Math.max(-2.4, Math.min(2.4, hCurr[idx] - strength * profile * wakeBias * 0.48));
        }
      }

      lastInputTime = performance.now();
      if (!running) {
        refreshTargets();
        running = true;
        reportTelemetry(true);
        lastFrameTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const stepPhysics = (damping: number) => {
      const c2 = WATER_CONFIG.waveSpeed;
      for (let y = 1; y < rows - 1; y++) {
        const rowOffset = y * cols;
        const upOffset = (y - 1) * cols;
        const dnOffset = (y + 1) * cols;
        for (let x = 1; x < cols - 1; x++) {
          const i = rowOffset + x;
          // 9-point isotropic Mehrstellen Laplacian prevents square/diamond grid artifacts
          const cardinal = hCurr[i - 1] + hCurr[i + 1] + hCurr[upOffset + x] + hCurr[dnOffset + x];
          const diagonal =
            hCurr[upOffset + x - 1] +
            hCurr[upOffset + x + 1] +
            hCurr[dnOffset + x - 1] +
            hCurr[dnOffset + x + 1];
          const laplacian = (4 * cardinal + diagonal - 20 * hCurr[i]) / 6;
          const next = (2 * hCurr[i] - hPrev[i] + c2 * laplacian) * damping;
          hNext[i] = Math.abs(next) < 1e-5 ? 0 : next;
        }
      }
      // Rotate buffers
      const tmp = hPrev;
      hPrev = hCurr;
      hCurr = hNext;
      hNext = tmp;
    };

    const tick = (now: number) => {
      if (reduced || document.hidden) {
        resetSimulation();
        return;
      }

      const idleMs = now - lastInputTime;
      if (idleMs > WATER_CONFIG.lifetimeMs) {
        resetSimulation();
        return;
      }

      const dt = Math.min(34, Math.max(8, now - lastFrameTime));
      lastFrameTime = now;

      // Smooth fade-out envelope during the tail of the lifetime window
      const fadeStart = WATER_CONFIG.lifetimeMs * 0.58;
      let fadeEnvelope = 1;
      if (idleMs > fadeStart) {
        const t = Math.min(1, (idleMs - fadeStart) / (WATER_CONFIG.lifetimeMs - fadeStart));
        fadeEnvelope = (1 - t) * (1 - t);
      }

      const baseDamping =
        tier === 'desktop'
          ? WATER_CONFIG.dampingDesktop
          : tier === 'tablet'
            ? WATER_CONFIG.dampingTablet
            : WATER_CONFIG.dampingMobile;
      // Normalize sub-steps to ~60Hz
      const subSteps = dt > 22 ? 2 : 1;
      for (let s = 0; s < subSteps; s++) {
        stepPhysics(baseDamping);
      }

      // Compute normals -> displacement map + subtle specular caustic highlights + active bounding box
      let maxEnergy = 0;
      let minGX = cols;
      let maxGX = 0;
      let minGY = rows;
      let maxGY = 0;

      const mapData = mapImgData?.data;
      const specData = specImgData?.data;

      // Neutral fill for borders
      if (mapData && specData) {
        for (let y = 0; y < rows; y++) {
          const rowOffset = y * cols;
          const isBorder = y === 0 || y === rows - 1;
          for (let x = 0; x < cols; x++) {
            const i = rowOffset + x;
            const p = i * 4;
            if (isBorder || x === 0 || x === cols - 1) {
              mapData[p] = 128;
              mapData[p + 1] = 128;
              mapData[p + 2] = 128;
              mapData[p + 3] = 255;
              specData[p] = 0;
              specData[p + 1] = 0;
              specData[p + 2] = 0;
              specData[p + 3] = 0;
              continue;
            }

            const center = hCurr[i];
            const gx = (hCurr[i - 1] - hCurr[i + 1]) * fadeEnvelope;
            const gy = (hCurr[i - cols] - hCurr[i + cols]) * fadeEnvelope;
            const slopeMag = Math.abs(gx) + Math.abs(gy);
            const energy = Math.abs(center) * fadeEnvelope + slopeMag * 0.65;

            if (energy > maxEnergy) maxEnergy = energy;
            if (energy > 0.008) {
              if (x < minGX) minGX = x;
              if (x > maxGX) maxGX = x;
              if (y < minGY) minGY = y;
              if (y > maxGY) maxGY = y;
            }

            // Encode surface gradient into R (horizontal) and G (vertical) channels around 128
            const rx = Math.max(0, Math.min(255, Math.round(128 + gx * 165)));
            const ry = Math.max(0, Math.min(255, Math.round(128 + gy * 165)));
            mapData[p] = rx;
            mapData[p + 1] = ry;
            mapData[p + 2] = 128;
            mapData[p + 3] = 255;

            // Subtle directional water light refraction sheen (no hard rings)
            const curvature = (hCurr[i - 1] + hCurr[i + 1] + hCurr[i - cols] + hCurr[i + cols]) * 0.25 - center;
            const spec = Math.max(0, (gx * 0.55 + gy * 0.85) * 0.85 + curvature * 1.05) * fadeEnvelope;
            const alpha = Math.min(22, Math.round(spec * 54));
            specData[p] = 172;
            specData[p + 1] = 242;
            specData[p + 2] = 255;
            specData[p + 3] = alpha;
          }
        }
      }

      if (maxEnergy < WATER_CONFIG.maxActiveDisturbanceEnergy) {
        resetSimulation();
        return;
      }

      // Draw specular caustic sheen overlay
      const causticCanvas = causticCanvasRef.current;
      if (causticCanvas && specCtx && specImgData) {
        specCtx.putImageData(specImgData, 0, 0);
        const cCtx = causticCanvas.getContext('2d');
        if (cCtx) {
          cCtx.clearRect(0, 0, causticCanvas.width, causticCanvas.height);
          cCtx.imageSmoothingEnabled = true;
          cCtx.imageSmoothingQuality = 'high';
          cCtx.drawImage(specCanvas, 0, 0, causticCanvas.width, causticCanvas.height);
        }
      }

      // Apply live DOM displacement filter ONLY to visible sections intersecting the active ripple box
      if (mapCtx && mapImgData && minGX <= maxGX && minGY <= maxGY) {
        mapCtx.putImageData(mapImgData, 0, 0);
        const mapUrl = mapCanvas.toDataURL('image/png');

        const padPx = 42;
        const activeLeft = (minGX / cols) * vw - padPx;
        const activeRight = ((maxGX + 1) / cols) * vw + padPx;
        const activeTop = (minGY / rows) * vh - padPx;
        const activeBottom = ((maxGY + 1) / rows) * vh + padPx;

        const baseScale =
          tier === 'desktop'
            ? WATER_CONFIG.displacementDesktop
            : tier === 'tablet'
              ? WATER_CONFIG.displacementTablet
              : WATER_CONFIG.displacementMobile;
        const effectiveScale = (baseScale * fadeEnvelope).toFixed(2);

        if (!targetNodes.length) refreshTargets();

        const nextActive = new Set<HTMLElement>();
        let slot = 0;

        for (let i = 0; i < targetNodes.length && slot < WATER_CONFIG.filterPoolSize; i++) {
          const el = targetNodes[i];
          const rect = el.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0 || rect.height > 3600) continue;
          const inViewport = rect.bottom > 0 && rect.top < vh && rect.right > 0 && rect.left < vw;
          if (!inViewport) continue;
          const hitsRipple =
            rect.right >= activeLeft &&
            rect.left <= activeRight &&
            rect.bottom >= activeTop &&
            rect.top <= activeBottom;
          if (!hitsRipple) continue;

          const fEl = filterRefs.current[slot];
          const imgEl = feImageRefs.current[slot];
          const dispEl = feDispRefs.current[slot];
          if (!fEl || !imgEl || !dispEl) continue;

          fEl.setAttribute('x', '-18');
          fEl.setAttribute('y', '-18');
          fEl.setAttribute('width', String(Math.ceil(rect.width + 36)));
          fEl.setAttribute('height', String(Math.ceil(rect.height + 36)));

          imgEl.setAttribute('x', String(-rect.left));
          imgEl.setAttribute('y', String(-rect.top));
          imgEl.setAttribute('width', String(vw));
          imgEl.setAttribute('height', String(vh));
          imgEl.setAttribute('href', mapUrl);

          dispEl.setAttribute('scale', effectiveScale);

          const filterValue = `url(#water-refract-${slot})`;
          if (el.style.filter !== filterValue) {
            el.style.filter = filterValue;
          }
          nextActive.add(el);
          touchedElements.add(el);
          slot++;
        }

        // Remove filter immediately from sections no longer touched by any active wave
        touchedElements.forEach((el) => {
          if (!nextActive.has(el)) {
            el.style.filter = '';
            touchedElements.delete(el);
          }
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (reduced || coarse || event.pointerType === 'touch') return;
      const now = performance.now();
      if (now - lastMoveDispatch < WATER_CONFIG.moveThrottleMs) return;

      const x = event.clientX;
      const y = event.clientY;
      const dx = lastPtrX >= 0 ? x - lastPtrX : 0;
      const dy = lastPtrY >= 0 ? y - lastPtrY : 0;
      const dist = Math.hypot(dx, dy);

      if (lastPtrX >= 0 && dist < 1.5) return;

      lastMoveDispatch = now;

      // Interpolate wake points during rapid pointer sweeps so fast movement feels fluid
      const steps = dist > 26 ? Math.min(3, Math.floor(dist / 22)) : 1;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const ix = lastPtrX >= 0 ? lastPtrX + dx * t : x;
        const iy = lastPtrY >= 0 ? lastPtrY + dy * t : y;
        injectDisturbance(
          ix,
          iy,
          WATER_CONFIG.moveStrength / steps,
          WATER_CONFIG.moveRadiusNorm,
          dx,
          dy,
        );
      }
      lastPtrX = x;
      lastPtrY = y;
    };

    const onPointerDown = (event: PointerEvent) => {
      if (reduced || coarse || event.pointerType === 'touch') return;
      lastPtrX = event.clientX;
      lastPtrY = event.clientY;
      injectDisturbance(
        event.clientX,
        event.clientY,
        WATER_CONFIG.clickStrength,
        WATER_CONFIG.clickRadiusNorm,
      );
    };

    const onPointerLeave = () => {
      lastPtrX = -1;
      lastPtrY = -1;
    };

    const onTouchStart = (event: TouchEvent) => {
      if (reduced || event.touches.length !== 1) return;
      const t = event.touches[0];
      lastTouchX = t.clientX;
      lastTouchY = t.clientY;
      injectDisturbance(
        t.clientX,
        t.clientY,
        WATER_CONFIG.touchTapStrength,
        WATER_CONFIG.clickRadiusNorm,
      );
    };

    const onTouchMove = (event: TouchEvent) => {
      if (reduced || event.touches.length !== 1) return;
      const now = performance.now();
      if (now - lastTouchDispatch < WATER_CONFIG.touchThrottleMs) return;
      const t = event.touches[0];
      const dx = lastTouchX >= 0 ? t.clientX - lastTouchX : 0;
      const dy = lastTouchY >= 0 ? t.clientY - lastTouchY : 0;
      if (Math.hypot(dx, dy) < 4) return;
      lastTouchDispatch = now;
      lastTouchX = t.clientX;
      lastTouchY = t.clientY;
      injectDisturbance(
        t.clientX,
        t.clientY,
        WATER_CONFIG.touchMoveStrength,
        WATER_CONFIG.moveRadiusNorm,
        dx,
        dy,
      );
    };

    const onTouchEnd = () => {
      lastTouchX = -1;
      lastTouchY = -1;
    };

    const onMotionChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
      if (reduced) resetSimulation();
    };

    const onCoarseChange = () => {
      handleResize();
    };

    const onVisibilityChange = () => {
      if (document.hidden) resetSimulation();
    };

    syncCausticCanvasSize();
    refreshTargets();
    reportTelemetry(false);

    const observer = new MutationObserver(() => refreshTargets());
    const mainEl = document.querySelector('main');
    if (mainEl) observer.observe(mainEl, { childList: true });

    window.addEventListener('resize', handleResize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.documentElement.addEventListener('mouseleave', onPointerLeave, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    motionQuery.addEventListener('change', onMotionChange);
    coarseQuery.addEventListener('change', onCoarseChange);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      resizeHookRef.current = null;
      telemetryHookRef.current = null;
      resetSimulation();
      observer.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.documentElement.removeEventListener('mouseleave', onPointerLeave);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
      motionQuery.removeEventListener('change', onMotionChange);
      coarseQuery.removeEventListener('change', onCoarseChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const slots = Array.from({ length: WATER_CONFIG.filterPoolSize }, (_, i) => i);

  return (
    <>
      <svg aria-hidden width="0" height="0" className="pointer-events-none fixed left-0 top-0 overflow-hidden">
        <defs>
          {slots.map((idx) => (
            <filter
              key={idx}
              id={`water-refract-${idx}`}
              ref={(el) => {
                filterRefs.current[idx] = el;
              }}
              filterUnits="userSpaceOnUse"
              primitiveUnits="userSpaceOnUse"
              x="0"
              y="0"
              width="100"
              height="100"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                ref={(el) => {
                  feImageRefs.current[idx] = el;
                }}
                x="0"
                y="0"
                width="100"
                height="100"
                preserveAspectRatio="none"
                result="waterNormals"
              />
              <feGaussianBlur in="waterNormals" stdDeviation="2.2" result="smoothNormals" />
              <feDisplacementMap
                ref={(el) => {
                  feDispRefs.current[idx] = el;
                }}
                in="SourceGraphic"
                in2="smoothNormals"
                scale="0"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          ))}
        </defs>
      </svg>
      <canvas
        ref={causticCanvasRef}
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[44] h-full w-full mix-blend-screen"
      />
    </>
  );
}
