import { useMemo, useState } from 'react';
import { Activity, Flame, Info, Sparkles } from 'lucide-react';
import type { Compound3D, Element, Spectrum, SpectrumPeak, SpectrumType } from '../types/chemistry';
import { spectroscopyEngine } from '../lib/spectroscopyEngine';
import { ELEMENTS_DATA } from '../data/elements';

interface SpectroscopyViewerProps {
  compounds: Compound3D[];
  selectedCompound: Compound3D | null;
  onSelectCompound: (compound: Compound3D) => void;
  selectedElements: Element[];
}

const SPECTRUM_TABS: Array<{ id: SpectrumType; label: string; short: string }> = [
  { id: 'ir', label: 'FT-IR (4000→400 cm⁻¹)', short: 'IR' },
  { id: 'uv_vis', label: 'UV-Vis Absorption', short: 'UV-Vis' },
  { id: 'nmr_1h', label: '¹H NMR', short: '¹H NMR' },
  { id: 'nmr_13c', label: '¹³C NMR', short: '¹³C NMR' },
  { id: 'mass_spec', label: 'Mass Spec (MS)', short: 'Mass Spec' },
  { id: 'emission', label: 'Atomic Emission / Flame', short: 'Emission' },
];

const FLAME_PRESETS = ['H', 'He', 'Li', 'Na', 'K', 'Ca', 'Sr', 'Ba', 'Cu', 'Ne'];

