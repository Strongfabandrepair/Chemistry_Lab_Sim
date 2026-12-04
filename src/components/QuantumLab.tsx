import { useMemo, useState } from 'react';
import { Atom, Magnet, Sparkles, Zap, Orbit } from 'lucide-react';
import type { Compound3D, Element } from '../types/chemistry';
import { quantumEngine } from '../lib/quantumEngine';
import { MolecularViewer3D } from './MolecularViewer3D';

interface QuantumLabProps {
  elements: Element[];
  compounds: Compound3D[];
  selectedElement: Element | null;
  selectedCompound: Compound3D | null;
  onSelectElement: (el: Element) => void;
  onSelectCompound: (compound: Compound3D) => void;
}

const L_NAMES = ['s', 'p', 'd', 'f'];

function getOrbitalLabel(n: number, l: number, m: number): string {
  const sub = L_NAMES[l] ?? `l=${l}`;
  if (l === 0) return `${n}s`;
  if (l === 1) {
    const map: Record<number, string> = { '-1': 'y', '0': 'z', '1': 'x' };
    return `${n}p_${map[m] ?? m}`;
  }
  if (l === 2) {
    const map: Record<number, string> = {
      '-2': 'xy',
      '-1': 'yz',
      '0': 'z²',
      '1': 'xz',
      '2': 'x²-y²',
    };
    return `${n}d_${map[m] ?? m}`;
  }
  return `${n}${sub} (m=${m >= 0 ? '+' : ''}${m})`;
}

