import { useEffect, useMemo, useState } from 'react';
import {
  Dna,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Search,
  Sparkles,
  GitBranch,
  Layers,
} from 'lucide-react';
import { organicEngine } from '../lib/organicEngine';

type OrganicTab = 'mechanisms' | 'groups' | 'iupac' | 'isomers';

const DETECTOR_PRESETS = [
  { label: 'Aspirin', value: 'CC(=O)Oc1ccccc1C(=O)O' },
  { label: 'Ethanol', value: 'CCO' },
  { label: 'Acetic Acid', value: 'CC(=O)O' },
  { label: 'Ethyl Acetate', value: 'CC(=O)OCC' },
  { label: 'Benzonitrile', value: 'N#Cc1ccccc1' },
  { label: '2-Bromobutane', value: 'CCC(Br)C' },
];

export function OrganicLab() {
  const [tab, setTab] = useState<OrganicTab>('mechanisms');

  const pathways = useMemo(() => organicEngine.getPathways(), []);
  const functionalGroups = useMemo(() => organicEngine.getFunctionalGroups(), []);
  const isomerSets = useMemo(() => organicEngine.getIsomerSets(), []);

  // --- Mechanism Player State ---
  const [selectedPathwayId, setSelectedPathwayId] = useState(pathways[0]?.id ?? '');
  const [stepIdx, setStepIdx] = useState(0);
  const [playing, setPlaying] = useState(false);

  const activePathway = useMemo(
    () => pathways.find((p) => p.id === selectedPathwayId) ?? pathways[0],
    [pathways, selectedPathwayId]
  );

  useEffect(() => {
    setStepIdx(0);
    setPlaying(false);
  }, [selectedPathwayId]);

  useEffect(() => {
    if (!playing || !activePathway) return;
    const timer = window.setInterval(() => {
      setStepIdx((prev) => (prev + 1) % activePathway.steps.length);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [playing, activePathway]);

  // --- Functional Group Detector State ---
  const [detectorInput, setDetectorInput] = useState('CC(=O)Oc1ccccc1C(=O)O');
  const detectedGroups = useMemo(
    () => organicEngine.detectFunctionalGroups(detectorInput),
    [detectorInput]
  );

  // --- IUPAC Builder State ---
  const [carbonCount, setCarbonCount] = useState(4);
  const [bondType, setBondType] = useState<'single' | 'double' | 'triple'>('single');
  const [iupacFG, setIupacFG] = useState<
    'none' | 'alcohol' | 'aldehyde' | 'ketone' | 'carboxylic_acid' | 'amine' | 'chloro' | 'bromo'
  >('alcohol');
  const [substituentPos, setSubstituentPos] = useState(2);

  const iupacResult = useMemo(
    () =>
      organicEngine.buildIUPACName({
        carbonCount,
        bondType,
        functionalGroup: iupacFG,
        substituentPos,
      }),
    [carbonCount, bondType, iupacFG, substituentPos]
  );

  // --- Isomer Explorer State ---
  const isomerKeys = useMemo(() => Object.keys(isomerSets), [isomerSets]);
  const [selectedIsomerFormula, setSelectedIsomerFormula] = useState(isomerKeys[0] ?? '');

  // Reaction Coordinate SVG
  const activeStep = activePathway?.steps[stepIdx] ?? activePathway?.steps[0];
  const W = 640;
  const H = 220;
  const PL = 50;
  const PR = 24;
  const PT = 26;
  const PB = 34;
  const pw = W - PL - PR;
  const ph = H - PT - PB;

  const energyBounds = useMemo(() => {
    if (!activePathway) return { min: -100, max: 120 };
    const vals = activePathway.steps.map((s) => s.energyKJ);
    return {
      min: Math.min(...vals) - 25,
      max: Math.max(...vals) + 25,
    };
  }, [activePathway]);

  const mapRX = (idx: number, total: number) =>
    PL + (total <= 1 ? 0.5 : idx / (total - 1)) * pw;
  const mapRY = (e: number) => {
    const t = (e - energyBounds.min) / Math.max(1, energyBounds.max - energyBounds.min);
    return PT + (1 - t) * ph;
  };

  const smoothEnergyPath = useMemo(() => {
    if (!activePathway || activePathway.steps.length === 0) return '';
    const pts = activePathway.steps.map((s, i) => ({
      x: mapRX(i, activePathway.steps.length),
      y: mapRY(s.energyKJ),
    }));
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 1; i < pts.length; i++) {
      const p0 = pts[i - 1];
      const p1 = pts[i];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return d;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePathway, energyBounds]);

  return (
    <div className="space-y-5">
      {/* Header & Tabs */}
      <div className="lab-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/35 flex items-center justify-center">
            <Dna className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Organic Chemistry Studio</h2>
            <p className="text-xs text-slate-400">
              Animated Reaction Mechanisms, Functional Group Detector, IUPAC Nomenclature &amp; Stereoisomers
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['mechanisms', 'Reaction Mechanisms (8)'],
              ['groups', 'Functional Groups'],
              ['iupac', 'IUPAC Builder'],
              ['isomers', 'Isomers (E/Z & R/S)'],
            ] as Array<[OrganicTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                tab === id
                  ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: Animated Mechanism Player */}
      {tab === 'mechanisms' && activePathway && activeStep && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* Pathway Selector */}
          <div className="xl:col-span-4 lab-card p-4 space-y-2.5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 px-1">
              Organic Pathways ({pathways.length})
            </h3>
            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {pathways.map((pwItem) => (
                <button
                  key={pwItem.id}
                  type="button"
                  onClick={() => setSelectedPathwayId(pwItem.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                    pwItem.id === activePathway.id
                      ? 'bg-emerald-950/45 border-emerald-400/65 text-white'
                      : 'bg-slate-950/65 border-slate-800/80 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm">{pwItem.name}</span>
                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      {pwItem.mechanismType}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 mt-1 truncate">
                    {pwItem.overallEquation}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Interactive Stepper + Energy Coordinate Diagram */}
          <div className="xl:col-span-8 space-y-4">
            <div className="lab-card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-white">{activePathway.name}</h3>
                  <p className="text-xs font-mono text-emerald-300 mt-0.5">
                    {activePathway.overallEquation}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                    disabled={stepIdx === 0}
                    className="lab-btn-secondary p-2"
                    aria-label="Previous step"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="lab-btn-primary px-4 py-2 text-xs flex items-center gap-1.5"
                  >
                    {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    {playing ? 'Pause' : 'Animate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => Math.min(activePathway.steps.length - 1, i + 1))}
                    disabled={stepIdx === activePathway.steps.length - 1}
                    className="lab-btn-secondary p-2"
                    aria-label="Next step"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Rate law & Stereochemistry badges */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <div className="lab-card-inner p-2.5">
                  <span className="text-[10px] uppercase text-slate-500 block">Rate Law</span>
                  <span className="font-mono font-semibold text-cyan-300">{activePathway.rateLaw}</span>
                </div>
                <div className="lab-card-inner p-2.5">
                  <span className="text-[10px] uppercase text-slate-500 block">Stereochemistry</span>
                  <span className="text-slate-200">{activePathway.stereochemistry}</span>
                </div>
                <div className="lab-card-inner p-2.5">
                  <span className="text-[10px] uppercase text-slate-500 block">Conditions</span>
                  <span className="text-slate-200">{activePathway.conditions}</span>
                </div>
              </div>

              {/* Active Step Electron-Pushing Stage */}
              <div className="rounded-xl bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950/30 border border-emerald-500/35 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Stage {stepIdx + 1} of {activePathway.steps.length}: {activeStep.title}
                  </span>
                  {activeStep.isTransitionState && (
                    <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-mono font-bold">
                      Transition State ‡
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 py-3 px-4 rounded-xl bg-black/40 border border-slate-800 font-mono text-sm">
                  <span className="text-cyan-200 font-semibold">{activeStep.reactantsLabel}</span>
                  <span className="text-emerald-400 font-bold">⟶</span>
                  <span className="text-emerald-200 font-semibold">{activeStep.productsLabel}</span>
                </div>

                <p className="text-xs text-slate-200 leading-relaxed">{activeStep.description}</p>
                <div className="text-xs text-amber-200 bg-amber-950/25 border border-amber-500/25 rounded-lg px-3 py-2">
                  <span className="font-semibold text-amber-300">Curved-Arrow Electron Flow: </span>
                  {activeStep.electronFlow}
                </div>
              </div>

              {/* Reaction Coordinate Energy Profile SVG */}
              <div className="rounded-xl bg-[#040812] border border-slate-800 p-2">
                <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto block">
                  <line x1={PL} y1={PT} x2={PL} y2={PT + ph} stroke="#475569" strokeWidth="1.5" />
                  <line x1={PL} y1={PT + ph} x2={W - PR} y2={PT + ph} stroke="#475569" strokeWidth="1.5" />
                  <line
                    x1={PL}
                    y1={mapRY(0)}
                    x2={W - PR}
                    y2={mapRY(0)}
                    stroke="#334155"
                    strokeDasharray="4 4"
                  />
                  <path d={smoothEnergyPath} fill="none" stroke="#10B981" strokeWidth="2.8" />

                  {activePathway.steps.map((s, idx) => {
                    const x = mapRX(idx, activePathway.steps.length);
                    const y = mapRY(s.energyKJ);
                    const isCurrent = idx === stepIdx;
                    return (
                      <g
                        key={idx}
                        className="cursor-pointer"
                        onClick={() => setStepIdx(idx)}
                      >
                        <circle
                          cx={x}
                          cy={y}
                          r={isCurrent ? 8 : 5}
                          fill={s.isTransitionState ? '#F59E0B' : isCurrent ? '#38BDF8' : '#10B981'}
                          stroke="#050914"
                          strokeWidth="2"
                        />
                        <text
                          x={x}
                          y={y - 12}
                          textAnchor="middle"
                          fill={isCurrent ? '#FFFFFF' : '#94A3B8'}
                          fontSize="10"
                          fontFamily="monospace"
                        >
                          {s.energyKJ > 0 ? '+' : ''}
                          {s.energyKJ} kJ{s.isTransitionState ? ' ‡' : ''}
                        </text>
                      </g>
                    );
                  })}

                  <text x={PL + pw / 2} y={H - 8} textAnchor="middle" fill="#94A3B8" fontSize="10">
                    Reaction Coordinate (Click any node to jump)
                  </text>
                  <text
                    x={16}
                    y={PT + ph / 2}
                    textAnchor="middle"
                    fill="#94A3B8"
                    fontSize="10"
                    transform={`rotate(-90 16 ${PT + ph / 2})`}
                  >
                    Free Energy (kJ/mol)
                  </text>
                </svg>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Functional Group Detector & Catalog */}
      {tab === 'groups' && (
        <div className="space-y-5">
          <div className="lab-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Search className="w-4 h-4 text-cyan-400" />
                Live Functional Group Detector
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {DETECTOR_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setDetectorInput(p.value)}
                    className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              value={detectorInput}
              onChange={(e) => setDetectorInput(e.target.value)}
              placeholder="Enter SMILES or structural formula (e.g. CC(=O)O, c1ccccc1OH)..."
              className="w-full lab-input font-mono text-sm"
            />

            <div className="flex flex-wrap gap-2">
              {detectedGroups.length > 0 ? (
                detectedGroups.map((fg) => (
                  <div
                    key={fg.id}
                    className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-xs"
                  >
                    <div className="font-bold text-emerald-200">{fg.name}</div>
                    <div className="font-mono text-[11px] text-slate-300">
                      {fg.formulaHint} · IR {fg.characteristicIR}
                    </div>
                  </div>
                ))
              ) : (
                <span className="text-xs text-slate-400">No organic functional groups detected yet.</span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {functionalGroups.map((fg) => (
              <div key={fg.id} className="lab-card p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="font-bold text-white text-sm">{fg.name}</h4>
                  <span className="font-mono text-xs px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300">
                    {fg.formulaHint}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-400">
                  <div>Suffix: <span className="font-mono text-slate-200">{fg.suffix}</span></div>
                  <div>Polarity: <span className="text-slate-200 capitalize">{fg.polarity}</span></div>
                </div>
                <div className="text-[11px] font-mono text-emerald-300">IR: {fg.characteristicIR}</div>
                <div className="text-[11px] text-slate-400">
                  Example: <span className="text-white">{fg.exampleName}</span> ({fg.exampleFormula})
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: IUPAC Nomenclature Builder */}
      {tab === 'iupac' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 lab-card p-5 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              Interactive IUPAC Name Constructor
            </h3>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-300 font-semibold">Carbon Chain Length (C₁ – C₁₀)</span>
                  <span className="font-mono text-cyan-300 font-bold">{carbonCount} carbons</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  step={1}
                  value={carbonCount}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    setCarbonCount(n);
                    setSubstituentPos((p) => Math.min(n, p));
                  }}
                  className="w-full accent-cyan-400"
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1.5">Carbon Backbone Bond</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['single', 'double', 'triple'] as const).map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBondType(b)}
                      className={`py-2 rounded-xl border capitalize font-medium ${
                        bondType === b
                          ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                          : 'bg-slate-950 border-slate-800 text-slate-400'
                      }`}
                    >
                      {b === 'single' ? 'Alkane (-an-)' : b === 'double' ? 'Alkene (-en-)' : 'Alkyne (-yn-)'}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1.5">Principal Functional Group</label>
                <select
                  value={iupacFG}
                  onChange={(e) => setIupacFG(e.target.value as typeof iupacFG)}
                  className="w-full lab-input py-2 text-xs"
                >
                  <option value="none">Hydrocarbon only</option>
                  <option value="alcohol">Alcohol (-ol)</option>
                  <option value="aldehyde">Aldehyde (-al)</option>
                  <option value="ketone">Ketone (-one)</option>
                  <option value="carboxylic_acid">Carboxylic Acid (-oic acid)</option>
                  <option value="amine">Amine (-amine)</option>
                  <option value="chloro">Chloroalkane (chloro-)</option>
                  <option value="bromo">Bromoalkane (bromo-)</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-slate-300 font-semibold">Substituent Locant Position</span>
                  <span className="font-mono text-emerald-300 font-bold">C-{substituentPos}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={Math.max(1, carbonCount)}
                  step={1}
                  value={Math.min(carbonCount, substituentPos)}
                  onChange={(e) => setSubstituentPos(parseInt(e.target.value, 10))}
                  className="w-full accent-emerald-400"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 lab-card p-6 flex flex-col justify-center space-y-5">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                Systematic IUPAC Name
              </span>
              <div className="text-3xl font-extrabold text-white mt-1">{iupacResult.iupacName}</div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="lab-card-inner p-3.5">
                <div className="text-[10px] uppercase text-slate-400">Formula</div>
                <div className="text-lg font-mono font-bold text-cyan-300 mt-0.5">{iupacResult.formula}</div>
              </div>
              <div className="lab-card-inner p-3.5">
                <div className="text-[10px] uppercase text-slate-400">Molar Mass</div>
                <div className="text-lg font-mono font-bold text-white mt-0.5">{iupacResult.molarMass} g/mol</div>
              </div>
              <div className="lab-card-inner p-3.5">
                <div className="text-[10px] uppercase text-slate-400">SMILES</div>
                <div className="text-sm font-mono font-bold text-violet-300 mt-1 truncate">{iupacResult.smiles}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Structural & Stereoisomers */}
      {tab === 'isomers' && (
        <div className="lab-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <GitBranch className="w-4 h-4 text-violet-400" />
              Constitutional &amp; Stereoisomer Explorer (E/Z &amp; R/S)
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {isomerKeys.map((formula) => (
                <button
                  key={formula}
                  type="button"
                  onClick={() => setSelectedIsomerFormula(formula)}
                  className={`px-3 py-1.5 rounded-lg font-mono text-xs font-bold border transition-colors ${
                    selectedIsomerFormula === formula
                      ? 'bg-violet-500/20 border-violet-400 text-violet-200'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {formula}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(isomerSets[selectedIsomerFormula] ?? []).map((iso, idx) => (
              <div key={idx} className="lab-card-inner p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-white text-sm">{iso.name}</h4>
                    <div className="text-xs font-mono text-cyan-300">{iso.formula} · {iso.smiles}</div>
                  </div>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/35 text-violet-200 flex-shrink-0">
                    {iso.isomerType}
                  </span>
                </div>
                <div className="text-xs font-mono text-amber-300 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  Boiling Point: {iso.boilingPointK.toFixed(1)} K ({(iso.boilingPointK - 273.15).toFixed(1)} °C)
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{iso.notes}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
