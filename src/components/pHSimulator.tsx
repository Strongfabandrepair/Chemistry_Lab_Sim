import { useMemo, useState } from 'react';
import { Beaker, Zap, Droplets, BatteryCharging, Flame, ArrowRight } from 'lucide-react';
import type { Compound3D, IndicatorName } from '../types/chemistry';
import { phEngine, STANDARD_HALF_CELLS } from '../lib/pHEngine';

interface PHSimulatorProps {
  compounds: Compound3D[];
}

const ACID_PRESETS = [
  { id: 'hcl', name: 'Hydrochloric Acid (Strong)', formula: 'HCl', pKa: -6.3 },
  { id: 'acetic', name: 'Acetic Acid (Weak)', formula: 'CH₃COOH', pKa: 4.76 },
  { id: 'formic', name: 'Formic Acid (Weak)', formula: 'HCOOH', pKa: 3.75 },
  { id: 'hf', name: 'Hydrofluoric Acid', formula: 'HF', pKa: 3.17 },
  { id: 'benzoic', name: 'Benzoic Acid', formula: 'C₆H₅COOH', pKa: 4.2 },
  { id: 'ammonium', name: 'Ammonium Ion (NH₄⁺)', formula: 'NH₄⁺', pKa: 9.25 },
];

const INDICATORS: Array<{ id: IndicatorName; label: string; range: string }> = [
  { id: 'universal', label: 'Universal Indicator', range: 'pH 0–14' },
  { id: 'phenolphthalein', label: 'Phenolphthalein', range: 'pH 8.2–10.0' },
  { id: 'bromothymol_blue', label: 'Bromothymol Blue', range: 'pH 6.0–7.6' },
  { id: 'methyl_orange', label: 'Methyl Orange', range: 'pH 3.1–4.4' },
  { id: 'litmus', label: 'Litmus', range: 'pH 5.5–8.0' },
];

const CELL_PRESETS = [
  { label: 'Daniell Cell (Zn | Cu)', anode: 'zn', cathode: 'cu' },
  { label: 'Silver–Zinc (Zn | Ag)', anode: 'zn', cathode: 'ag' },
  { label: 'Iron–Copper (Fe | Cu)', anode: 'fe', cathode: 'cu' },
  { label: 'Aluminum–Gold (Al | Au)', anode: 'al', cathode: 'au' },
  { label: 'Standard Hydrogen (Zn | SHE)', anode: 'zn', cathode: 'she' },
];

