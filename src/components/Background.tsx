'use client';

import { useEffect, useRef } from 'react';
import { useAdaptiveQuality } from './adaptive/useAdaptiveQuality';
import type { QualityPreset } from '@/lib/adaptive/performanceTypes';

type Particle = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  isBubble: boolean;
  phase: number;
};

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision mediump float;
varying vec2 v_uv;
uniform float u_time;
uniform float u_scroll;
uniform vec2 u_res;

float causticPattern(vec2 uv, float t) {
  vec2 p = mod(uv * 6.2831853, 6.2831853) - 250.0;
  vec2 i = p;
  float c = 1.0;
  float inten = 0.0055;
  for (int n = 0; n < 4; n++) {
    float ft = t * (1.0 - (3.2 / float(n + 1)));
    i = p + vec2(
      cos(ft - i.x) + sin(ft + i.y),
      sin(ft - i.y) + cos(ft + i.x)
    );
    c += 1.0 / length(vec2(
      p.x / (sin(i.x + ft) / inten),
      p.y / (cos(i.y + ft) / inten)
    ));
  }
  c /= 4.0;
  c = 1.17 - pow(c, 1.4);
  return clamp(pow(abs(c), 7.5), 0.0, 1.0);
}

void main() {
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 uv = vec2(v_uv.x * aspect, 1.0 - v_uv.y);

  // Subtle depth gradient shifting gently from illuminated cyan-blue to abyssal indigo
  float depthMix = clamp(u_scroll * 0.85 + (1.0 - v_uv.y) * 0.25, 0.0, 1.0);
  vec3 shallowCol = vec3(0.018, 0.088, 0.145);
  vec3 deepCol = vec3(0.012, 0.045, 0.095);
  vec3 col = mix(shallowCol, deepCol, depthMix);

  // Gentle slanted underwater light rays from top-left and top-right
  float rayCoord1 = uv.x * 1.15 - (1.0 - v_uv.y) * 0.42;
  float ray1 = smoothstep(0.55, 0.0, abs(sin(rayCoord1 * 3.1 + u_time * 0.12)));
  float ray2 = smoothstep(0.6, 0.0, abs(sin(rayCoord1 * 4.8 - u_time * 0.09 + 1.4)));
  float rayFade = smoothstep(0.05, 0.95, v_uv.y) * (1.0 - depthMix * 0.45);
  col += vec3(0.10, 0.42, 0.52) * (ray1 * 0.065 + ray2 * 0.04) * rayFade;

  // Shimmering underwater caustic web (fades subtly at greater depth)
  vec2 cUv = uv * 0.55 + vec2(0.0, u_scroll * 0.22);
  float caust = causticPattern(cUv, u_time * 0.24);
  float caustMask = (0.35 + 0.65 * v_uv.y) * (1.0 - depthMix * 0.35);
  col += vec3(0.18, 0.72, 0.86) * caust * 0.13 * caustMask;

  gl_FragColor = vec4(col, 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export default function Background() {
  const particleCanvasRef = useRef<HTMLCanvasElement>(null);
  const glCanvasRef = useRef<HTMLCanvasElement>(null);
  const { manager, snapshot } = useAdaptiveQuality();
  const managerRef = useRef(manager);
  const presetRef = useRef<QualityPreset | null>(snapshot?.preset ?? null);
  const applyPresetRef = useRef<((forceTelemetryOnly?: boolean) => void) | null>(null);
  const webglInitFailureRef = useRef<string | null>(null);
  const lastAppliedKeyRef = useRef<string>('');

  managerRef.current = manager;
  presetRef.current = snapshot?.preset ?? null;

  useEffect(() => {
    if (manager && webglInitFailureRef.current) {
      const reason = webglInitFailureRef.current;
      webglInitFailureRef.current = null;
      manager.reportWebGLFailure(reason);
    }

    if (!snapshot) return;
    const p = snapshot.preset;
    const nextKey = [
      snapshot.effectiveMode,
      p.backgroundWebGL.enabled,
      p.backgroundWebGL.resolutionScale,
      p.particles.dustCountScale,
      p.particles.bubbleCountScale,
      p.particles.maxDpr,
    ].join('|');

    if (nextKey !== lastAppliedKeyRef.current) {
      lastAppliedKeyRef.current = nextKey;
      applyPresetRef.current?.(false);
    } else if (manager) {
      applyPresetRef.current?.(true);
    }
  }, [manager, snapshot]);

  useEffect(() => {
    const particleCanvas = particleCanvasRef.current;
    const glCanvas = glCanvasRef.current;
    if (!particleCanvas) return;
    const ctx = particleCanvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const coarseQuery = window.matchMedia('(pointer: coarse)');
    let reduce = motionQuery.matches;
    let coarse = coarseQuery.matches;

    let w = 0;
    let h = 0;
    let lastDpr = 0;
    let lastCoarse = coarse;
    let raf = 0;
    let lastFrame = 0;
    let scrollNorm = 0;
    let particles: Particle[] = [];
    let dustCount = 0;
    let bubbleCount = 0;
    let contextLost = false;

    // Optional lightweight WebGL shader for underwater caustics & light rays
    let gl: WebGLRenderingContext | null = null;
    let program: WebGLProgram | null = null;
    let uTimeLoc: WebGLUniformLocation | null = null;
    let uScrollLoc: WebGLUniformLocation | null = null;
    let uResLoc: WebGLUniformLocation | null = null;
    let glBuffer: WebGLBuffer | null = null;

    const disposeGlResources = () => {
      if (gl) {
        if (glBuffer) {
          gl.deleteBuffer(glBuffer);
          glBuffer = null;
        }
        if (program) {
          gl.deleteProgram(program);
          program = null;
        }
      }
      uTimeLoc = null;
      uScrollLoc = null;
      uResLoc = null;
    };

    const initWebGL = (reportFailureOnError: boolean, ignorePresetDisabled = false) => {
      if (!glCanvas || contextLost) return false;
      const preset = presetRef.current;
      if (!ignorePresetDisabled && preset && !preset.backgroundWebGL.enabled) return false;

      try {
        if (!gl) {
          gl = glCanvas.getContext('webgl', {
            alpha: false,
            antialias: false,
            powerPreference: 'low-power',
          });
        }
        if (!gl) {
          if (reportFailureOnError) {
            if (managerRef.current) {
              managerRef.current.reportWebGLFailure('WebGL context unavailable');
            } else {
              webglInitFailureRef.current = 'WebGL context unavailable';
            }
          }
          return false;
        }
        if (program && glBuffer) return true;

        const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
        const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
        if (!vs || !fs) {
          if (vs) gl.deleteShader(vs);
          if (fs) gl.deleteShader(fs);
          if (reportFailureOnError) {
            if (managerRef.current) {
              managerRef.current.reportWebGLFailure('WebGL shader compilation failed');
            } else {
              webglInitFailureRef.current = 'WebGL shader compilation failed';
            }
          }
          return false;
        }

        const nextProgram = gl.createProgram();
        if (!nextProgram) {
          gl.deleteShader(vs);
          gl.deleteShader(fs);
          if (reportFailureOnError) {
            if (managerRef.current) {
              managerRef.current.reportWebGLFailure('WebGL program allocation failed');
            } else {
              webglInitFailureRef.current = 'WebGL program allocation failed';
            }
          }
          return false;
        }

        gl.attachShader(nextProgram, vs);
        gl.attachShader(nextProgram, fs);
        gl.linkProgram(nextProgram);
        // Shaders are no longer needed once linked into the program.
        gl.deleteShader(vs);
        gl.deleteShader(fs);

        if (!gl.getProgramParameter(nextProgram, gl.LINK_STATUS)) {
          gl.deleteProgram(nextProgram);
          if (reportFailureOnError) {
            if (managerRef.current) {
              managerRef.current.reportWebGLFailure('WebGL program link failed');
            } else {
              webglInitFailureRef.current = 'WebGL program link failed';
            }
          }
          return false;
        }

        program = nextProgram;
        gl.useProgram(program);
        glBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, glBuffer);
        gl.bufferData(
          gl.ARRAY_BUFFER,
          new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
          gl.STATIC_DRAW,
        );
        const posLoc = gl.getAttribLocation(program, 'a_pos');
        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
        uTimeLoc = gl.getUniformLocation(program, 'u_time');
        uScrollLoc = gl.getUniformLocation(program, 'u_scroll');
        uResLoc = gl.getUniformLocation(program, 'u_res');
        return true;
      } catch {
        disposeGlResources();
        gl = null;
        if (reportFailureOnError) {
          managerRef.current?.reportWebGLFailure('WebGL initialization threw an error');
        }
        return false;
      }
    };

    const reportTelemetry = () => {
      const bgEnabled = (presetRef.current?.backgroundWebGL.enabled ?? true) && !contextLost && Boolean(gl && program);
      managerRef.current?.reportBackgroundTelemetry({
        width: glCanvas && bgEnabled ? glCanvas.width : 0,
        height: glCanvas && bgEnabled ? glCanvas.height : 0,
        dustCount,
        bubbleCount,
        webglActive: bgEnabled,
        contextLost,
      });
    };

    const updateScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollNorm = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    const init = () => {
      const preset = presetRef.current;
      coarse = coarseQuery.matches;
      const maxDpr = preset ? preset.particles.maxDpr : coarse ? 1 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      w = window.innerWidth;
      h = window.innerHeight;
      lastDpr = dpr;
      lastCoarse = coarse;
      particleCanvas.width = Math.max(1, Math.round(w * dpr));
      particleCanvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const bgEnabled = preset ? preset.backgroundWebGL.enabled : true;
      if (bgEnabled && !contextLost) {
        initWebGL(true);
      }

      if (glCanvas && gl && program && bgEnabled && !contextLost) {
        const scale = preset
          ? preset.backgroundWebGL.resolutionScale
          : coarse || w < 768
            ? 0.25
            : 0.35;
        glCanvas.width = Math.max(64, Math.round(w * scale));
        glCanvas.height = Math.max(64, Math.round(h * scale));
        gl.viewport(0, 0, glCanvas.width, glCanvas.height);
      }

      const baseDust = reduce ? 8 : coarse || w < 768 ? 14 : Math.min(40, Math.floor(w / 32));
      const baseBubble = reduce ? 0 : coarse || w < 768 ? 3 : 7;
      const dustScale = preset ? preset.particles.dustCountScale : 1;
      const bubbleScale = preset ? preset.particles.bubbleCountScale : 1;

      dustCount = Math.max(reduce ? 4 : 6, Math.round(baseDust * dustScale));
      bubbleCount = reduce ? 0 : Math.max(1, Math.round(baseBubble * bubbleScale));

      particles = [
        ...Array.from({ length: dustCount }, () => ({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.08,
          vy: -(0.07 + Math.random() * 0.14),
          r: 0.6 + Math.random() * (coarse ? 1.1 : 1.7),
          alpha: 0.1 + Math.random() * 0.32,
          isBubble: false,
          phase: Math.random() * Math.PI * 2,
        })),
        ...Array.from({ length: bubbleCount }, () => ({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.12,
          vy: -(0.22 + Math.random() * 0.24),
          r: 2.2 + Math.random() * 3.4,
          alpha: 0.12 + Math.random() * 0.2,
          isBubble: true,
          phase: Math.random() * Math.PI * 2,
        })),
      ];
      updateScroll();
      reportTelemetry();
    };

    const draw = (now: number) => {
      const preset = presetRef.current;
      const targetFps = preset
        ? Math.max(preset.particles.targetFps, preset.backgroundWebGL.targetFps)
        : coarse || w < 768
          ? 30
          : 60;
      const minInterval =
        targetFps >= 60 ? 0 : targetFps > 0 ? Math.max(14, Math.round(1000 / targetFps) - 2) : 32;

      if (now - lastFrame >= minInterval || lastFrame === 0) {
        lastFrame = now;

        const bgEnabled = (preset?.backgroundWebGL.enabled ?? true) && !contextLost;
        if (bgEnabled && gl && program && glCanvas) {
          gl.useProgram(program);
          gl.uniform1f(uTimeLoc, reduce ? 1.2 : now * 0.001);
          gl.uniform1f(uScrollLoc, scrollNorm);
          gl.uniform2f(uResLoc, glCanvas.width, glCanvas.height);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }

        ctx.clearRect(0, 0, w, h);
        for (const p of particles) {
          if (!reduce) {
            p.x += p.vx + Math.sin(p.y * 0.01 + p.phase) * (p.isBubble ? 0.16 : 0.05);
            p.y += p.vy;
            if (p.y < -12) {
              p.y = h + 12;
              p.x = Math.random() * w;
            }
            if (p.x < -12) p.x = w + 12;
            if (p.x > w + 12) p.x = -12;
          }

          if (p.isBubble) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.strokeStyle = `rgba(182,244,255,${p.alpha})`;
            ctx.lineWidth = 0.85;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(p.x - p.r * 0.32, p.y - p.r * 0.32, Math.max(0.6, p.r * 0.24), 0, Math.PI * 2);
            ctx.fillStyle = `rgba(220,250,255,${p.alpha * 1.4})`;
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(182,244,255,${p.alpha})`;
            ctx.fill();
          }
        }
      }

      if (!reduce && !document.hidden) {
        raf = requestAnimationFrame(draw);
      }
    };

    const scheduleFrame = () => {
      if (reduce || document.hidden) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      disposeGlResources();
      managerRef.current?.reportWebGLContextLost();
      reportTelemetry();
    };

    const onContextRestored = () => {
      contextLost = false;
      // Ignore preset.backgroundWebGL.enabled because fallback mode disabled it during context loss.
      const ok = initWebGL(false, true);
      if (ok) {
        managerRef.current?.reportWebGLContextRestored();
      }
      init();
      draw(performance.now());
      scheduleFrame();
    };

    const onVis = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
      } else if (!reduce) {
        scheduleFrame();
      }
    };

    const onMotion = (e: MediaQueryListEvent) => {
      reduce = e.matches;
      cancelAnimationFrame(raf);
      init();
      draw(performance.now());
      scheduleFrame();
    };

    let resizeRaf = 0;
    const onResize = () => {
      if (resizeRaf) return;
      resizeRaf = requestAnimationFrame(() => {
        resizeRaf = 0;
        const nextCoarse = coarseQuery.matches;
        const preset = presetRef.current;
        const maxDpr = preset ? preset.particles.maxDpr : nextCoarse ? 1 : 2;
        const nextDpr = Math.min(window.devicePixelRatio || 1, maxDpr);
        const viewportChanged =
          window.innerWidth !== w ||
          window.innerHeight !== h ||
          nextDpr !== lastDpr ||
          nextCoarse !== lastCoarse;

        if (!viewportChanged) {
          // Only document scrollHeight changed (e.g. image load / disclosure); keep particles steady.
          updateScroll();
          return;
        }
        init();
        draw(performance.now());
        scheduleFrame();
      });
    };

    applyPresetRef.current = (forceTelemetryOnly = false) => {
      if (forceTelemetryOnly) {
        reportTelemetry();
        return;
      }
      init();
      draw(performance.now());
    };

    glCanvas?.addEventListener('webglcontextlost', onContextLost, false);
    glCanvas?.addEventListener('webglcontextrestored', onContextRestored, false);

    initWebGL(true);
    init();
    draw(performance.now());
    scheduleFrame();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(document.documentElement);

    window.addEventListener('resize', onResize, { passive: true });
    window.addEventListener('orientationchange', onResize, { passive: true });
    window.addEventListener('scroll', updateScroll, { passive: true });
    document.addEventListener('visibilitychange', onVis);
    motionQuery.addEventListener('change', onMotion);

    return () => {
      applyPresetRef.current = null;
      if (resizeRaf) cancelAnimationFrame(resizeRaf);
      cancelAnimationFrame(raf);
      resizeObserver?.disconnect();
      glCanvas?.removeEventListener('webglcontextlost', onContextLost, false);
      glCanvas?.removeEventListener('webglcontextrestored', onContextRestored, false);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
      window.removeEventListener('scroll', updateScroll);
      document.removeEventListener('visibilitychange', onVis);
      motionQuery.removeEventListener('change', onMotion);
      disposeGlResources();
    };
  }, []);

  const showWebgl = snapshot ? snapshot.preset.backgroundWebGL.enabled && !snapshot.webglContextLost : true;
  const showGrid = snapshot ? snapshot.preset.nonEssential.gridBgEnabled : true;
  const showGlowBlobs = snapshot ? snapshot.preset.decorative.ambientGlowBlobs : true;
  const showLightRays = snapshot ? snapshot.preset.nonEssential.lightRayOverlays : true;

  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-0 z-[-10] overflow-hidden ${
        showWebgl
          ? 'bg-[#04111D]'
          : 'bg-gradient-to-b from-[#051828] via-[#04111D] to-[#030B16]'
      }`}
    >
      <canvas
        ref={glCanvasRef}
        className={`absolute inset-0 h-full w-full ${showWebgl ? 'opacity-95' : 'opacity-0'}`}
      />
      <div className="underwater-caustics absolute inset-0 opacity-60" />
      {showGrid && <div className="grid-bg absolute inset-0 opacity-45" />}
      {showGlowBlobs && (
        <>
          <div className="absolute -left-48 top-[8%] h-[34rem] w-[34rem] rounded-full bg-cyan/[0.07] blur-[150px]" />
          <div className="absolute -right-52 bottom-[4%] h-[38rem] w-[38rem] rounded-full bg-aqua/[0.06] blur-[160px]" />
        </>
      )}
      {showLightRays && (
        <>
          <div className="absolute left-[18%] top-[-20%] h-[55%] w-[18%] origin-top rotate-[18deg] bg-gradient-to-b from-ice/[0.06] to-transparent blur-3xl" />
          <div className="absolute right-[22%] top-[-20%] h-[48%] w-[12%] origin-top -rotate-[12deg] bg-gradient-to-b from-cyan/[0.05] to-transparent blur-3xl" />
        </>
      )}
      <canvas ref={particleCanvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
