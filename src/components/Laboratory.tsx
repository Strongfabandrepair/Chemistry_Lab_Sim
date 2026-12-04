import { useMemo, useState } from 'react';
import {
  Play,
  RotateCcw,
  AlertTriangle,
  FlaskConical,
  Save,
  Trash2,
  Brain,
  Glasses,
  Search,
  Plus,
  Sparkles,
  CheckCircle2,
  Bookmark,
  Atom,
} from 'lucide-react';
import type {
  Compound3D,
  Element,
  Experiment,
  ExtendedPhaseType,
  MixtureComponentState,
  ReactionResult,
  Recipe,
} from '../types/chemistry';
import { PeriodicTable } from './PeriodicTable';
import { VisualizationCanvas } from './VisualizationCanvas';
import { ParameterControls } from './ParameterControls';
import { RecipesBook } from './RecipesBook';
import { VisualizationEngine } from '../lib/visualizationEngine';
import { mlReactionPredictor } from '../lib/mlReactionPredictor';

interface LaboratoryProps {
  elements: Element[];
  compounds: Compound3D[];
  recipes: Recipe[];
  selectedComponents: MixtureComponentState[];
  temperature: number;
  pressure: number;
  volume: number;
  atmosphere: string;
  results: ReactionResult | null;
  isSimulating: boolean;
  visualizationEngine: VisualizationEngine;
  soundEnabled: boolean;
  savedExperiments: Experiment[];
  onToggleSound: () => void;
  onToggleElement: (element: Element) => void;
  onAddCompound: (compound: Compound3D) => void;
  onRemoveComponent: (index: number) => void;
  onUpdateComponentMass: (index: number, mass: number) => void;
  onTemperatureChange: (temp: number) => void;
  onPressureChange: (pressure: number) => void;
  onVolumeChange: (volume: number) => void;
  onAtmosphereChange: (atmosphere: string) => void;
  onRunSimulation: () => void;
  onResetLab: () => void;
  onLoadRecipe: (recipe: Recipe, autoRun?: boolean) => void;
  onSaveExperiment: (title: string) => void;
  onLoadExperiment: (exp: Experiment) => void;
  onDeleteExperiment: (id: string) => void;
  onOpenMLPredictor: () => void;
  onOpenWebXR: () => void;
  onInspectQuantumElement: (element: Element) => void;
}