export function SpectroscopyViewer({
  compounds,
  selectedCompound,
  onSelectCompound,
  selectedElements,
}: SpectroscopyViewerProps) {
  const [spectrumType, setSpectrumType] = useState<SpectrumType>('ir');
  const [hoveredPeak, setHoveredPeak] = useState<SpectrumPeak | null>(null);
  const [selectedPeak, setSelectedPeak] = useState<SpectrumPeak | null>(null);
  const [emissionElementSymbols, setEmissionElementSymbols] = useState<string[]>(['Na', 'Cu']);

  const activeCompound = selectedCompound ?? compounds[0] ?? null;

  const activeEmissionElements = useMemo(() => {
    if (selectedElements.length > 0 && emissionElementSymbols.length === 0) {
      return selectedElements;
    }
    const presetEls = emissionElementSymbols
      .map((sym) => ELEMENTS_DATA.find((e) => e.symbol === sym))
      .filter((e): e is Element => Boolean(e));
    return presetEls.length > 0 ? presetEls : selectedElements;
  }, [emissionElementSymbols, selectedElements]);

  const spectrum: Spectrum = useMemo(() => {
    return spectroscopyEngine.predictSpectrum(
      spectrumType,
      activeCompound,
      activeEmissionElements
    );
  }, [spectrumType, activeCompound, activeEmissionElements]);

  const curve = useMemo(() => {
    return spectroscopyEngine.generateSpectrumCurve(spectrum, 500);
  }, [spectrum]);

  const inspectedPeak = hoveredPeak ?? selectedPeak ?? spectrum.peaks[0] ?? null;

  // SVG layout coordinates
  const W = 820;
  const H = 310;
  const PAD_L = 62;
  const PAD_R = 26;
  const PAD_T = 26;
  const PAD_B = 48;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const { min, max } = spectrum.range;
  const inverted = Boolean(spectrum.xAxis.inverted);

  const mapX = (val: number) => {
    const t = (val - min) / Math.max(1e-6, max - min);
    const clamped = Math.max(0, Math.min(1, t));
    return PAD_L + (inverted ? 1 - clamped : clamped) * plotW;
  };

  const yMax = spectrum.type === 'ir' || spectrum.type === 'mass_spec' ? 100 : 1.15;
  const mapY = (val: number) => {
    const t = Math.max(0, Math.min(1, val / yMax));
    return PAD_T + (1 - t) * plotH;
  };

  const pathD = useMemo(() => {
    if (curve.x.length === 0) return '';
    return curve.x
      .map((xv, i) => `${i === 0 ? 'M' : 'L'} ${mapX(xv).toFixed(1)} ${mapY(curve.y[i]).toFixed(1)}`)
      .join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curve, min, max, inverted, yMax]);

  const xTicks = useMemo(() => {
    const count = 8;
    const ticks: number[] = [];
    for (let i = 0; i <= count; i++) {
      const frac = i / count;
      const val = inverted ? max - frac * (max - min) : min + frac * (max - min);
      ticks.push(val);
    }
    return ticks;
  }, [min, max, inverted]);

  const yTicks = spectrum.type === 'ir' || spectrum.type === 'mass_spec'
    ? [0, 25, 50, 75, 100]
    : [0, 0.25, 0.5, 0.75, 1.0];

  const toggleEmissionElement = (sym: string) => {
    setEmissionElementSymbols((prev) =>
      prev.includes(sym) ? prev.filter((s) => s !== sym) : [...prev, sym]
    );
  };

  const peakYValue = (peak: SpectrumPeak): number => {
    if (spectrum.type === 'ir') {
      return Math.max(4, Math.min(100, 100 * Math.pow(10, -peak.intensity * 1.15)));
    }
    if (spectrum.type === 'mass_spec') {
      return Math.min(100, peak.intensity * 100);
    }
    return Math.min(1.1, peak.intensity);
  };

  const strokeColor =
    spectrum.type === 'ir'
      ? '#38BDF8'
      : spectrum.type === 'uv_vis'
      ? '#A78BFA'
      : spectrum.type === 'nmr_1h'
      ? '#34D399'
      : spectrum.type === 'nmr_13c'
      ? '#2DD4BF'
      : spectrum.type === 'mass_spec'
      ? '#F59E0B'
      : '#E2E8F0';

  return (
    <div className="space-y-5">
      {/* Top Controls Bar */}
      <div className="lab-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <Activity className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Analytical Spectroscopy Suite</h2>
              <p className="text-xs text-slate-400">
                IUPAC-calibrated FT-IR, UV-Vis, ¹H/¹³C NMR, Mass Spectrometry &amp; Atomic Emission
              </p>
            </div>
          </div>

          {spectrumType !== 'emission' && (
            <div className="flex items-center gap-2">
              <label htmlFor="spec-compound-select" className="text-xs text-slate-400">
                Analyte:
              </label>
              <select
                id="spec-compound-select"
                value={activeCompound?.id ?? ''}
                onChange={(e) => {
                  const found = compounds.find((c) => c.id === e.target.value);
                  if (found) {
                    onSelectCompound(found);
                    setSelectedPeak(null);
                  }
                }}
                className="lab-input py-1.5 text-xs min-w-[220px]"
              >
                {compounds.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.formula})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Modality Tabs */}
        <div className="flex flex-wrap gap-2">
          {SPECTRUM_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setSpectrumType(tab.id);
                setHoveredPeak(null);
                setSelectedPeak(null);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all ${
                spectrumType === tab.id
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200 shadow-sm shadow-cyan-950/60'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Atomic Emission Element Quick-Picker */}
        {spectrumType === 'emission' && (
          <div className="lab-card-inner p-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-amber-300 flex items-center gap-1.5 mr-1">
              <Flame className="w-4 h-4" />
              Flame / Discharge Elements:
            </span>
            {FLAME_PRESETS.map((sym) => {
              const el = ELEMENTS_DATA.find((e) => e.symbol === sym);
              const active = emissionElementSymbols.includes(sym);
              return (
                <button
                  key={sym}
                  type="button"
                  onClick={() => toggleEmissionElement(sym)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-all flex items-center gap-1.5 ${
                    active
                      ? 'bg-slate-800 border-cyan-400 text-white shadow-sm'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: el?.flame_color ?? '#38BDF8' }}
                  />
                  {sym}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setEmissionElementSymbols([])}
              className="ml-auto text-[11px] text-slate-400 hover:text-cyan-300 underline"
            >
              Use Vessel Elements ({selectedElements.length})
            </button>
          </div>
        )}
      </div>

      {/* Main Spectrum Plot + Peak Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 lab-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white">{spectrum.title}</h3>
              <p className="text-xs text-slate-400 mt-0.5">{spectrum.summary}</p>
            </div>
            {spectrum.perceivedColor && (
              <div className="flex items-center gap-2 bg-slate-950/80 border border-slate-800 rounded-xl px-3 py-1.5">
                <span
                  className="w-5 h-5 rounded-full border border-white/30 shadow-inner"
                  style={{ backgroundColor: spectrum.perceivedColor }}
                />
                <div className="text-[11px]">
                  <div className="text-slate-400 leading-none">Perceived Color</div>
                  <div className="font-mono text-slate-200 font-semibold">{spectrum.perceivedColor}</div>
                </div>
              </div>
            )}
          </div>

          {/* Atomic Emission Glowing Spectral Strip */}
          {spectrum.type === 'emission' && (
            <div className="rounded-xl bg-black border border-slate-800 p-2 relative overflow-hidden">
              <div className="text-[10px] font-mono text-slate-400 mb-1 flex justify-between px-1">
                <span>380 nm (Violet)</span>
                <span>Spectroscope Emission Lines</span>
                <span>780 nm (Deep Red)</span>
              </div>
              <div className="relative h-12 w-full rounded-lg bg-[#03050a] overflow-hidden border border-slate-900">
                {spectrum.peaks.map((pk, idx) => {
                  const pct = ((pk.position - 380) / 400) * 100;
                  if (pct < 0 || pct > 100) return null;
                  const col = pk.color ?? '#38BDF8';
                  return (
                    <button
                      key={idx}
                      type="button"
                      onMouseEnter={() => setHoveredPeak(pk)}
                      onClick={() => setSelectedPeak(pk)}
                      title={`${pk.position.toFixed(1)} nm — ${pk.assignment}`}
                      style={{
                        left: `${pct}%`,
                        backgroundColor: col,
                        boxShadow: `0 0 ${8 + pk.intensity * 10}px ${col}`,
                        opacity: 0.45 + pk.intensity * 0.55,
                      }}
                      className="absolute top-0 bottom-0 w-1 -translate-x-1/2 cursor-pointer hover:w-1.5 transition-all"
                    />
                  );
                })}
              </div>
            </div>
          )}

          {/* HiDPI Responsive Vector Spectrum Plot */}
          <div className="rounded-xl bg-[#040812] border border-slate-800/90 p-2">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="w-full h-auto block select-none"
              role="img"
              aria-label={spectrum.title}
            >
              <defs>
                <linearGradient id="visibleRainbow" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#6D28D9" />
                  <stop offset="18%" stopColor="#2563EB" />
                  <stop offset="35%" stopColor="#06B6D4" />
                  <stop offset="52%" stopColor="#22C55E" />
                  <stop offset="68%" stopColor="#EAB308" />
                  <stop offset="84%" stopColor="#F97316" />
                  <stop offset="100%" stopColor="#DC2626" />
                </linearGradient>
                <linearGradient id="specAreaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* UV-Vis visible spectrum band highlight */}
              {spectrum.type === 'uv_vis' && (
                <g opacity="0.22">
                  <rect
                    x={mapX(Math.max(min, 380))}
                    y={PAD_T}
                    width={Math.max(0, mapX(Math.min(max, 780)) - mapX(Math.max(min, 380)))}
                    height={plotH}
                    fill="url(#visibleRainbow)"
                  />
                  <rect
                    x={mapX(Math.max(min, 380))}
                    y={PAD_T + plotH - 6}
                    width={Math.max(0, mapX(Math.min(max, 780)) - mapX(Math.max(min, 380)))}
                    height={6}
                    fill="url(#visibleRainbow)"
                    opacity="3.5"
                  />
                </g>
              )}

              {/* Gridlines */}
              {yTicks.map((yt, idx) => {
                const y = mapY(yt);
                return (
                  <g key={`y-${idx}`}>
                    <line
                      x1={PAD_L}
                      y1={y}
                      x2={W - PAD_R}
                      y2={y}
                      stroke="#1E293B"
                      strokeWidth="1"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={PAD_L - 8}
                      y={y + 4}
                      textAnchor="end"
                      fill="#94A3B8"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {spectrum.type === 'ir' || spectrum.type === 'mass_spec'
                        ? yt.toFixed(0)
                        : yt.toFixed(2)}
                    </text>
                  </g>
                );
              })}

              {xTicks.map((xt, idx) => {
                const x = mapX(xt);
                return (
                  <g key={`x-${idx}`}>
                    <line
                      x1={x}
                      y1={PAD_T}
                      x2={x}
                      y2={PAD_T + plotH}
                      stroke="#1E293B"
                      strokeWidth="1"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={x}
                      y={PAD_T + plotH + 16}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      {max - min <= 20 ? xt.toFixed(1) : xt.toFixed(0)}
                    </text>
                  </g>
                );
              })}

              {/* Axes */}
              <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={PAD_T + plotH} stroke="#475569" strokeWidth="1.5" />
              <line
                x1={PAD_L}
                y1={PAD_T + plotH}
                x2={W - PAD_R}
                y2={PAD_T + plotH}
                stroke="#475569"
                strokeWidth="1.5"
              />

              {/* Axis Labels */}
              <text
                x={PAD_L + plotW / 2}
                y={H - 10}
                textAnchor="middle"
                fill="#CBD5E1"
                fontSize="11"
                fontWeight="600"
              >
                {spectrum.xAxis.label} ({spectrum.xAxis.unit})
                {inverted ? '  ← Higher Energy / Deshielded' : ''}
              </text>
              <text
                x={16}
                y={PAD_T + plotH / 2}
                textAnchor="middle"
                fill="#CBD5E1"
                fontSize="11"
                fontWeight="600"
                transform={`rotate(-90 16 ${PAD_T + plotH / 2})`}
              >
                {spectrum.yAxis.label} ({spectrum.yAxis.unit})
              </text>

              {/* Spectrum Trace */}
              {spectrum.type === 'mass_spec' ? (
                spectrum.peaks.map((pk, idx) => {
                  const x = mapX(pk.position);
                  const yTop = mapY(peakYValue(pk));
                  const isActive = inspectedPeak === pk;
                  return (
                    <g
                      key={idx}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredPeak(pk)}
                      onMouseLeave={() => setHoveredPeak(null)}
                      onClick={() => setSelectedPeak(pk)}
                    >
                      <line
                        x1={x}
                        y1={PAD_T + plotH}
                        x2={x}
                        y2={yTop}
                        stroke={isActive ? '#38BDF8' : '#F59E0B'}
                        strokeWidth={isActive ? 4 : 2.5}
                      />
                      <circle
                        cx={x}
                        cy={yTop}
                        r={isActive ? 5 : 3}
                        fill={isActive ? '#38BDF8' : '#FBBF24'}
                      />
                    </g>
                  );
                })
              ) : spectrum.type === 'emission' ? (
                spectrum.peaks.map((pk, idx) => {
                  const x = mapX(pk.position);
                  const yTop = mapY(peakYValue(pk));
                  const col = pk.color ?? '#38BDF8';
                  const isActive = inspectedPeak === pk;
                  return (
                    <g
                      key={idx}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredPeak(pk)}
                      onMouseLeave={() => setHoveredPeak(null)}
                      onClick={() => setSelectedPeak(pk)}
                    >
                      <line
                        x1={x}
                        y1={PAD_T + plotH}
                        x2={x}
                        y2={yTop}
                        stroke={col}
                        strokeWidth={isActive ? 4 : 2.5}
                      />
                      <circle cx={x} cy={yTop} r={isActive ? 5.5 : 3.5} fill={col} />
                    </g>
                  );
                })
              ) : (
                <>
                  {pathD && (
                    <path
                      d={pathD}
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth="2.2"
                      strokeLinejoin="round"
                    />
                  )}
                  {/* Interactive Peak Markers */}
                  {spectrum.peaks.map((pk, idx) => {
                    const x = mapX(pk.position);
                    const y = mapY(peakYValue(pk));
                    const isActive = inspectedPeak === pk;
                    return (
                      <g
                        key={idx}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredPeak(pk)}
                        onMouseLeave={() => setHoveredPeak(null)}
                        onClick={() => setSelectedPeak(pk)}
                      >
                        <circle
                          cx={x}
                          cy={y}
                          r={isActive ? 6 : 4}
                          fill={isActive ? '#F43F5E' : '#38BDF8'}
                          stroke="#050914"
                          strokeWidth="1.5"
                        />
                        {isActive && (
                          <line
                            x1={x}
                            y1={PAD_T}
                            x2={x}
                            y2={PAD_T + plotH}
                            stroke="#F43F5E"
                            strokeWidth="1"
                            strokeDasharray="3 3"
                            opacity="0.7"
                          />
                        )}
                      </g>
                    );
                  })}
                </>
              )}
            </svg>
          </div>
        </div>

        {/* Right Column: Active Peak Tooltip & Peak Assignment Table */}
        <div className="xl:col-span-4 space-y-4">
          {/* Active Peak Card */}
          <div className="lab-card p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
              <Sparkles className="w-4 h-4" />
              Selected Peak Inspector
            </div>
            {inspectedPeak ? (
              <div className="lab-card-inner p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-lg font-mono font-bold text-white">
                    {inspectedPeak.position.toFixed(spectrum.type === 'nmr_1h' ? 2 : 1)}{' '}
                    <span className="text-xs font-normal text-cyan-300">{spectrum.xAxis.unit}</span>
                  </span>
                  <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                    Rel. {(inspectedPeak.intensity * 100).toFixed(0)}%
                  </span>
                </div>
                <p className="text-sm text-slate-200 font-medium">{inspectedPeak.assignment}</p>
                <div className="flex flex-wrap gap-2 text-[11px] font-mono text-slate-400">
                  {inspectedPeak.multiplicity && (
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-emerald-300">
                      Multiplicity: {inspectedPeak.multiplicity}
                    </span>
                  )}
                  {inspectedPeak.integration !== undefined && (
                    <span className="px-2 py-0.5 rounded bg-slate-800 text-violet-300">
                      Integration: {inspectedPeak.integration}H
                    </span>
                  )}
                  <span className="px-2 py-0.5 rounded bg-slate-800">
                    FWHM ~{inspectedPeak.width} {spectrum.xAxis.unit}
                  </span>
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-400 py-4 text-center">
                Hover or click any spectral peak to inspect its assignment.
              </div>
            )}
          </div>

          {/* All Peak Assignments List */}
          <div className="lab-card p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-cyan-400" />
                Peak Assignments ({spectrum.peaks.length})
              </span>
            </div>
            <div className="max-h-[260px] overflow-y-auto space-y-1.5 pr-1">
              {spectrum.peaks.map((pk, idx) => {
                const isSelected = inspectedPeak === pk;
                return (
                  <button
                    key={idx}
                    type="button"
                    onMouseEnter={() => setHoveredPeak(pk)}
                    onMouseLeave={() => setHoveredPeak(null)}
                    onClick={() => setSelectedPeak(pk)}
                    className={`w-full text-left px-3 py-2 rounded-lg border transition-colors flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-cyan-950/50 border-cyan-400/60 text-white'
                        : 'bg-slate-950/60 border-slate-800/80 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{pk.assignment}</div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {pk.position.toFixed(spectrum.type === 'nmr_1h' ? 2 : 1)} {spectrum.xAxis.unit}
                        {pk.multiplicity ? ` (${pk.multiplicity})` : ''}
                        {pk.integration ? ` · ${pk.integration}H` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      {pk.color && (
                        <span
                          className="w-3 h-3 rounded-full border border-white/25"
                          style={{ backgroundColor: pk.color }}
                        />
                      )}
                      <span className="text-xs font-mono text-cyan-300">
                        {(pk.intensity * 100).toFixed(0)}%
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
