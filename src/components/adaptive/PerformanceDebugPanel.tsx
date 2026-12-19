'use client';

import { useEffect, useState } from 'react';
import { Activity, ChevronDown, ChevronUp } from 'lucide-react';
import { useAdaptiveQuality } from './useAdaptiveQuality';
import type { AdaptiveTelemetry } from '@/lib/adaptive/performanceTypes';

/**
 * Development-only diagnostics panel. Guarded by NODE_ENV === 'development'
 * both at the call site and internally so it is tree-shaken out of production builds.
 */
export default function PerformanceDebugPanel() {
  if (process.env.NODE_ENV !== 'development') return null;
  return <PerformanceDebugPanelInner />;
}

function PerformanceDebugPanelInner() {
  const { manager, snapshot } = useAdaptiveQuality();
  const [expanded, setExpanded] = useState(false);
  const [telemetry, setTelemetry] = useState<AdaptiveTelemetry | null>(null);

  useEffect(() => {
    if (!manager || !expanded) return;
    const sync = () => setTelemetry(manager.getTelemetry());
    sync();
    // Poll on a slow interval so the debug panel never affects render performance.
    const id = window.setInterval(sync, 500);
    return () => window.clearInterval(id);
  }, [manager, expanded]);

  if (!snapshot) return null;

  const caps = snapshot.capabilities;
  const webglLabel = caps.webgl.webgl2
    ? 'WebGL2'
    : caps.webgl.webgl1
      ? 'WebGL1'
      : 'Unavailable';

  return (
    <aside
      aria-label="Adaptive rendering debug panel"
      className="fixed bottom-4 left-[4.25rem] z-[60] max-w-[min(22rem,calc(100vw-5.5rem))] font-mono text-[10px] sm:bottom-6 sm:left-auto sm:right-20"
    >
      <div className="overflow-hidden rounded-xl border border-cyan/30 bg-[#04111D]/92 text-ink shadow-2xl backdrop-blur-md">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left transition hover:bg-cyan/10"
        >
          <span className="flex items-center gap-1.5 text-cyan">
            <Activity size={12} />
            <span>DEV · {snapshot.effectiveMode.toUpperCase()}</span>
          </span>
          {expanded ? <ChevronDown size={13} /> : <ChevronUp size={13} />}
        </button>

        {expanded && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-cyan/15 px-3 py-2.5 text-[10px] leading-tight">
            <dt className="text-muted">Mode</dt>
            <dd className="text-right">{snapshot.effectiveMode}</dd>

            <dt className="text-muted">Control</dt>
            <dd className="text-right">
              {snapshot.isManualOverride ? `Manual (${snapshot.preference})` : 'Automatic'}
            </dd>

            <dt className="text-muted">State</dt>
            <dd className="text-right">{snapshot.performanceState}</dd>

            <dt className="text-muted">Device</dt>
            <dd className="text-right">
              {caps.deviceClass} / tier:{caps.capabilityTier}
            </dd>

            <dt className="text-muted">FPS (est)</dt>
            <dd className="text-right">
              {telemetry && telemetry.metrics.sampleCount > 0
                ? telemetry.metrics.fps.toFixed(1)
                : '—'}
            </dd>

            <dt className="text-muted">Avg frame</dt>
            <dd className="text-right">
              {telemetry && telemetry.metrics.sampleCount > 0
                ? `${telemetry.metrics.avgFrameMs.toFixed(2)} ms`
                : '—'}
            </dd>

            <dt className="text-muted">P95 frame</dt>
            <dd className="text-right">
              {telemetry && telemetry.metrics.sampleCount > 0
                ? `${telemetry.metrics.p95FrameMs.toFixed(2)} ms`
                : '—'}
            </dd>

            <dt className="text-muted">DPR</dt>
            <dd className="text-right">{caps.devicePixelRatio.toFixed(2)}</dd>

            <dt className="text-muted">WebGL</dt>
            <dd className="text-right">
              {webglLabel}
              {snapshot.webglContextLost ? ' (lost)' : ''}
              {caps.webgl.isSoftwareRenderer ? ' (sw)' : ''}
            </dd>

            <dt className="text-muted">Water grid</dt>
            <dd className="text-right">
              {telemetry ? `${telemetry.water.gridCols}×${telemetry.water.gridRows}` : '—'}
            </dd>

            <dt className="text-muted">Displacement</dt>
            <dd className="text-right">
              {telemetry ? `${telemetry.water.displacement}px` : `${snapshot.preset.waterSimulation.baseDisplacement}px`}
            </dd>

            <dt className="text-muted">Particles</dt>
            <dd className="text-right">
              {telemetry
                ? `${telemetry.background.dustCount} dust · ${telemetry.background.bubbleCount} bubbles`
                : '—'}
            </dd>

            <dt className="text-muted">BG shader</dt>
            <dd className="text-right">
              {telemetry
                ? telemetry.background.webglActive
                  ? `${telemetry.background.width}×${telemetry.background.height}`
                  : 'Off (fallback)'
                : '—'}
            </dd>

            <dt className="text-muted">Water fallback</dt>
            <dd className={`text-right ${snapshot.waterFallbackActive ? 'text-amber-300' : 'text-aqua'}`}>
              {snapshot.waterFallbackActive
                ? `Active (${Math.round(snapshot.waterGridScale * 100)}%)`
                : 'Inactive (100%)'}
            </dd>
          </dl>
        )}
      </div>
    </aside>
  );
}
