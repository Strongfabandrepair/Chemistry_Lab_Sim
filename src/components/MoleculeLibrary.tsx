import { useMemo, useState } from 'react';
import {
  Atom,
  Search,
  Filter,
  FlaskConical,
  Activity,
  Sparkles,
  Glasses,
  ShieldAlert,
  Thermometer,
  Droplets,
  Compass,
} from 'lucide-react';
import type { Compound3D } from '../types/chemistry';
import { MolecularViewer3D } from './MolecularViewer3D';

interface MoleculeLibraryProps {
  compounds: Compound3D[];
  selectedCompound: Compound3D | null;
  onSelectCompound: (compound: Compound3D) => void;
  onAddToLab?: (compound: Compound3D) => void;
  onInspectSpectroscopy?: (compound: Compound3D) => void;
  onInspectQuantum?: (compound: Compound3D) => void;
  onOpenWebXR?: (compound: Compound3D) => void;
}

export function MoleculeLibrary({
  compounds,
  selectedCompound,
  onSelectCompound,
  onAddToLab,
  onInspectSpectroscopy,
  onInspectQuantum,
  onOpenWebXR,
}: MoleculeLibraryProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'organic' | 'inorganic' | 'coordination'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showDipole, setShowDipole] = useState(true);

  const activeCompound = selectedCompound ?? compounds[0] ?? null;

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(compounds.map((c) => c.category)))],
    [compounds]
  );

  const filteredCompounds = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return compounds.filter((c) => {
      if (filterType !== 'all' && c.structure_type !== filterType) return false;
      if (selectedCategory !== 'all' && c.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        (c.iupac_name && c.iupac_name.toLowerCase().includes(q)) ||
        c.formula.toLowerCase().includes(q) ||
        (c.smiles && c.smiles.toLowerCase().includes(q)) ||
        c.category.toLowerCase().includes(q) ||
        c.functional_groups.some((g) => g.toLowerCase().includes(q))
      );
    });
  }, [compounds, searchTerm, filterType, selectedCategory]);

  const handleSelectById = (id: string) => {
    const found = compounds.find((c) => c.id === id);
    if (found) onSelectCompound(found);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left Column: Searchable 64+ Compound Catalog */}
      <div className="xl:col-span-5 lab-card p-5 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center">
              <Atom className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Compound Database</h2>
              <p className="text-xs text-slate-400">
                {compounds.length} curated 3D inorganic, organic &amp; coordination structures
              </p>
            </div>
          </div>
          <span className="text-xs font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-500/25 px-2.5 py-1 rounded-full">
            {filteredCompounds.length} matches
          </span>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search name, IUPAC, formula, SMILES, or functional group..."
            className="w-full lab-input pl-9 text-sm"
          />
        </div>

        {/* Structure Type Filter */}
        <div className="grid grid-cols-4 gap-1.5">
          {(['all', 'organic', 'inorganic', 'coordination'] as const).map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setFilterType(type)}
              className={`py-1.5 px-2 rounded-lg text-xs font-medium capitalize border transition-colors ${
                filterType === type
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        {/* Category Pills */}
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap border transition-colors ${
                selectedCategory === cat
                  ? 'bg-violet-500/20 border-violet-400/50 text-violet-200'
                  : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>

        {/* Compound List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2.5 max-h-[560px] overflow-y-auto pr-1">
          {filteredCompounds.length === 0 ? (
            <div className="col-span-full text-center py-12 text-slate-400">
              <Filter className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No compounds match your search filters.</p>
            </div>
          ) : (
            filteredCompounds.map((compound) => {
              const isSelected = activeCompound?.id === compound.id;
              return (
                <button
                  key={compound.id}
                  type="button"
                  onClick={() => onSelectCompound(compound)}
                  className={`text-left p-3.5 rounded-xl border transition-all ${
                    isSelected
                      ? 'bg-cyan-950/45 border-cyan-400/65 shadow-md shadow-cyan-950/40'
                      : 'bg-slate-950/65 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-white/25 flex-shrink-0"
                          style={{ backgroundColor: compound.color }}
                        />
                        <h3 className="font-semibold text-sm text-white truncate">{compound.name}</h3>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-xs font-mono text-cyan-300">
                        <span>{compound.formula}</span>
                        <span className="text-slate-500">·</span>
                        <span className="text-slate-400">{compound.molecular_weight.toFixed(2)} g/mol</span>
                      </div>
                    </div>
                    <span
                      className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded-full flex-shrink-0 ${
                        compound.structure_type === 'organic'
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : compound.structure_type === 'coordination'
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          : 'bg-violet-500/15 text-violet-300 border border-violet-500/30'
                      }`}
                    >
                      {compound.category}
                    </span>
                  </div>

                  {compound.functional_groups.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {compound.functional_groups.slice(0, 3).map((fg, i) => (
                        <span
                          key={i}
                          className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800/90 text-slate-300"
                        >
                          {fg}
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Right Column: Interactive 3D Molecular Studio + Thermodynamic & Safety Inspector */}
      <div className="xl:col-span-7 space-y-5">
        <div className="lab-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white">
                  {activeCompound ? activeCompound.name : 'Select a Molecule'}
                </h2>
                {activeCompound && (
                  <span className="font-mono text-sm font-semibold px-2.5 py-0.5 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-200">
                    {activeCompound.formula}
                  </span>
                )}
              </div>
              {activeCompound && (
                <p className="text-xs text-slate-400 mt-0.5 font-mono">
                  IUPAC: {activeCompound.iupac_name ?? activeCompound.name}
                  {activeCompound.smiles ? ` · SMILES: ${activeCompound.smiles}` : ''}
                </p>
              )}
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer select-none bg-slate-950/70 border border-slate-800 px-3 py-1.5 rounded-lg">
              <input
                type="checkbox"
                checked={showDipole}
                onChange={(e) => setShowDipole(e.target.checked)}
                className="accent-cyan-400 rounded"
              />
              Dipole Vector
            </label>
          </div>

          <MolecularViewer3D
            compound={activeCompound}
            showDipole={showDipole}
            onSelectCompound={handleSelectById}
            height={410}
          />

          {/* Cross-Module Action Bar */}
          {activeCompound && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
              {onAddToLab && (
                <button
                  type="button"
                  onClick={() => onAddToLab(activeCompound)}
                  className="lab-btn-primary py-2 px-3 text-xs flex items-center justify-center gap-1.5"
                >
                  <FlaskConical className="w-3.5 h-3.5" />
                  Add to Vessel
                </button>
              )}
              {onInspectSpectroscopy && (
                <button
                  type="button"
                  onClick={() => onInspectSpectroscopy(activeCompound)}
                  className="lab-btn-secondary py-2 px-3 text-xs flex items-center justify-center gap-1.5"
                >
                  <Activity className="w-3.5 h-3.5 text-emerald-400" />
                  Spectroscopy
                </button>
              )}
              {onInspectQuantum && (
                <button
                  type="button"
                  onClick={() => onInspectQuantum(activeCompound)}
                  className="lab-btn-secondary py-2 px-3 text-xs flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-violet-400" />
                  Quantum MO
                </button>
              )}
              {onOpenWebXR && (
                <button
                  type="button"
                  onClick={() => onOpenWebXR(activeCompound)}
                  className="lab-btn-secondary py-2 px-3 text-xs flex items-center justify-center gap-1.5"
                >
                  <Glasses className="w-3.5 h-3.5 text-cyan-400" />
                  View in VR/AR
                </button>
              )}
            </div>
          )}
        </div>

        {/* Scientific Telemetry & GHS Cards */}
        {activeCompound && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Thermochemistry & Structure */}
            <div className="lab-card p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-300">
                <Thermometer className="w-4 h-4" />
                Thermodynamics &amp; Geometry
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="lab-card-inner p-2.5">
                  <div className="text-[10px] text-slate-400">ΔHf° (Formation)</div>
                  <div className="font-mono font-bold text-white mt-0.5">
                    {activeCompound.enthalpy_formation.toFixed(1)} kJ/mol
                  </div>
                </div>
                <div className="lab-card-inner p-2.5">
                  <div className="text-[10px] text-slate-400">ΔGf° (Gibbs)</div>
                  <div className="font-mono font-bold text-white mt-0.5">
                    {activeCompound.gibbs_energy.toFixed(1)} kJ/mol
                  </div>
                </div>
                <div className="lab-card-inner p-2.5">
                  <div className="text-[10px] text-slate-400">Standard Entropy S°</div>
                  <div className="font-mono font-bold text-white mt-0.5">
                    {activeCompound.entropy.toFixed(1)} J/(mol·K)
                  </div>
                </div>
                <div className="lab-card-inner p-2.5">
                  <div className="text-[10px] text-slate-400">Geometry / Angles</div>
                  <div className="font-semibold text-slate-200 mt-0.5 truncate">
                    {activeCompound.geometry ?? 'Polyatomic'}{' '}
                    {activeCompound.bond_angles.length > 0 &&
                      `(${activeCompound.bond_angles[0]}°)`}
                  </div>
                </div>
              </div>
            </div>

            {/* Physical Properties & GHS Safety */}
            <div className="lab-card p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-300">
                <Droplets className="w-4 h-4" />
                Physical &amp; Safety Profile
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="lab-card-inner p-2">
                  <span className="text-[10px] text-slate-400 block">Phase / Polarity</span>
                  <span className="font-semibold text-slate-100 capitalize">
                    {activeCompound.phase_at_stp} · {activeCompound.properties.polarity ?? 'N/A'}
                  </span>
                </div>
                <div className="lab-card-inner p-2">
                  <span className="text-[10px] text-slate-400 block">Dipole / pKa</span>
                  <span className="font-mono font-semibold text-slate-100">
                    {activeCompound.properties.dipole_moment !== undefined
                      ? `${activeCompound.properties.dipole_moment} D`
                      : '—'}
                    {activeCompound.pka !== undefined ? ` · pKa ${activeCompound.pka}` : ''}
                  </span>
                </div>
                <div className="lab-card-inner p-2">
                  <span className="text-[10px] text-slate-400 block">MP / BP</span>
                  <span className="font-mono text-slate-200">
                    {activeCompound.properties.melting_point
                      ? `${activeCompound.properties.melting_point} K`
                      : '—'}{' '}
                    /{' '}
                    {activeCompound.properties.boiling_point
                      ? `${activeCompound.properties.boiling_point} K`
                      : '—'}
                  </span>
                </div>
                <div className="lab-card-inner p-2">
                  <span className="text-[10px] text-slate-400 block">Atoms / Bonds</span>
                  <span className="font-mono text-slate-200 flex items-center gap-1">
                    <Compass className="w-3 h-3 text-cyan-400" />
                    {activeCompound.atoms.length} atoms · {activeCompound.bonds.length} bonds
                  </span>
                </div>
              </div>

              {activeCompound.safety_info.hazards && activeCompound.safety_info.hazards.length > 0 && (
                <div className="rounded-xl bg-amber-950/30 border border-amber-500/30 p-2.5 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                  <div className="text-[11px] text-amber-200">
                    <span className="font-semibold text-amber-300">GHS Hazards: </span>
                    {activeCompound.safety_info.hazards.join(' · ')}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
