import { useMemo, useState } from 'react';
import {
  Brain,
  Sparkles,
  Plus,
  X,
  FlaskConical,
  Gauge,
  Thermometer,
  CheckCircle2,
  BarChart3,
} from 'lucide-react';
import type { Compound3D, Element, MixtureComponentState } from '../types/chemistry';
import { mlReactionPredictor } from '../lib/mlReactionPredictor';

interface MLPredictorPanelProps {
  elements: Element[];
  compounds: Compound3D[];
  currentVesselComponents: MixtureComponentState[];
  currentTemperature: number;
  currentPressure: number;
  onApplyConditionsToLab?: (temp: number, pressure: number) => void;
}

const CATALYSTS = ['', 'Pt', 'Pd/C', 'H2SO4', 'Fe', 'MnO2', 'AlCl3', 'Ni'];

export function MLPredictorPanel({
  elements,
  compounds,
  currentVesselComponents,
  currentTemperature,
  currentPressure,
  onApplyConditionsToLab,
}: MLPredictorPanelProps) {
  const [selectedReactants, setSelectedReactants] = useState<Array<Element | Compound3D>>(() => {
    const initial: Array<Element | Compound3D> = [];
    for (const c of currentVesselComponents) {
      if (c.element) initial.push(c.element);
      else if (c.compound) initial.push(c.compound);
    }
    if (initial.length > 0) return initial;
    const na = elements.find((e) => e.symbol === 'Na');
    const h2o = compounds.find((c) => c.formula === 'H2O');
    return [na, h2o].filter((x): x is Element | Compound3D => Boolean(x));
  });

  const [temperature, setTemperature] = useState(currentTemperature || 298.15);
  const [pressure, setPressure] = useState(currentPressure || 1.0);
  const [catalyst, setCatalyst] = useState('');
  const [pickerType, setPickerType] = useState<'element' | 'compound'>('compound');
  const [pickerValue, setPickerValue] = useState(compounds[0]?.id ?? '');
  const [feedbackSaved, setFeedbackSaved] = useState(false);

  const prediction = useMemo(() => {
    return mlReactionPredictor.predictReaction(selectedReactants, {
      temperature,
      pressure,
      catalyst: catalyst || undefined,
    });
  }, [selectedReactants, temperature, pressure, catalyst]);

  const syncFromVessel = () => {
    const fromVessel: Array<Element | Compound3D> = [];
    for (const c of currentVesselComponents) {
      if (c.element) fromVessel.push(c.element);
      else if (c.compound) fromVessel.push(c.compound);
    }
    if (fromVessel.length > 0) {
      setSelectedReactants(fromVessel);
    }
    setTemperature(currentTemperature);
    setPressure(currentPressure);
    setFeedbackSaved(false);
  };

  const handleAddReactant = () => {
    if (pickerType === 'element') {
      const el = elements.find((e) => String(e.id) === pickerValue) ?? elements[0];
      if (el && !selectedReactants.some((r) => 'symbol' in r && r.id === el.id)) {
        setSelectedReactants((prev) => [...prev, el]);
        setFeedbackSaved(false);
      }
    } else {
      const cmp = compounds.find((c) => c.id === pickerValue) ?? compounds[0];
      if (cmp && !selectedReactants.some((r) => 'formula' in r && r.id === cmp.id)) {
        setSelectedReactants((prev) => [...prev, cmp]);
        setFeedbackSaved(false);
      }
    }
  };

  const removeReactant = (idx: number) => {
    setSelectedReactants((prev) => prev.filter((_, i) => i !== idx));
    setFeedbackSaved(false);
  };

  const loadPresetPair = (items: Array<{ type: 'el' | 'cmp'; key: string }>, tempK = 298.15) => {
    const list: Array<Element | Compound3D> = [];
    for (const item of items) {
      if (item.type === 'el') {
        const el = elements.find((e) => e.symbol === item.key);
        if (el) list.push(el);
      } else {
        const cmp = compounds.find((c) => c.formula === item.key);
        if (cmp) list.push(cmp);
      }
    }
    setSelectedReactants(list);
    setTemperature(tempK);
    setFeedbackSaved(false);
  };

  const handleCalibrate = () => {
    const sig = selectedReactants
      .map((r) => ('symbol' in r ? r.symbol : r.formula))
      .sort()
      .join('+');
    mlReactionPredictor.recordFeedback(
      sig,
      prediction.predictedClass,
      prediction.estimatedYieldPct,
      prediction.estimatedYieldPct
    );
    setFeedbackSaved(true);
  };

  const maxAbsWeight = useMemo(() => {
    const vals = prediction.featureWeights.map((fw) => Math.abs(fw.contribution));
    return Math.max(0.25, ...vals);
  }, [prediction.featureWeights]);

  const rateColor =
    prediction.rateTier === 'instantaneous' || prediction.rateTier === 'fast'
      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
      : prediction.rateTier === 'moderate'
      ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
      : 'bg-amber-500/15 border-amber-500/40 text-amber-300';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="lab-card p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-fuchsia-500/15 border border-fuchsia-500/35 flex items-center justify-center">
            <Brain className="w-5 h-5 text-fuchsia-300" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">ML Reaction Predictor &amp; Explainability</h2>
            <p className="text-xs text-slate-400">
              Physicochemical descriptor model (ΔEN, ΔE°, IE₁, functional groups, Arrhenius kinetics &amp; SHAP weights)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={syncFromVessel}
          disabled={currentVesselComponents.length === 0}
          className="lab-btn-secondary px-3.5 py-2 text-xs flex items-center gap-1.5"
        >
          <FlaskConical className="w-3.5 h-3.5 text-cyan-400" />
          Import Vessel Reactants ({currentVesselComponents.length})
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Input Builder */}
        <div className="xl:col-span-5 lab-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Reactants &amp; Conditions</h3>
            <span className="text-[11px] font-mono text-slate-400">
              {selectedReactants.length} species
            </span>
          </div>

          {/* Quick Chemistry Presets */}
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => loadPresetPair([{ type: 'el', key: 'Na' }, { type: 'cmp', key: 'H2O' }], 298)}
              className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300"
            >
              Na + H₂O
            </button>
            <button
              type="button"
              onClick={() => loadPresetPair([{ type: 'cmp', key: 'HCl' }, { type: 'cmp', key: 'NaOH' }], 298)}
              className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300"
            >
              HCl + NaOH
            </button>
            <button
              type="button"
              onClick={() => loadPresetPair([{ type: 'cmp', key: 'CH4' }, { type: 'el', key: 'O' }], 850)}
              className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300"
            >
              CH₄ + O₂
            </button>
            <button
              type="button"
              onClick={() => loadPresetPair([{ type: 'cmp', key: 'CH3COOH' }, { type: 'cmp', key: 'C2H5OH' }], 350)}
              className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300"
            >
              Esterification
            </button>
            <button
              type="button"
              onClick={() => loadPresetPair([{ type: 'el', key: 'Al' }, { type: 'cmp', key: 'Fe2O3' }], 1200)}
              className="px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-300"
            >
              Thermite
            </button>
          </div>

          {/* Add Species Selector */}
          <div className="lab-card-inner p-3 space-y-2.5">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setPickerType('compound');
                  setPickerValue(compounds[0]?.id ?? '');
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
                  pickerType === 'compound' ? 'bg-cyan-600 text-white' : 'bg-slate-900 text-slate-400'
                }`}
              >
                Compound
              </button>
              <button
                type="button"
                onClick={() => {
                  setPickerType('element');
                  setPickerValue(String(elements[10]?.id ?? elements[0]?.id ?? 1));
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-semibold ${
                  pickerType === 'element' ? 'bg-cyan-600 text-white' : 'bg-slate-900 text-slate-400'
                }`}
              >
                Element
              </button>
            </div>
            <div className="flex gap-2">
              <select
                value={pickerValue}
                onChange={(e) => setPickerValue(e.target.value)}
                className="flex-1 lab-input py-1.5 text-xs"
              >
                {pickerType === 'compound'
                  ? compounds.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.formula})
                      </option>
                    ))
                  : elements.map((el) => (
                      <option key={el.id} value={String(el.id)}>
                        {el.id}. {el.symbol} — {el.name}
                      </option>
                    ))}
              </select>
              <button
                type="button"
                onClick={handleAddReactant}
                className="lab-btn-primary px-3 py-1.5 text-xs flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
          </div>

          {/* Active Reactant Chips */}
          <div className="flex flex-wrap gap-2 min-h-[44px] lab-card-inner p-3">
            {selectedReactants.length === 0 ? (
              <span className="text-xs text-slate-500">Add 1 or more reactants to run inference...</span>
            ) : (
              selectedReactants.map((r, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white"
                >
                  <span className="font-mono font-bold text-cyan-300">
                    {'symbol' in r ? r.symbol : r.formula}
                  </span>
                  <span className="text-slate-300">{r.name}</span>
                  <button
                    type="button"
                    onClick={() => removeReactant(idx)}
                    className="text-slate-400 hover:text-rose-400"
                    aria-label={`Remove ${r.name}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))
            )}
          </div>

          {/* Condition Sliders */}
          <div className="space-y-3 text-xs">
            <div className="lab-card-inner p-3">
              <div className="flex justify-between mb-1">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <Thermometer className="w-3.5 h-3.5 text-orange-400" />
                  Temperature
                </span>
                <span className="font-mono font-bold text-orange-300">
                  {temperature.toFixed(0)} K ({(temperature - 273.15).toFixed(0)} °C)
                </span>
              </div>
              <input
                type="range"
                min={200}
                max={2000}
                step={10}
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                className="w-full accent-orange-400"
              />
            </div>

            <div className="lab-card-inner p-3">
              <div className="flex justify-between mb-1">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-sky-400" />
                  Pressure
                </span>
                <span className="font-mono font-bold text-sky-300">{pressure.toFixed(1)} atm</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={50}
                step={0.5}
                value={pressure}
                onChange={(e) => setPressure(parseFloat(e.target.value))}
                className="w-full accent-sky-400"
              />
            </div>

            <div className="lab-card-inner p-3">
              <label className="text-slate-300 block mb-1.5">Catalyst (Lowers Ea)</label>
              <select
                value={catalyst}
                onChange={(e) => setCatalyst(e.target.value)}
                className="w-full lab-input py-1.5 text-xs"
              >
                {CATALYSTS.map((cat) => (
                  <option key={cat || 'none'} value={cat}>
                    {cat ? `${cat} Catalyst` : 'Uncatalyzed (None)'}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Suggested Optimal Conditions */}
          <div className="rounded-xl bg-cyan-950/35 border border-cyan-500/30 p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Model-Suggested Optimal Conditions
              </span>
              {onApplyConditionsToLab && (
                <button
                  type="button"
                  onClick={() =>
                    onApplyConditionsToLab(
                      prediction.suggestedConditions.temperature,
                      prediction.suggestedConditions.pressure
                    )
                  }
                  className="text-[11px] font-semibold text-cyan-200 hover:underline"
                >
                  Apply to Lab →
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-[11px] text-slate-200">
              <div>T_opt: {prediction.suggestedConditions.temperature} K</div>
              <div>P_opt: {prediction.suggestedConditions.pressure} atm</div>
              {prediction.suggestedConditions.catalyst && (
                <div>Catalyst: {prediction.suggestedConditions.catalyst}</div>
              )}
              {prediction.suggestedConditions.solvent && (
                <div>Solvent: {prediction.suggestedConditions.solvent}</div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Predictions, Spontaneity, Products & SHAP Feature Attribution */}
        <div className="xl:col-span-7 space-y-5">
          {/* Primary Prediction Hero Cards */}
          <div className="lab-card p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-fuchsia-300">
                  Predicted Reaction Pathway
                </div>
                <h3 className="text-2xl font-extrabold text-white mt-0.5">
                  {prediction.predictedClass}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-bold border capitalize ${rateColor}`}>
                  Rate: {prediction.rateTier}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-mono font-bold bg-fuchsia-500/15 border border-fuchsia-500/35 text-fuchsia-200">
                  Conf: {(prediction.confidence * 100).toFixed(0)}%
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="lab-card-inner p-3.5">
                <div className="text-[10px] uppercase text-slate-400">Spontaneity Prob.</div>
                <div className="text-2xl font-mono font-bold text-emerald-300 mt-0.5">
                  {(prediction.spontaneityProbability * 100).toFixed(0)}%
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 mt-2 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-rose-500 via-amber-400 to-emerald-400"
                    style={{ width: `${Math.round(prediction.spontaneityProbability * 100)}%` }}
                  />
                </div>
              </div>

              <div className="lab-card-inner p-3.5">
                <div className="text-[10px] uppercase text-slate-400">Estimated Yield</div>
                <div className="text-2xl font-mono font-bold text-cyan-300 mt-0.5">
                  {prediction.estimatedYieldPct.toFixed(0)}%
                </div>
                <div className="h-1.5 rounded-full bg-slate-800 mt-2 overflow-hidden">
                  <div
                    className="h-full bg-cyan-400"
                    style={{ width: `${Math.min(100, Math.round(prediction.estimatedYieldPct))}%` }}
                  />
                </div>
              </div>

              <div className="lab-card-inner p-3.5">
                <div className="text-[10px] uppercase text-slate-400">Activation Barrier Ea</div>
                <div className="text-2xl font-mono font-bold text-amber-300 mt-0.5">
                  {prediction.activationEnergyKJ.toFixed(0)} <span className="text-xs">kJ/mol</span>
                </div>
                <div className="text-[10px] text-slate-400 mt-1">Arrhenius kinetic barrier</div>
              </div>
            </div>

            {/* Predicted Products */}
            {prediction.predictedProducts.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-300">Predicted Major Products</div>
                <div className="flex flex-wrap gap-2">
                  {prediction.predictedProducts.map((prod, idx) => (
                    <div
                      key={idx}
                      className="lab-card-inner px-3 py-2 flex items-center gap-2.5 text-xs"
                    >
                      <span className="font-mono font-bold text-cyan-300 text-sm">{prod.formula}</span>
                      <span className="text-slate-300">{prod.name}</span>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                        {(prod.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Class Probabilities & SHAP Feature Weights */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Softmax Class Probabilities */}
            <div className="lab-card p-4 space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-cyan-400" />
                Reaction Class Probabilities
              </h4>
              <div className="space-y-2.5">
                {prediction.classProbabilities.slice(0, 6).map((cp) => (
                  <div key={cp.reactionClass} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-200 truncate">{cp.reactionClass}</span>
                      <span className="font-mono text-cyan-300 font-semibold">
                        {(cp.probability * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-500 to-violet-500 rounded-full"
                        style={{ width: `${Math.max(2, cp.probability * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* SHAP-Style Explainability Weights */}
            <div className="lab-card p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Explainable Feature Weights (SHAP)
                </h4>
                <button
                  type="button"
                  onClick={handleCalibrate}
                  className="text-[11px] text-emerald-300 hover:underline flex items-center gap-1"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {feedbackSaved ? 'Calibrated' : 'Log Feedback'}
                </button>
              </div>
              <div className="space-y-2.5">
                {prediction.featureWeights.map((fw, idx) => {
                  const pct = Math.min(100, (Math.abs(fw.contribution) / maxAbsWeight) * 100);
                  const positive = fw.contribution >= 0;
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className="font-medium text-slate-200">{fw.feature}</span>
                        <span
                          className={`font-mono font-bold ${
                            positive ? 'text-emerald-300' : 'text-rose-300'
                          }`}
                        >
                          {positive ? '+' : ''}
                          {fw.contribution.toFixed(2)}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            positive ? 'bg-emerald-400' : 'bg-rose-400'
                          }`}
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                      <p className="text-[10px] text-slate-400">{fw.explanation}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