export function QuantumLab({
  elements,
  compounds,
  selectedElement,
  selectedCompound,
  onSelectElement,
  onSelectCompound,
}: QuantumLabProps) {
  const [targetMode, setTargetMode] = useState<'element' | 'compound'>('element');
  const [n, setN] = useState(3);
  const [l, setL] = useState(2);
  const [m, setM] = useState(0);
  const [showOrbital, setShowOrbital] = useState(true);

  const activeElement = selectedElement ?? elements[5] ?? elements[0] ?? null; // default Carbon (Z=6)
  const activeCompound = selectedCompound ?? compounds[0] ?? null;

  const analysis = useMemo(() => {
    if (targetMode === 'compound') {
      return quantumEngine.analyzeElementOrCompound(null, activeCompound);
    }
    return quantumEngine.analyzeElementOrCompound(activeElement, null);
  }, [targetMode, activeElement, activeCompound]);

  // Single-atom dummy compound when inspecting an element's 3D atomic orbital
  const viewerCompound: Compound3D | null = useMemo(() => {
    if (targetMode === 'compound') return activeCompound;
    if (!activeElement) return null;
    return {
      id: `atom-${activeElement.symbol}`,
      name: `${activeElement.name} Atom`,
      iupac_name: activeElement.name,
      formula: activeElement.symbol,
      smiles: `[${activeElement.symbol}]`,
      molecular_weight: activeElement.atomic_mass,
      structure_type: 'inorganic',
      category: 'Element',
      geometry: 'Atomic Nucleus',
      bond_angles: [],
      functional_groups: [],
      phase_at_stp: activeElement.phase_at_stp,
      color: activeElement.cpk_color,
      enthalpy_formation: 0,
      entropy: 0,
      gibbs_energy: 0,
      properties: {},
      safety_info: {},
      atoms: [{ id: 1, element: activeElement.symbol, x: 0, y: 0, z: 0 }],
      bonds: [],
    };
  }, [targetMode, activeCompound, activeElement]);

  const handleSetN = (newN: number) => {
    setN(newN);
    const clampedL = Math.min(l, newN - 1);
    setL(clampedL);
    setM(Math.max(-clampedL, Math.min(clampedL, m)));
  };

  const handleSetL = (newL: number) => {
    setL(newL);
    setM(Math.max(-newL, Math.min(newL, m)));
  };

  const mOptions = useMemo(() => {
    const arr: number[] = [];
    for (let v = -l; v <= l; v++) arr.push(v);
    return arr;
  }, [l]);

  const sortedMOs = useMemo(
    () => [...analysis.molecularOrbitals].sort((a, b) => b.energyEV - a.energyEV),
    [analysis.molecularOrbitals]
  );

  return (
    <div className="space-y-5">
      {/* Header & Target Switcher */}
      <div className="lab-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/35 flex items-center justify-center">
            <Orbit className="w-5 h-5 text-violet-300" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Quantum Mechanical &amp; Orbital Lab</h2>
            <p className="text-xs text-slate-400">
              3D Hydrogenic Wavefunctions ψₙₗₘ(r,θ,φ), Madelung Aufbau Spins, Slater Z_eff &amp; MO Diagrams
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl bg-slate-950 p-1 border border-slate-800">
            <button
              type="button"
              onClick={() => setTargetMode('element')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                targetMode === 'element'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              118 Elements
            </button>
            <button
              type="button"
              onClick={() => setTargetMode('compound')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                targetMode === 'compound'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Molecules (MO)
            </button>
          </div>

          {targetMode === 'element' ? (
            <select
              aria-label="Select element for quantum analysis"
              value={activeElement?.id ?? 6}
              onChange={(e) => {
                const found = elements.find((el) => el.id === Number(e.target.value));
                if (found) onSelectElement(found);
              }}
              className="lab-input py-1.5 text-xs min-w-[200px]"
            >
              {elements.map((el) => (
                <option key={el.id} value={el.id}>
                  {el.id}. {el.symbol} — {el.name}
                </option>
              ))}
            </select>
          ) : (
            <select
              aria-label="Select compound for MO analysis"
              value={activeCompound?.id ?? ''}
              onChange={(e) => {
                const found = compounds.find((c) => c.id === e.target.value);
                if (found) onSelectCompound(found);
              }}
              className="lab-input py-1.5 text-xs min-w-[210px]"
            >
              {compounds.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.formula})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Main Grid: 3D Wavefunction Studio + Quantum Telemetry */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: 3D Orbital Wavefunction Renderer */}
        <div className="xl:col-span-7 lab-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>3D Wavefunction Orbital:</span>
                <span className="font-mono text-violet-300 bg-violet-500/15 border border-violet-500/35 px-2 py-0.5 rounded-lg">
                  {getOrbitalLabel(n, l, m)}
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Cyan lobes: positive phase (+ψ) · Magenta lobes: negative phase (−ψ) · Drag to orbit
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer bg-slate-950/70 border border-slate-800 px-3 py-1.5 rounded-lg">
              <input
                type="checkbox"
                checked={showOrbital}
                onChange={(e) => setShowOrbital(e.target.checked)}
                className="accent-violet-400"
              />
              Show Wavefunction Cloud
            </label>
          </div>

          {/* Quantum Number Selectors (n, l, m) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="lab-card-inner p-3">
              <div className="text-[11px] font-semibold text-slate-400 mb-2">
                Principal Quantum Number (<span className="font-mono text-cyan-300">n</span>)
              </div>
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => handleSetN(val)}
                    className={`flex-1 py-1.5 rounded-lg font-mono text-xs font-bold border transition-colors ${
                      n === val
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {val}
                  </button>
                ))}
              </div>
            </div>

            <div className="lab-card-inner p-3">
              <div className="text-[11px] font-semibold text-slate-400 mb-2">
                Azimuthal (<span className="font-mono text-violet-300">l</span>)
              </div>
              <div className="flex gap-1.5">
                {[0, 1, 2, 3].map((val) => {
                  const disabled = val >= n;
                  return (
                    <button
                      key={val}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleSetL(val)}
                      className={`flex-1 py-1.5 rounded-lg font-mono text-xs font-bold border transition-colors ${
                        l === val
                          ? 'bg-violet-500/20 border-violet-400 text-violet-200'
                          : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white disabled:opacity-25 disabled:cursor-not-allowed'
                      }`}
                    >
                      {val} ({L_NAMES[val]})
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lab-card-inner p-3">
              <div className="text-[11px] font-semibold text-slate-400 mb-2">
                Magnetic (<span className="font-mono text-emerald-300">mₗ</span>)
              </div>
              <div className="flex gap-1 flex-wrap">
                {mOptions.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setM(val)}
                    className={`flex-1 min-w-[28px] py-1.5 rounded-lg font-mono text-xs font-bold border transition-colors ${
                      m === val
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {val > 0 ? `+${val}` : val}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <MolecularViewer3D
            compound={viewerCompound}
            orbitalConfig={{ n, l, m, visible: showOrbital }}
            showDipole={targetMode === 'compound'}
            height={390}
          />
        </div>

        {/* Right: Quantum Numbers, Slater Zeff, Hybridization & MO Energy Ladder */}
        <div className="xl:col-span-5 space-y-5">
          {/* Summary KPI Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="lab-card p-4">
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                HOMO–LUMO Gap
              </div>
              <div className="text-xl font-mono font-bold text-white mt-1">
                {analysis.homoLumoGapEV.toFixed(2)} eV
              </div>
              <div className="text-[11px] font-mono text-cyan-300 mt-0.5">
                λ_ex ≈ {analysis.excitationWavelengthNm.toFixed(0)} nm
              </div>
            </div>

            <div className="lab-card p-4">
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Magnet className="w-3.5 h-3.5 text-violet-400" />
                Magnetism &amp; Spins
              </div>
              <div className="text-base font-bold text-white capitalize mt-1">
                {analysis.magneticProperty}
              </div>
              <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                {analysis.unpairedElectrons} unpaired · {analysis.valenceElectrons} valence e⁻
              </div>
            </div>

            <div className="lab-card p-4">
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Atom className="w-3.5 h-3.5 text-cyan-400" />
                Slater Z_eff &amp; Bond Order
              </div>
              <div className="text-xl font-mono font-bold text-white mt-1">
                Z_eff {analysis.zeff.toFixed(2)}
              </div>
              <div className="text-[11px] font-mono text-emerald-300 mt-0.5">
                Bond Order: {analysis.bondOrder.toFixed(1)}
              </div>
            </div>

            <div className="lab-card p-4">
              <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
                VSEPR &amp; Dipole
              </div>
              <div className="text-lg font-mono font-bold text-white mt-1">
                {analysis.hybridization}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                {analysis.geometry} · μ = {analysis.dipoleMomentDebye.toFixed(2)} D
              </div>
            </div>
          </div>

          {/* Molecular Orbital Energy Diagram */}
          <div className="lab-card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Molecular Orbital Energy Ladder</h3>
              <span className="text-[11px] font-mono text-slate-400">Energy (eV)</span>
            </div>
            <div className="space-y-2 max-h-[295px] overflow-y-auto pr-1">
              {sortedMOs.map((mo, idx) => (
                <div
                  key={idx}
                  className={`rounded-xl px-3 py-2 border flex items-center justify-between gap-3 ${
                    mo.isHOMO
                      ? 'bg-cyan-950/50 border-cyan-400/60'
                      : mo.isLUMO
                      ? 'bg-violet-950/50 border-violet-400/60'
                      : 'bg-slate-950/65 border-slate-800/80'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs font-bold text-white">{mo.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded capitalize ${
                        mo.type === 'bonding'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : mo.type === 'antibonding'
                          ? 'bg-rose-500/15 text-rose-300'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {mo.type}
                    </span>
                    {mo.isHOMO && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/25 text-cyan-200">
                        HOMO
                      </span>
                    )}
                    {mo.isLUMO && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-violet-500/25 text-violet-200">
                        LUMO
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="flex items-center gap-0.5 font-mono text-sm">
                      <span className={mo.electrons >= 1 ? 'text-cyan-300' : 'text-slate-700'}>↑</span>
                      <span className={mo.electrons >= 2 ? 'text-violet-300' : 'text-slate-700'}>↓</span>
                    </div>
                    <span className="font-mono text-xs text-slate-300 w-16 text-right">
                      {mo.energyEV.toFixed(2)} eV
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: Aufbau & Hund's Rule Electron Configuration Box Diagram */}
      <div className="lab-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-white">
              Aufbau &amp; Hund&apos;s Rule Subshell Spin Diagram
            </h3>
            <p className="text-xs text-slate-400">
              Complete Madelung (n + l) orbital filling including transition-metal exceptions (Cr, Cu, Ag, Au, Mo, Pd, Pt)
            </p>
          </div>
          {activeElement && targetMode === 'element' && (
            <span className="font-mono text-xs text-cyan-300 bg-slate-950 border border-slate-800 px-3 py-1 rounded-lg">
              {activeElement.symbol}: {activeElement.electron_config}
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          {analysis.subshells.map((sub) => {
            const numBoxes = sub.maxElectrons / 2;
            return (
              <div key={sub.name} className="lab-card-inner p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                  <span className="font-bold text-white">
                    {sub.name}
                    <sup className="text-cyan-300">{sub.electrons}</sup>
                  </span>
                  <span className="text-[10px] text-slate-500">{sub.energyEV.toFixed(1)} eV</span>
                </div>
                <div className="flex gap-1">
                  {Array.from({ length: numBoxes }).map((_, boxIdx) => {
                    const hasUp = sub.electrons > boxIdx;
                    const hasDown = sub.electrons > boxIdx + numBoxes;
                    return (
                      <div
                        key={boxIdx}
                        className={`w-7 h-7 rounded-md border flex items-center justify-center font-mono text-xs font-bold ${
                          hasUp || hasDown
                            ? 'bg-slate-900 border-cyan-500/40'
                            : 'bg-slate-950/60 border-slate-800'
                        }`}
                      >
                        <span className={hasUp ? 'text-cyan-300' : 'text-transparent'}>↑</span>
                        <span className={hasDown ? 'text-violet-300' : 'text-transparent'}>↓</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