export function Laboratory({
  elements,
  compounds,
  recipes,
  selectedComponents,
  temperature,
  pressure,
  volume,
  atmosphere,
  results,
  isSimulating,
  visualizationEngine,
  soundEnabled,
  savedExperiments,
  onToggleSound,
  onToggleElement,
  onAddCompound,
  onRemoveComponent,
  onUpdateComponentMass,
  onTemperatureChange,
  onPressureChange,
  onVolumeChange,
  onAtmosphereChange,
  onRunSimulation,
  onResetLab,
  onLoadRecipe,
  onSaveExperiment,
  onLoadExperiment,
  onDeleteExperiment,
  onOpenMLPredictor,
  onOpenWebXR,
  onInspectQuantumElement,
}: LaboratoryProps) {
  const [sourceTab, setSourceTab] = useState<'periodic' | 'compounds' | 'saved'>('periodic');
  const [compoundQuery, setCompoundQuery] = useState('');
  const [expTitle, setExpTitle] = useState('');
  const [saveToast, setSaveToast] = useState(false);

  const selectedElementIds = useMemo(
    () =>
      selectedComponents
        .map((c) => c.element?.id)
        .filter((id): id is number => typeof id === 'number'),
    [selectedComponents]
  );

  const filteredQuickCompounds = useMemo(() => {
    const q = compoundQuery.trim().toLowerCase();
    if (!q) return compounds;
    return compounds.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.formula.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [compounds, compoundQuery]);

  // Inline ML Pre-Reaction Forecast whenever vessel has >= 1 component
  const inlineML = useMemo(() => {
    if (selectedComponents.length === 0) return null;
    const reactants = selectedComponents
      .map((c) => c.element ?? c.compound)
      .filter((x): x is Element | Compound3D => Boolean(x));
    return mlReactionPredictor.predictReaction(reactants, { temperature, pressure });
  }, [selectedComponents, temperature, pressure]);

  const currentPhase: ExtendedPhaseType = useMemo(() => {
    if (results && results.phase_transitions.length > 0) {
      return results.phase_transitions[0].to;
    }
    if (selectedComponents.length === 0) return 'solid';
    const phases = new Set<string>();
    for (const c of selectedComponents) {
      if (c.element) {
        const mp = c.element.melting_point ?? 300;
        const bp = c.element.boiling_point ?? 1000;
        phases.add(temperature < mp ? 'solid' : temperature < bp ? 'liquid' : 'gas');
      } else if (c.compound) {
        phases.add(c.compound.phase_at_stp);
      }
    }
    if (phases.size > 1) return 'mixed';
    const only = [...phases][0];
    return only === 'liquid' || only === 'gas' || only === 'solid' ? only : 'mixed';
  }, [selectedComponents, temperature, results]);

  const particleCount = useMemo(
    () => Math.min(260, selectedComponents.length * 24 + (results ? results.products.length * 16 : 0)),
    [selectedComponents, results]
  );

  const handleSave = () => {
    const label =
      expTitle.trim() ||
      (results?.balancedEquation
        ? results.balancedEquation.slice(0, 48)
        : `Mixture (${selectedComponents.length} species)`);
    onSaveExperiment(label);
    setExpTitle('');
    setSaveToast(true);
    setTimeout(() => setSaveToast(false), 2000);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Left 8 Columns: High-Fidelity Reaction Vessel + Periodic Table / Compound Quick-Add */}
      <div className="xl:col-span-8 space-y-6">
        {/* Reaction Vessel Canvas Card */}
        <div className="lab-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/35 flex items-center justify-center">
                <FlaskConical className="w-5 h-5 text-cyan-300" />
              </div>
              <div>
                <h2 className="text-base font-bold text-white leading-tight">
                  Interactive Reaction Vessel
                </h2>
                <p className="text-xs text-slate-400">
                  Drag inside glass to stir · Thermal, flame, gas evolution, precipitation &amp; shockwave physics
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenMLPredictor}
                className="lab-btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5"
              >
                <Brain className="w-3.5 h-3.5 text-fuchsia-400" />
                ML Forecast
              </button>
              <button
                type="button"
                onClick={onOpenWebXR}
                className="lab-btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5"
              >
                <Glasses className="w-3.5 h-3.5 text-cyan-400" />
                VR / AR Lab
              </button>
            </div>
          </div>

          <VisualizationCanvas
            engine={visualizationEngine}
            temperature={temperature}
            pressure={pressure}
            volume={volume}
            atmosphere={atmosphere}
            phase={currentPhase}
            particleCount={particleCount}
            soundEnabled={soundEnabled}
            onToggleSound={onToggleSound}
            height={440}
          />
        </div>

        {/* Reactant Source Tabs: Periodic Table / 64+ Compounds / Saved Experiments */}
        <div className="lab-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSourceTab('periodic')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
                  sourceTab === 'periodic'
                    ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Atom className="w-3.5 h-3.5" />
                Periodic Table (118)
              </button>
              <button
                type="button"
                onClick={() => setSourceTab('compounds')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
                  sourceTab === 'compounds'
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-200'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Add Compounds ({compounds.length})
              </button>
              <button
                type="button"
                onClick={() => setSourceTab('saved')}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors flex items-center gap-1.5 ${
                  sourceTab === 'saved'
                    ? 'bg-violet-500/20 border-violet-400/60 text-violet-200'
                    : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                Saved Lab Runs ({savedExperiments.length})
              </button>
            </div>
          </div>

          {sourceTab === 'periodic' && (
            <PeriodicTable
              elements={elements}
              onElementSelect={onToggleElement}
              selectedElements={selectedElementIds}
              onInspectQuantum={onInspectQuantumElement}
            />
          )}

          {sourceTab === 'compounds' && (
            <div className="space-y-3">
              <div className="relative max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={compoundQuery}
                  onChange={(e) => setCompoundQuery(e.target.value)}
                  placeholder="Search H2O, HCl, NaOH, Fe2O3, AgNO3, CH4, Ethanol..."
                  className="w-full lab-input pl-9 py-2 text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
                {filteredQuickCompounds.map((cmp) => (
                  <button
                    key={cmp.id}
                    type="button"
                    onClick={() => onAddCompound(cmp)}
                    className="lab-card-inner p-3 text-left hover:border-emerald-400/50 hover:bg-slate-900/90 transition-all flex items-center justify-between gap-2 group"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-white/25 flex-shrink-0"
                          style={{ backgroundColor: cmp.color }}
                        />
                        <span className="text-xs font-semibold text-white truncate">{cmp.name}</span>
                      </div>
                      <div className="text-[11px] font-mono text-emerald-300 mt-0.5">
                        {cmp.formula} · {cmp.category}
                      </div>
                    </div>
                    <Plus className="w-4 h-4 text-slate-500 group-hover:text-emerald-300 flex-shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {sourceTab === 'saved' && (
            <div className="space-y-3">
              {savedExperiments.length === 0 ? (
                <div className="text-center py-10 text-slate-400 text-xs">
                  No saved experiments yet. Run a reaction and click &quot;Save Run&quot; in the vessel panel.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[380px] overflow-y-auto pr-1">
                  {savedExperiments.map((exp) => (
                    <div key={exp.id} className="lab-card-inner p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-white truncate">{exp.title}</h4>
                          <div className="text-[11px] font-mono text-slate-400">
                            {exp.temperature.toFixed(0)} K · {exp.pressure} atm · {exp.atmosphere}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteExperiment(exp.id)}
                          aria-label="Delete saved experiment"
                          className="text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onLoadExperiment(exp)}
                        className="w-full lab-btn-secondary py-1.5 text-xs"
                      >
                        Restore Experiment
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right 4 Columns: Vessel Contents, Action Controls, Reaction Analysis, Parameters & Recipes */}
      <div className="xl:col-span-4 space-y-5">
        {/* Active Vessel Mixture Card */}
        <div className="lab-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Vessel Mixture</h3>
              <p className="text-xs text-slate-400">
                Mix elements &amp; compounds ({selectedComponents.length} loaded)
              </p>
            </div>
            {selectedComponents.length > 0 && (
              <button
                type="button"
                onClick={onResetLab}
                className="text-xs text-slate-400 hover:text-rose-300 flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>

          {selectedComponents.length === 0 ? (
            <div className="lab-card-inner p-6 text-center space-y-1.5">
              <p className="text-xs text-slate-300 font-medium">Reaction vessel is empty</p>
              <p className="text-[11px] text-slate-500">
                Click elements in the Periodic Table, add Compounds, or load a Recipe below.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
              {selectedComponents.map((comp, idx) => {
                const isEl = Boolean(comp.element);
                const symbolOrFormula = comp.element ? comp.element.symbol : comp.compound?.formula ?? '?';
                const label = comp.element ? comp.element.name : comp.compound?.name ?? 'Species';
                return (
                  <div key={`${symbolOrFormula}-${idx}`} className="lab-card-inner p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`px-2 py-0.5 rounded-md font-mono text-xs font-extrabold ${
                            isEl
                              ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-500/35'
                              : 'bg-emerald-500/15 text-emerald-200 border border-emerald-500/35'
                          }`}
                        >
                          {symbolOrFormula}
                        </span>
                        <span className="text-xs font-semibold text-white truncate">{label}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveComponent(idx)}
                        className="text-slate-500 hover:text-rose-400 text-xs"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0.01}
                        step={0.5}
                        value={Number(comp.mass.toFixed(3))}
                        onChange={(e) => {
                          const v = parseFloat(e.target.value);
                          if (!Number.isNaN(v) && v > 0) onUpdateComponentMass(idx, v);
                        }}
                        className="w-24 lab-input py-1 px-2 text-xs font-mono"
                      />
                      <span className="text-[11px] text-slate-400">g</span>
                      <span className="ml-auto text-[11px] font-mono text-cyan-300">
                        {comp.moles.toFixed(4)} mol
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Inline ML Pre-Reaction Forecast Strip */}
          {inlineML && (
            <div className="rounded-xl bg-fuchsia-950/25 border border-fuchsia-500/30 px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
              <div className="min-w-0">
                <span className="text-fuchsia-300 font-semibold">ML Forecast: </span>
                <span className="text-slate-200 truncate">{inlineML.predictedClass}</span>
              </div>
              <span className="font-mono text-emerald-300 flex-shrink-0">
                ~{inlineML.estimatedYieldPct.toFixed(0)}% yield
              </span>
            </div>
          )}

          {/* Primary Simulation Actions */}
          <div className="flex gap-2.5">
            <button
              type="button"
              onClick={onRunSimulation}
              disabled={selectedComponents.length === 0 || isSimulating}
              className="flex-1 lab-btn-primary py-3 px-4 text-sm flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4" />
              {isSimulating ? 'Reacting...' : 'Trigger Reaction'}
            </button>
            <button
              type="button"
              onClick={onResetLab}
              title="Reset Laboratory"
              className="lab-btn-secondary px-3.5 py-3"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>

          {/* Save Experiment Quick Bar */}
          {selectedComponents.length > 0 && (
            <div className="flex gap-2 pt-2 border-t border-slate-800">
              <input
                type="text"
                value={expTitle}
                onChange={(e) => setExpTitle(e.target.value)}
                placeholder="Experiment label (optional)..."
                className="flex-1 lab-input py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={handleSave}
                className="lab-btn-secondary px-3 py-1.5 text-xs flex items-center gap-1.5"
              >
                {saveToast ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    Saved
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5 text-cyan-400" />
                    Save Run
                  </>
                )}
              </button>
            </div>
          )}
        </div>

        {/* Safety Warnings */}
        {results && results.hazards.length > 0 && (
          <div className="rounded-2xl bg-rose-950/35 border border-rose-500/45 p-4 space-y-2">
            <div className="flex items-center gap-2 text-rose-300 font-bold text-xs uppercase tracking-wider">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              Safety &amp; Hazard Advisories
            </div>
            <ul className="space-y-1 text-xs text-rose-200 list-disc pl-4">
              {results.hazards.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Live Reaction Analysis Card */}
        {results && (
          <div className="lab-card p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                  {results.reactionType}
                </div>
                <h3 className="text-sm font-mono font-bold text-white mt-0.5 break-words">
                  {results.balancedEquation}
                </h3>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold border flex-shrink-0 ${
                  results.spontaneous
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                }`}
              >
                {results.spontaneous ? 'Spontaneous' : 'Non-Spontaneous'}
              </span>
            </div>

            {/* Thermodynamic KPIs */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="lab-card-inner p-2.5">
                <div className="text-[10px] text-slate-400">Enthalpy (ΔH)</div>
                <div
                  className={`font-mono font-bold text-sm ${
                    results.energy_change < 0 ? 'text-cyan-300' : 'text-rose-300'
                  }`}
                >
                  {results.energy_change > 0 ? '+' : ''}
                  {results.energy_change.toFixed(1)} kJ/mol
                </div>
              </div>
              <div className="lab-card-inner p-2.5">
                <div className="text-[10px] text-slate-400">Gibbs Free Energy (ΔG)</div>
                <div className="font-mono font-bold text-sm text-emerald-300">
                  {results.gibbs_free_energy > 0 ? '+' : ''}
                  {results.gibbs_free_energy.toFixed(1)} kJ/mol
                </div>
              </div>
              <div className="lab-card-inner p-2.5">
                <div className="text-[10px] text-slate-400">Entropy (ΔS) / Ea</div>
                <div className="font-mono font-semibold text-slate-200">
                  {results.entropy_change.toFixed(1)} J/K · {results.activation_energy.toFixed(0)} kJ
                </div>
              </div>
              <div className="lab-card-inner p-2.5">
                <div className="text-[10px] text-slate-400">Temp Shift (ΔT) / k</div>
                <div className="font-mono font-semibold text-orange-300">
                  {results.temperature_change >= 0 ? '+' : ''}
                  {results.temperature_change.toFixed(1)} K · {results.rate_constant.toExponential(1)}
                </div>
              </div>
            </div>

            {/* Products Formed */}
            {results.products.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-400">Products Formed</div>
                {results.products.map((p, idx) => (
                  <div
                    key={idx}
                    className="lab-card-inner px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-mono font-bold text-white">
                        {p.formula}{' '}
                        <span className="font-sans font-normal text-slate-300">— {p.name}</span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {p.mass.toFixed(2)} g · {p.moles.toFixed(3)} mol · {p.phase}
                      </div>
                    </div>
                    <span
                      className="w-6 h-6 rounded-lg border border-white/25 flex-shrink-0"
                      style={{ backgroundColor: p.color }}
                    />
                  </div>
                ))}
              </div>
            )}

            {/* Phase Transitions & Scientific Notes */}
            {results.phase_transitions.length > 0 && (
              <div className="text-xs space-y-1">
                <div className="text-[11px] font-semibold text-slate-400">Phase Transitions</div>
                {results.phase_transitions.map((pt, i) => (
                  <div key={i} className="font-mono text-cyan-300 text-[11px]">
                    {pt.substance}: {pt.from} → {pt.to}
                  </div>
                ))}
              </div>
            )}

            {results.notes.length > 0 && (
              <ul className="space-y-1 text-xs text-slate-300 border-t border-slate-800 pt-2.5">
                {results.notes.map((note, i) => (
                  <li key={i} className="leading-relaxed">
                    • {note}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Environmental Parameter Controls */}
        <ParameterControls
          temperature={temperature}
          pressure={pressure}
          volume={volume}
          atmosphere={atmosphere}
          onTemperatureChange={onTemperatureChange}
          onPressureChange={onPressureChange}
          onVolumeChange={onVolumeChange}
          onAtmosphereChange={onAtmosphereChange}
        />

        {/* Classic Reaction Recipes */}
        <RecipesBook recipes={recipes} onLoadRecipe={onLoadRecipe} />
      </div>
    </div>
  );
}