export function PHSimulator({ compounds }: PHSimulatorProps) {
  const [subMode, setSubMode] = useState<'titration' | 'electrochem'>('titration');

  // --- Titration State ---
  const [selectedPresetId, setSelectedPresetId] = useState('acetic');
  const [pKa, setPKa] = useState(4.76);
  const [acidConc, setAcidConc] = useState(0.1);
  const [acidVol, setAcidVol] = useState(25);
  const [baseConc, setBaseConc] = useState(0.1);
  const [maxBaseVol, setMaxBaseVol] = useState(50);
  const [currentAddedVol, setCurrentAddedVol] = useState(12.5);
  const [indicator, setIndicator] = useState<IndicatorName>('universal');

  // --- Buffer State ---
  const [bufAcidConc, setBufAcidConc] = useState(0.15);
  const [bufBaseConc, setBufBaseConc] = useState(0.15);
  const [bufPKa, setBufPKa] = useState(4.76);

  // --- Electrochemistry State ---
  const [anodeId, setAnodeId] = useState('zn');
  const [cathodeId, setCathodeId] = useState('cu');
  const [anodeConc, setAnodeConc] = useState(1.0);
  const [cathodeConc, setCathodeConc] = useState(1.0);
  const [cellTempK, setCellTempK] = useState(298.15);
  const [appliedVoltageV, setAppliedVoltageV] = useState(0);
  const [faradayCurrentA, setFaradayCurrentA] = useState(2.0);
  const [faradayDurationS, setFaradayDurationS] = useState(600);

  const acidCompounds = useMemo(
    () => compounds.filter((c) => c.pka !== undefined || c.functional_groups.includes('acid') || c.functional_groups.includes('carboxylic_acid')),
    [compounds]
  );

  const titration = useMemo(
    () => phEngine.simulateTitration(acidConc, acidVol, baseConc, maxBaseVol, pKa, 120, indicator),
    [acidConc, acidVol, baseConc, maxBaseVol, pKa, indicator]
  );

  const livePH = useMemo(
    () => phEngine.solveMonoproticTitrationPH(acidConc, acidVol, baseConc, currentAddedVol, pKa),
    [acidConc, acidVol, baseConc, currentAddedVol, pKa]
  );

  const liveAcidBase = useMemo(() => phEngine.analyzeAcidBase(livePH, indicator), [livePH, indicator]);

  const bufferResult = useMemo(
    () => phEngine.designBuffer(bufAcidConc, bufBaseConc, bufPKa, indicator),
    [bufAcidConc, bufBaseConc, bufPKa, indicator]
  );

  const cellResult = useMemo(
    () =>
      phEngine.simulateElectrochemCell({
        anodeId,
        cathodeId,
        anodeIonConcM: anodeConc,
        cathodeIonConcM: cathodeConc,
        temperatureK: cellTempK,
        appliedVoltageV,
        currentAmps: faradayCurrentA,
        durationSeconds: faradayDurationS,
      }),
    [anodeId, cathodeId, anodeConc, cathodeConc, cellTempK, appliedVoltageV, faradayCurrentA, faradayDurationS]
  );

  // Titration SVG dimensions
  const W = 680;
  const H = 300;
  const PL = 52;
  const PR = 20;
  const PT = 22;
  const PB = 42;
  const pw = W - PL - PR;
  const ph = H - PT - PB;
  const mapTX = (v: number) => PL + (Math.min(maxBaseVol, Math.max(0, v)) / Math.max(1, maxBaseVol)) * pw;
  const mapTY = (val: number) => PT + (1 - Math.min(14, Math.max(0, val)) / 14) * ph;

  const titrationPath = useMemo(() => {
    return titration.points
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${mapTX(pt.volumeAdded).toFixed(1)} ${mapTY(pt.pH).toFixed(1)}`)
      .join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [titration, maxBaseVol]);

  return (
    <div className="space-y-5">
      {/* Header & Sub-mode Toggle */}
      <div className="lab-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/35 flex items-center justify-center">
            {subMode === 'titration' ? (
              <Droplets className="w-5 h-5 text-sky-300" />
            ) : (
              <Zap className="w-5 h-5 text-amber-300" />
            )}
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">pH Titration &amp; Electrochemistry Lab</h2>
            <p className="text-xs text-slate-400">
              Exact charge-balance titration curves, Henderson-Hasselbalch buffers &amp; Nernst/Faraday cells
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => setSubMode('titration')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              subMode === 'titration'
                ? 'bg-cyan-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Beaker className="w-3.5 h-3.5" />
            Titration &amp; Buffers
          </button>
          <button
            type="button"
            onClick={() => setSubMode('electrochem')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              subMode === 'electrochem'
                ? 'bg-amber-600 text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <BatteryCharging className="w-3.5 h-3.5" />
            Electrochemistry Cell
          </button>
        </div>
      </div>

      {subMode === 'titration' ? (
        <div className="space-y-5">
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            {/* Left: Titration Controls + Live Beaker */}
            <div className="xl:col-span-4 lab-card p-5 space-y-4">
              <h3 className="text-sm font-bold text-white">Titration Setup</h3>

              <div className="space-y-2">
                <label className="text-xs text-slate-400 block">Analyte Acid Preset</label>
                <select
                  value={selectedPresetId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setSelectedPresetId(id);
                    const preset = ACID_PRESETS.find((p) => p.id === id);
                    if (preset) {
                      setPKa(preset.pKa);
                      setBufPKa(Math.max(1, preset.pKa));
                    } else {
                      const cmp = acidCompounds.find((c) => c.id === id);
                      if (cmp) {
                        const predicted = phEngine.predictpKa(cmp);
                        setPKa(predicted);
                        setBufPKa(Math.max(1, predicted));
                      }
                    }
                  }}
                  className="w-full lab-input py-2 text-xs"
                >
                  <optgroup label="Standard Reference Acids">
                    {ACID_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} (pKa {p.pKa})
                      </option>
                    ))}
                  </optgroup>
                  {acidCompounds.length > 0 && (
                    <optgroup label="Compound Library Acids">
                      {acidCompounds.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} ({c.formula})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-slate-400 block mb-1">pKa ({pKa <= 0 ? 'Strong' : pKa.toFixed(2)})</label>
                  <input
                    type="range"
                    min={-2}
                    max={11}
                    step={0.1}
                    value={pKa}
                    onChange={(e) => setPKa(parseFloat(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Acid [HA]: {acidConc.toFixed(2)} M</label>
                  <input
                    type="range"
                    min={0.02}
                    max={0.5}
                    step={0.01}
                    value={acidConc}
                    onChange={(e) => setAcidConc(parseFloat(e.target.value))}
                    className="w-full accent-cyan-400"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Acid Vol: {acidVol} mL</label>
                  <input
                    type="range"
                    min={10}
                    max={50}
                    step={5}
                    value={acidVol}
                    onChange={(e) => setAcidVol(parseFloat(e.target.value))}
                    className="w-full accent-emerald-400"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">NaOH [OH⁻]: {baseConc.toFixed(2)} M</label>
                  <input
                    type="range"
                    min={0.02}
                    max={0.5}
                    step={0.01}
                    value={baseConc}
                    onChange={(e) => setBaseConc(parseFloat(e.target.value))}
                    className="w-full accent-violet-400"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400 block mb-1">Colorimetric Indicator</label>
                <select
                  value={indicator}
                  onChange={(e) => setIndicator(e.target.value as IndicatorName)}
                  className="w-full lab-input py-1.5 text-xs"
                >
                  {INDICATORS.map((ind) => (
                    <option key={ind.id} value={ind.id}>
                      {ind.label} ({ind.range})
                    </option>
                  ))}
                </select>
              </div>

              {/* Animated Indicator Beaker */}
              <div className="lab-card-inner p-4 flex items-center gap-4">
                <svg viewBox="0 0 90 100" className="w-20 h-22 flex-shrink-0">
                  <defs>
                    <clipPath id="titrationBeaker">
                      <rect x="16" y="16" width="58" height="74" rx="6" />
                    </clipPath>
                  </defs>
                  <g clipPath="url(#titrationBeaker)">
                    <rect
                      x="16"
                      y={86 - Math.min(62, 22 + (currentAddedVol / Math.max(1, maxBaseVol)) * 40)}
                      width="58"
                      height="70"
                      fill={liveAcidBase.indicatorColor}
                      opacity="0.85"
                    />
                  </g>
                  <path
                    d="M12 14 L16 14 L16 86 Q16 92 22 92 L68 92 Q74 92 74 86 L74 14 L78 14"
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  <line x1="22" y1="36" x2="32" y2="36" stroke="#CBD5E1" strokeWidth="1" opacity="0.5" />
                  <line x1="22" y1="54" x2="32" y2="54" stroke="#CBD5E1" strokeWidth="1" opacity="0.5" />
                  <line x1="22" y1="72" x2="32" y2="72" stroke="#CBD5E1" strokeWidth="1" opacity="0.5" />
                </svg>

                <div className="space-y-1 text-xs flex-1">
                  <div className="text-[11px] uppercase tracking-wider text-slate-400">Live Vessel pH</div>
                  <div className="text-3xl font-mono font-extrabold text-white">
                    {liveAcidBase.pH.toFixed(2)}
                  </div>
                  <div className="font-mono text-[11px] text-slate-400">
                    pOH {liveAcidBase.pOH.toFixed(2)} · [H₃O⁺] {liveAcidBase.hydroniumConcentration.toExponential(1)} M
                  </div>
                  <span
                    className="inline-block text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border"
                    style={{
                      backgroundColor: `${liveAcidBase.indicatorColor}25`,
                      borderColor: liveAcidBase.indicatorColor,
                      color: '#F8FAFC',
                    }}
                  >
                    {liveAcidBase.isNeutral ? 'Neutral' : liveAcidBase.isAcidic ? 'Acidic' : 'Basic'}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Live HiDPI Titration Curve */}
            <div className="xl:col-span-8 lab-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-white">Acid–Base Titration Curve</h3>
                  <p className="text-xs text-slate-400">
                    Drag the burette volume slider to observe pH inflection &amp; indicator transition
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 text-xs font-mono">
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300">
                    Eq: {titration.equivalenceVolumeML} mL (pH {titration.equivalencePH})
                  </span>
                  {titration.halfEquivalencePH !== null && (
                    <span className="px-2.5 py-1 rounded-lg bg-violet-500/15 border border-violet-500/35 text-violet-300">
                      ½-Eq: pH {titration.halfEquivalencePH}
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-xl bg-[#040812] border border-slate-800 p-2">
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
                  {/* Buffer Region Band */}
                  {titration.bufferRegion && (
                    <rect
                      x={PL}
                      y={mapTY(titration.bufferRegion[1])}
                      width={pw}
                      height={Math.max(0, mapTY(titration.bufferRegion[0]) - mapTY(titration.bufferRegion[1]))}
                      fill="#8B5CF6"
                      opacity="0.12"
                    />
                  )}

                  {/* Grid */}
                  {[0, 2, 4, 6, 7, 8, 10, 12, 14].map((p) => (
                    <g key={p}>
                      <line
                        x1={PL}
                        y1={mapTY(p)}
                        x2={W - PR}
                        y2={mapTY(p)}
                        stroke={p === 7 ? '#475569' : '#1E293B'}
                        strokeDasharray={p === 7 ? '5 4' : '2 4'}
                      />
                      <text x={PL - 8} y={mapTY(p) + 4} textAnchor="end" fill="#94A3B8" fontSize="10" fontFamily="monospace">
                        {p}
                      </text>
                    </g>
                  ))}

                  {[0, 0.25, 0.5, 0.75, 1].map((frac, idx) => {
                    const vol = maxBaseVol * frac;
                    const x = mapTX(vol);
                    return (
                      <g key={idx}>
                        <line x1={x} y1={PT} x2={x} y2={PT + ph} stroke="#1E293B" strokeDasharray="2 4" />
                        <text x={x} y={PT + ph + 16} textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace">
                          {vol.toFixed(0)} mL
                        </text>
                      </g>
                    );
                  })}

                  {/* Equivalence Marker */}
                  {titration.equivalenceVolumeML <= maxBaseVol && (
                    <g>
                      <line
                        x1={mapTX(titration.equivalenceVolumeML)}
                        y1={PT}
                        x2={mapTX(titration.equivalenceVolumeML)}
                        y2={PT + ph}
                        stroke="#10B981"
                        strokeDasharray="4 4"
                      />
                      <circle
                        cx={mapTX(titration.equivalenceVolumeML)}
                        cy={mapTY(titration.equivalencePH)}
                        r="5.5"
                        fill="#10B981"
                        stroke="#050914"
                        strokeWidth="1.5"
                      />
                    </g>
                  )}

                  {/* Curve */}
                  <path d={titrationPath} fill="none" stroke="#38BDF8" strokeWidth="2.8" />

                  {/* Current Cursor Point */}
                  <line
                    x1={mapTX(currentAddedVol)}
                    y1={PT}
                    x2={mapTX(currentAddedVol)}
                    y2={PT + ph}
                    stroke={liveAcidBase.indicatorColor}
                    strokeWidth="1.5"
                    opacity="0.7"
                  />
                  <circle
                    cx={mapTX(currentAddedVol)}
                    cy={mapTY(livePH)}
                    r="7"
                    fill={liveAcidBase.indicatorColor}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                  />

                  <text x={PL + pw / 2} y={H - 8} textAnchor="middle" fill="#CBD5E1" fontSize="11" fontWeight="600">
                    Volume of Strong Base (NaOH) Added (mL)
                  </text>
                  <text
                    x={16}
                    y={PT + ph / 2}
                    textAnchor="middle"
                    fill="#CBD5E1"
                    fontSize="11"
                    fontWeight="600"
                    transform={`rotate(-90 16 ${PT + ph / 2})`}
                  >
                    Solution pH
                  </text>
                </svg>
              </div>

              {/* Burette Addition Slider */}
              <div className="lab-card-inner p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-200">Burette Titrant Added</span>
                  <span className="font-mono font-bold text-cyan-300">
                    {currentAddedVol.toFixed(1)} mL / {maxBaseVol} mL
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={maxBaseVol}
                  step={0.5}
                  value={currentAddedVol}
                  onChange={(e) => setCurrentAddedVol(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400"
                />
                <div className="flex justify-between text-[11px] text-slate-400">
                  <button
                    type="button"
                    onClick={() => setCurrentAddedVol(0)}
                    className="hover:text-cyan-300"
                  >
                    Initial (0 mL)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentAddedVol(Math.min(maxBaseVol, titration.equivalenceVolumeML / 2))}
                    className="hover:text-violet-300"
                  >
                    Half-Equivalence ({(titration.equivalenceVolumeML / 2).toFixed(1)} mL)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentAddedVol(Math.min(maxBaseVol, titration.equivalenceVolumeML))}
                    className="hover:text-emerald-300"
                  >
                    Equivalence ({titration.equivalenceVolumeML} mL)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextMax = maxBaseVol === 50 ? 100 : 50;
                      setMaxBaseVol(nextMax);
                      setCurrentAddedVol((v) => Math.min(nextMax, v));
                    }}
                    className="hover:text-white"
                  >
                    Scale: {maxBaseVol} mL
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Henderson-Hasselbalch Buffer Designer */}
          <div className="lab-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-white">Henderson–Hasselbalch Buffer Designer</h3>
                <p className="text-xs text-slate-400 font-mono">
                  pH = pKa + log₁₀([A⁻] / [HA]) · Van Slyke Buffer Capacity β
                </p>
              </div>
              <span className="text-xs font-mono px-3 py-1 rounded-lg bg-slate-950 border border-slate-800 text-cyan-300">
                Effective Window: pH {bufferResult.effectiveRange[0]} – {bufferResult.effectiveRange[1]}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
              <div className="lab-card-inner p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Weak Acid [HA]</span>
                  <span className="font-mono text-white">{bufAcidConc.toFixed(2)} M</span>
                </div>
                <input
                  type="range"
                  min={0.01}
                  max={1.0}
                  step={0.01}
                  value={bufAcidConc}
                  onChange={(e) => setBufAcidConc(parseFloat(e.target.value))}
                  className="w-full accent-cyan-400"
                />
              </div>

              <div className="lab-card-inner p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Conjugate Base [A⁻]</span>
                  <span className="font-mono text-white">{bufBaseConc.toFixed(2)} M</span>
                </div>
                <input
                  type="range"
                  min={0.01}
                  max={1.0}
                  step={0.01}
                  value={bufBaseConc}
                  onChange={(e) => setBufBaseConc(parseFloat(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </div>

              <div className="lab-card-inner p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Buffer pKa</span>
                  <span className="font-mono text-white">{bufPKa.toFixed(2)}</span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={12.0}
                  step={0.05}
                  value={bufPKa}
                  onChange={(e) => setBufPKa(parseFloat(e.target.value))}
                  className="w-full accent-violet-400"
                />
              </div>

              <div className="lab-card-inner p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] text-slate-400">Buffer pH</div>
                  <div className="text-2xl font-mono font-extrabold text-white">{bufferResult.pH.toFixed(2)}</div>
                  <div className="text-[10px] font-mono text-emerald-300">
                    β = {bufferResult.bufferCapacity.toFixed(3)} · ratio {bufferResult.ratioBaseToAcid.toFixed(2)}
                  </div>
                </div>
                <div
                  className="w-10 h-10 rounded-xl border border-white/25 flex-shrink-0"
                  style={{ backgroundColor: bufferResult.indicatorColor }}
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Electrochemistry Cell Builder */
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Left: Half-Cell Selectors & Nernst / Faraday Controls */}
          <div className="xl:col-span-5 lab-card p-5 space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {CELL_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setAnodeId(p.anode);
                    setCathodeId(p.cathode);
                    setAppliedVoltageV(0);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-950/80 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300 transition-colors"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-rose-300 block mb-1">
                  Anode (Oxidation −)
                </label>
                <select
                  value={anodeId}
                  onChange={(e) => setAnodeId(e.target.value)}
                  className="w-full lab-input py-2 text-xs"
                >
                  {STANDARD_HALF_CELLS.map((hc) => (
                    <option key={hc.id} value={hc.id}>
                      {hc.label} ({hc.standardPotentialV >= 0 ? '+' : ''}
                      {hc.standardPotentialV.toFixed(2)} V)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-emerald-300 block mb-1">
                  Cathode (Reduction +)
                </label>
                <select
                  value={cathodeId}
                  onChange={(e) => setCathodeId(e.target.value)}
                  className="w-full lab-input py-2 text-xs"
                >
                  {STANDARD_HALF_CELLS.map((hc) => (
                    <option key={hc.id} value={hc.id}>
                      {hc.label} ({hc.standardPotentialV >= 0 ? '+' : ''}
                      {hc.standardPotentialV.toFixed(2)} V)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Nernst Parameters */}
            <div className="lab-card-inner p-3.5 space-y-3 text-xs">
              <div className="font-semibold text-cyan-300">Nernst Equation Conditions</div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">[{cellResult.anode.oxidizedSpecies}]</span>
                  <span className="font-mono text-white">{anodeConc.toFixed(2)} M</span>
                </div>
                <input
                  type="range"
                  min={0.01}
                  max={2.0}
                  step={0.01}
                  value={anodeConc}
                  onChange={(e) => setAnodeConc(parseFloat(e.target.value))}
                  className="w-full accent-rose-400"
                />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-400">[{cellResult.cathode.oxidizedSpecies}]</span>
                  <span className="font-mono text-white">{cathodeConc.toFixed(2)} M</span>
                </div>
                <input
                  type="range"
                  min={0.01}
                  max={2.0}
                  step={0.01}
                  value={cathodeConc}
                  onChange={(e) => setCathodeConc(parseFloat(e.target.value))}
                  className="w-full accent-emerald-400"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-400">Temp</span>
                    <span className="font-mono text-white">{cellTempK.toFixed(0)} K</span>
                  </div>
                  <input
                    type="range"
                    min={273}
                    max={373}
                    step={1}
                    value={cellTempK}
                    onChange={(e) => setCellTempK(parseFloat(e.target.value))}
                    className="w-full accent-orange-400"
                  />
                </div>
                <div>
                  <div className="flex justify-between mb-1">
                    <span className="text-slate-400">External PSU</span>
                    <span className="font-mono text-amber-300">+{appliedVoltageV.toFixed(1)} V</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={5}
                    step={0.1}
                    value={appliedVoltageV}
                    onChange={(e) => setAppliedVoltageV(parseFloat(e.target.value))}
                    className="w-full accent-amber-400"
                  />
                </div>
              </div>
            </div>

            {/* Faraday Electrolysis Calculator */}
            <div className="lab-card-inner p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-violet-300 flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5" />
                  Faraday&apos;s Law Electroplating
                </span>
                <span className="font-mono font-bold text-emerald-300">
                  {cellResult.faradayMassGrams?.toFixed(3) ?? '0.000'} g {cellResult.cathode.elementSymbol}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Current: {faradayCurrentA.toFixed(1)} A</label>
                  <input
                    type="range"
                    min={0.1}
                    max={10}
                    step={0.1}
                    value={faradayCurrentA}
                    onChange={(e) => setFaradayCurrentA(parseFloat(e.target.value))}
                    className="w-full accent-violet-400"
                  />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Time: {faradayDurationS} s</label>
                  <input
                    type="range"
                    min={60}
                    max={3600}
                    step={60}
                    value={faradayDurationS}
                    onChange={(e) => setFaradayDurationS(parseFloat(e.target.value))}
                    className="w-full accent-violet-400"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right: Live Animated Electrochemistry Cell SVG + Thermodynamic Readouts */}
          <div className="xl:col-span-7 space-y-4">
            <div className="lab-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-white">
                    {cellResult.mode === 'galvanic' ? 'Galvanic (Voltaic) Cell' : 'Electrolytic Cell'}
                  </h3>
                  <p className="text-xs font-mono text-cyan-300 mt-0.5">{cellResult.overallEquation}</p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold border ${
                    cellResult.spontaneous
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                  }`}
                >
                  {cellResult.spontaneous ? 'Spontaneous (ΔG < 0)' : 'Non-Spontaneous (Needs Voltage)'}
                </span>
              </div>

              {/* Animated SVG Cell Diagram */}
              <div className="rounded-xl bg-[#040812] border border-slate-800 p-3">
                <svg viewBox="0 0 640 280" className="w-full h-auto block">
                  {/* External Circuit Wire */}
                  <path
                    d="M 145 110 L 145 40 L 495 40 L 495 110"
                    fill="none"
                    stroke="#64748B"
                    strokeWidth="4"
                  />
                  {/* Animated Electron Flow Dots */}
                  <path
                    d="M 145 110 L 145 40 L 495 40 L 495 110"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="3"
                    strokeDasharray="8 14"
                  >
                    <animate
                      attributeName="stroke-dashoffset"
                      from={cellResult.nernstPotentialV >= 0 ? '44' : '0'}
                      to={cellResult.nernstPotentialV >= 0 ? '0' : '44'}
                      dur="1.4s"
                      repeatCount="indefinite"
                    />
                  </path>

                  {/* Digital Voltmeter */}
                  <rect x="260" y="16" width="120" height="48" rx="10" fill="#0F172A" stroke="#38BDF8" strokeWidth="2" />
                  <text x="320" y="34" textAnchor="middle" fill="#94A3B8" fontSize="10" fontFamily="monospace">
                    E_cell (NERNST)
                  </text>
                  <text x="320" y="54" textAnchor="middle" fill="#38BDF8" fontSize="17" fontWeight="700" fontFamily="monospace">
                    {cellResult.nernstPotentialV >= 0 ? '+' : ''}
                    {cellResult.nernstPotentialV.toFixed(2)} V
                  </text>

                  {/* Salt Bridge */}
                  <path
                    d="M 225 185 L 225 112 Q 225 96 242 96 L 398 96 Q 415 96 415 112 L 415 185"
                    fill="none"
                    stroke="#CBD5E1"
                    strokeWidth="16"
                    strokeLinecap="round"
                    opacity="0.22"
                  />
                  <path
                    d="M 225 185 L 225 112 Q 225 96 242 96 L 398 96 Q 415 96 415 112 L 415 185"
                    fill="none"
                    stroke="#94A3B8"
                    strokeWidth="2"
                  />
                  <text x="320" y="100" textAnchor="middle" fill="#E2E8F0" fontSize="10" fontWeight="600">
                    KNO₃ Salt Bridge
                  </text>

                  {/* Anode Beaker (Left) */}
                  <rect x="85" y="165" width="170" height="82" rx="6" fill={cellResult.anode.solutionColor} opacity="0.35" />
                  <path d="M85 125 L85 245 Q85 252 92 252 L248 252 Q255 252 255 245 L255 125" fill="none" stroke="#94A3B8" strokeWidth="2.5" />
                  <rect x="132" y="105" width="26" height="122" rx="3" fill={cellResult.anode.electrodeColor} stroke="#E2E8F0" strokeWidth="1.5" />
                  <text x="145" y="270" textAnchor="middle" fill="#FDA4AF" fontSize="11" fontWeight="700">
                    ANODE (−): {cellResult.anode.label}
                  </text>

                  {/* Cathode Beaker (Right) */}
                  <rect x="385" y="165" width="170" height="82" rx="6" fill={cellResult.cathode.solutionColor} opacity="0.45" />
                  <path d="M385 125 L385 245 Q385 252 392 252 L548 252 Q555 252 555 245 L555 125" fill="none" stroke="#94A3B8" strokeWidth="2.5" />
                  <rect x="482" y="105" width="26" height="122" rx="3" fill={cellResult.cathode.electrodeColor} stroke="#E2E8F0" strokeWidth="1.5" />
                  <text x="495" y="270" textAnchor="middle" fill="#6EE7B7" fontSize="11" fontWeight="700">
                    CATHODE (+): {cellResult.cathode.label}
                  </text>

                  {/* e- flow label */}
                  <text x="200" y="32" fill="#38BDF8" fontSize="11" fontFamily="monospace" fontWeight="700">
                    e⁻ {cellResult.nernstPotentialV >= 0 ? '→' : '←'}
                  </text>
                  <text x="435" y="32" fill="#38BDF8" fontSize="11" fontFamily="monospace" fontWeight="700">
                    e⁻ {cellResult.nernstPotentialV >= 0 ? '→' : '←'}
                  </text>
                </svg>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="lab-card-inner p-3">
                  <div className="text-[10px] uppercase text-slate-400">E°cell (Standard)</div>
                  <div className="text-lg font-mono font-bold text-white mt-0.5">
                    {cellResult.standardPotentialV >= 0 ? '+' : ''}
                    {cellResult.standardPotentialV.toFixed(3)} V
                  </div>
                </div>
                <div className="lab-card-inner p-3">
                  <div className="text-[10px] uppercase text-slate-400">ΔG = −nFE</div>
                  <div className="text-lg font-mono font-bold text-cyan-300 mt-0.5">
                    {cellResult.gibbsFreeEnergyKJ.toFixed(1)} kJ
                  </div>
                </div>
                <div className="lab-card-inner p-3">
                  <div className="text-[10px] uppercase text-slate-400">Electrons (n)</div>
                  <div className="text-lg font-mono font-bold text-violet-300 mt-0.5">
                    {cellResult.electronsTransferred} e⁻
                  </div>
                </div>
                <div className="lab-card-inner p-3">
                  <div className="text-[10px] uppercase text-slate-400">Equilibrium K_eq</div>
                  <div className="text-sm font-mono font-bold text-emerald-300 mt-1 truncate">
                    {cellResult.equilibriumConstant.toExponential(2)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                <div className="lab-card-inner p-3 flex items-center justify-between">
                  <span className="text-rose-300">Anode Ox:</span>
                  <span className="text-slate-200 flex items-center gap-1">
                    {cellResult.anode.reducedSpecies} <ArrowRight className="w-3 h-3" /> {cellResult.anode.oxidizedSpecies} + {cellResult.anode.electrons}e⁻
                  </span>
                </div>
                <div className="lab-card-inner p-3 flex items-center justify-between">
                  <span className="text-emerald-300">Cathode Red:</span>
                  <span className="text-slate-200">{cellResult.cathode.reductionHalfEquation}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
