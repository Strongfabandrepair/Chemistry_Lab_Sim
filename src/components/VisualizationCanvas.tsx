import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Flame,
  Volume2,
  VolumeX,
  Wind,
  Sparkles,
  Activity,
  Gauge,
  Thermometer,
} from 'lucide-react';
import { VisualizationEngine } from '../lib/visualizationEngine';

export interface VisualizationCanvasProps {
  engine: VisualizationEngine;
  temperature: number;
  pressure: number;
  volume: number;
  atmosphere: string;
  phase: 'solid' | 'liquid' | 'gas' | 'mixed';
  particleCount: number;
  soundEnabled?: boolean;
  onToggleSound?: () => void;
  width?: number;
  height?: number;
}

const PHASE_STYLES: Record<
  'solid' | 'liquid' | 'gas' | 'mixed',
  { bg: string; text: string; dot: string }
> = {
  solid: {
    bg: 'bg-violet-500/20 border-violet-400/40',
    text: 'text-violet-200',
    dot: 'bg-violet-400',
  },
  liquid: {
    bg: 'bg-cyan-500/20 border-cyan-400/40',
    text: 'text-cyan-200',
    dot: 'bg-cyan-400',
  },
  gas: {
    bg: 'bg-amber-500/20 border-amber-400/40',
    text: 'text-amber-200',
    dot: 'bg-amber-400',
  },
  mixed: {
    bg: 'bg-emerald-500/20 border-emerald-400/40',
    text: 'text-emerald-200',
    dot: 'bg-emerald-400',
  },
};

export function VisualizationCanvas({
  engine,
  temperature,
  pressure,
  volume,
  atmosphere,
  phase,
  particleCount,
  soundEnabled,
  onToggleSound,
  width,
  height = 480,
}: VisualizationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isPointerDownRef = useRef(false);
  const lastStirPosRef = useRef<{ x: number; y: number } | null>(null);

  const [isPaused, setIsPaused] = useState(false);
  const [localSound, setLocalSound] = useState(Boolean(soundEnabled));
  const [fps, setFps] = useState(60);
  const [reactionBadge, setReactionBadge] = useState<string | null>(null);
  const [isReacting, setIsReacting] = useState(false);

  const effectiveSound = soundEnabled !== undefined ? soundEnabled : localSound;

  // Keep engine synced with environmental parameters & audio preference
  useEffect(() => {
    engine.setEnvironmentalParams(temperature, pressure, volume, atmosphere);
  }, [engine, temperature, pressure, volume, atmosphere]);

  useEffect(() => {
    engine.setSoundEnabled(effectiveSound);
  }, [engine, effectiveSound]);

  // Subscribe to engine state transitions for reactive HUD badges
  useEffect(() => {
    const syncState = () => {
      const s = engine.getState();
      setReactionBadge(s.lastReactionLabel);
      setIsReacting(s.isReacting);
    };
    syncState();
    return engine.subscribe(syncState);
  }, [engine]);

  // Responsive HiDPI canvas sizing & 60fps animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    engine.initialize(canvas);

    let cssWidth = width ?? (container.clientWidth || 720);
    let cssHeight = height;
    let dpr = Math.min(window.devicePixelRatio || 1, 2.5);

    const resizeCanvas = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      cssWidth = Math.max(280, width ?? (container.clientWidth || 720));
      cssHeight = Math.max(260, height);
      canvas.width = Math.round(cssWidth * dpr);
      canvas.height = Math.round(cssHeight * dpr);
      canvas.style.width = `${cssWidth}px`;
      canvas.style.height = `${cssHeight}px`;
    };

    resizeCanvas();

    const resizeObserver = new ResizeObserver(() => {
      resizeCanvas();
    });
    resizeObserver.observe(container);

    let rafId = 0;
    let lastTime = performance.now();
    let frameCount = 0;
    let fpsWindowStart = lastTime;

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;

      if (!isPaused) {
        engine.update(Math.min(rawDt, 0.05));
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      engine.render(ctx, cssWidth, cssHeight);

      frameCount++;
      if (now - fpsWindowStart >= 500) {
        const measured = Math.round((frameCount * 1000) / (now - fpsWindowStart));
        setFps(measured);
        const s = engine.getState();
        setIsReacting(s.isReacting);
        setReactionBadge(s.lastReactionLabel);
        frameCount = 0;
        fpsWindowStart = now;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
    };
  }, [engine, isPaused, width, height]);

  const getRelativeCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      isPointerDownRef.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      const pos = getRelativeCoords(e);
      lastStirPosRef.current = pos;
      engine.stir(1.15, pos.x, pos.y);
    },
    [engine]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      if (!isPointerDownRef.current) return;
      const pos = getRelativeCoords(e);
      const prev = lastStirPosRef.current;
      const dist = prev ? Math.hypot(pos.x - prev.x, pos.y - prev.y) : 12;
      if (dist >= 4) {
        const speedIntensity = Math.min(2.0, 0.55 + dist * 0.035);
        engine.stir(speedIntensity, pos.x, pos.y);
        lastStirPosRef.current = pos;
      }
    },
    [engine]
  );

  const handlePointerUp = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
    isPointerDownRef.current = false;
    lastStirPosRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  }, []);

  const handleSoundToggle = () => {
    if (onToggleSound) {
      onToggleSound();
    } else {
      setLocalSound((prev) => !prev);
    }
  };

  const celsius = temperature - 273.15;
  const phaseStyle = PHASE_STYLES[phase] ?? PHASE_STYLES.mixed;
  const activeCount = particleCount || engine.getState().particles.length;

  return (
    <div
      ref={containerRef}
      className="relative w-full rounded-xl overflow-hidden border border-slate-700/70 bg-slate-950 shadow-2xl select-none"
      style={{ height: `${height}px` }}
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => {
          isPointerDownRef.current = false;
          lastStirPosRef.current = null;
        }}
        className="block w-full h-full cursor-grab active:cursor-grabbing touch-none"
        aria-label="Interactive 2D reaction vessel simulation canvas"
      />

      {/* Top-Left Real-Time Telemetry HUD */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1.5 max-w-[235px]">
        <div className="rounded-lg bg-slate-950/75 backdrop-blur-md border border-slate-700/60 px-3 py-2 shadow-lg">
          <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
            <span className="flex items-center gap-1">
              <Thermometer className="w-3 h-3 text-cyan-400" />
              Vessel Telemetry
            </span>
            <span className="font-mono text-emerald-400">{fps} FPS</span>
          </div>

          <div className="mt-1 flex items-baseline gap-2">
            <span className="text-lg font-bold font-mono text-white">
              {temperature.toFixed(1)} K
            </span>
            <span className="text-xs font-mono text-slate-400">
              ({celsius >= 0 ? '+' : ''}
              {celsius.toFixed(1)} °C)
            </span>
          </div>

          <div className="mt-1.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] font-mono text-slate-300">
            <div className="flex items-center gap-1">
              <Gauge className="w-3 h-3 text-sky-400 shrink-0" />
              <span>{pressure.toFixed(2)} atm</span>
            </div>
            <div className="flex items-center gap-1">
              <Activity className="w-3 h-3 text-indigo-400 shrink-0" />
              <span>{volume.toFixed(2)} L</span>
            </div>
            <div className="col-span-2 flex items-center justify-between pt-0.5 border-t border-slate-800/80">
              <span className="text-slate-400">Atm:</span>
              <span className="text-cyan-300 uppercase">{atmosphere}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium backdrop-blur-md ${phaseStyle.bg} ${phaseStyle.text}`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${phaseStyle.dot}`} />
            <span className="capitalize">{phase}</span>
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-slate-700/70 bg-slate-950/75 px-2.5 py-0.5 text-[11px] font-mono text-sky-300 backdrop-blur-md">
            {activeCount} particles
          </span>
        </div>
      </div>

      {/* Top-Right Status & Quick Action Controls */}
      <div className="absolute top-3 right-3 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1 rounded-lg bg-slate-950/80 backdrop-blur-md border border-slate-700/70 p-1 shadow-lg">
          <button
            type="button"
            onClick={() => setIsPaused((p) => !p)}
            className="p-1.5 rounded-md text-slate-200 hover:bg-slate-800 hover:text-cyan-300 transition-colors"
            title={isPaused ? 'Resume Simulation' : 'Pause Simulation'}
            aria-label={isPaused ? 'Resume Simulation' : 'Pause Simulation'}
          >
            {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => engine.stir(1.65)}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-cyan-200 hover:bg-cyan-500/20 transition-colors"
            title="Stir mixture (or drag directly inside the vessel)"
          >
            <Wind className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Stir</span>
          </button>

          <button
            type="button"
            onClick={() => engine.applyHeatPulse(75)}
            className="flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-amber-200 hover:bg-amber-500/20 transition-colors"
            title="Apply thermal energy pulse"
          >
            <Flame className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Heat Pulse</span>
          </button>

          <button
            type="button"
            onClick={() => engine.resetView()}
            className="p-1.5 rounded-md text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            title="Reset vessel visual effects"
            aria-label="Reset vessel visual effects"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleSoundToggle}
            className={`p-1.5 rounded-md transition-colors ${
              effectiveSound
                ? 'text-emerald-300 bg-emerald-500/15 hover:bg-emerald-500/25'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
            title={effectiveSound ? 'Mute lab sound effects' : 'Enable procedural lab sound effects'}
            aria-label={effectiveSound ? 'Mute sound' : 'Enable sound'}
          >
            {effectiveSound ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        </div>

        {(isReacting || reactionBadge) && (
          <div
            className={`pointer-events-none inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium backdrop-blur-md shadow-md max-w-[260px] truncate ${
              isReacting
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-100 animate-pulse'
                : 'bg-slate-950/75 border-cyan-500/35 text-cyan-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0 text-amber-300" />
            <span className="truncate">{reactionBadge ?? 'Reaction Active'}</span>
          </div>
        )}
      </div>

      {/* Empty Vessel Onboarding Hint */}
      {activeCount === 0 && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="rounded-xl bg-slate-950/70 backdrop-blur-sm border border-slate-700/60 px-5 py-3.5 text-center max-w-xs">
            <div className="text-sm font-medium text-slate-200">
              Reaction Vessel Ready
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Add elements or compounds to populate the borosilicate vessel, then stir or run a reaction.
            </div>
          </div>
        </div>
      )}

      {/* Subtle Bottom Interaction Hint */}
      {activeCount > 0 && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-slate-950/70 backdrop-blur-md border border-slate-700/50 px-3.5 py-1 text-[11px] text-slate-300">
          Click &amp; drag inside vessel to swirl •{' '}
          <span className="text-cyan-300">
            {temperature > 330 ? 'Induction Heating Active' : temperature < 250 ? 'Cryo Cooling Active' : 'Thermal Equilibrium'}
          </span>
        </div>
      )}
    </div>
  );
}
