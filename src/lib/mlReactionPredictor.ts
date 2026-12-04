import { Compound3D, Element, MLFeatureWeight, MLReactionPrediction } from '../types/chemistry';
import { STANDARD_HALF_CELLS } from './pHEngine';

const LS_ML_FEEDBACK_KEY = 'qcl_ml_feedback_v1';

interface FeedbackRecord {
  signature: string;
  reactionClass: string;
  yieldDelta: number;
}

function softmax(logits: Record<string, number>): Array<{ reactionClass: string; probability: number }> {
  const entries = Object.entries(logits);
  const maxLogit = Math.max(...entries.map(([, v]) => v));
  const exps = entries.map(([k, v]) => ({ k, e: Math.exp(v - maxLogit) }));
  const sum = exps.reduce((s, item) => s + item.e, 0);
  return exps
    .map(({ k, e }) => ({ reactionClass: k, probability: Number((e / sum).toFixed(4)) }))
    .sort((a, b) => b.probability - a.probability);
}

function sigmoid(x: number): number {
  return 1 / (1 + Math.exp(-Math.max(-20, Math.min(20, x))));
}

export class MLReactionPredictor {
  private loadFeedback(): FeedbackRecord[] {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return [];
      const raw = window.localStorage.getItem(LS_ML_FEEDBACK_KEY);
      return raw ? (JSON.parse(raw) as FeedbackRecord[]) : [];
    } catch {
      return [];
    }
  }

  recordFeedback(signature: string, reactionClass: string, observedYieldPct: number, predictedYieldPct: number): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      const existing = this.loadFeedback();
      const updated = [
        { signature, reactionClass, yieldDelta: (observedYieldPct - predictedYieldPct) * 0.25 },
        ...existing.filter((f) => f.signature !== signature),
      ].slice(0, 40);
      window.localStorage.setItem(LS_ML_FEEDBACK_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  }

  predictReaction(
    reactants: Array<Element | Compound3D>,
    conditions: { temperature: number; pressure: number; catalyst?: string }
  ): MLReactionPrediction {
    const elements = reactants.filter((r): r is Element => 'symbol' in r);
    const compounds = reactants.filter((r): r is Compound3D => 'formula' in r);

    const groups = new Set<string>();
    const symbols = new Set<string>();
    for (const el of elements) symbols.add(el.symbol);
    for (const c of compounds) {
      c.functional_groups.forEach((g) => groups.add(g));
      const syms = c.formula.match(/[A-Z][a-z]?/g) ?? [];
      syms.forEach((s) => symbols.add(s));
    }

    // --- 1. Extract Physicochemical Feature Vector ---
    const ens = elements.map((e) => e.electronegativity).filter((v): v is number => v !== null);
    const deltaEN = ens.length >= 2 ? Math.max(...ens) - Math.min(...ens) : groups.has('halide') || groups.has('acid') ? 1.5 : 0.4;
    const meanIE = elements.length > 0
      ? elements.reduce((s, e) => s + e.ionization_energy, 0) / elements.length
      : 1050;
    const hasNobleGas = elements.some((e) => e.group_number === 18);
    const hasAlkali = elements.some((e) => e.group_number === 1 && e.id > 1);
    const hasOxygen = symbols.has('O');
    const hasCarbon = symbols.has('C');
    const hasHydrogen = symbols.has('H');
    const hasAcid = groups.has('acid') || groups.has('carboxylic_acid');
    const hasBase = groups.has('base') || groups.has('amine') || compounds.some((c) => c.pkb !== undefined);
    const hasAlcohol = groups.has('alcohol') || groups.has('hydroxyl');
    const hasAlkeneOrAlkyne = groups.has('alkene') || groups.has('alkyne');
    const hasAromatic = groups.has('aromatic');
    const hasHalide = groups.has('halide') || elements.some((e) => e.group_number === 17);
    const saltCount = compounds.filter((c) => c.category === 'Salt' || c.functional_groups.includes('salt')).length;

    // Redox potential gap ΔE° from half-cell lookup
    const redoxPotentials = [...symbols]
      .map((sym) => STANDARD_HALF_CELLS.find((h) => h.elementSymbol === sym)?.standardPotentialV)
      .filter((v): v is number => v !== undefined);
    const deltaE0 = redoxPotentials.length >= 2 ? Math.max(...redoxPotentials) - Math.min(...redoxPotentials) : hasAlkali ? 2.5 : 0.3;

    const tempNorm = (conditions.temperature - 298.15) / 500; // 0 at STP, 1 at ~800 K
    const pressureLog = Math.log10(Math.max(0.1, conditions.pressure));
    const catalystBoost = conditions.catalyst && conditions.catalyst !== 'none' ? 1.0 : 0.0;

    const pkas = compounds.map((c) => c.pka).filter((v): v is number => v !== undefined);
    const pkaDrive = hasAcid && hasBase ? Math.max(4, 14 - (pkas[0] ?? 4.76)) : 0;

    // --- 2. Multi-class Linear + Interaction Logit Model ---
    const logits: Record<string, number> = {
      'Ionic / Binary Synthesis':
        -0.4 + deltaEN * 1.45 + (hasAlkali ? 1.2 : 0) + (hasHalide && elements.length >= 2 ? 1.1 : 0) - (hasNobleGas ? 5.0 : 0),
      'Combustion / Oxidation':
        -0.8 + (hasOxygen ? 1.6 : -2.0) + (hasCarbon && hasHydrogen ? 1.3 : 0) + tempNorm * 1.35 + (elements.length >= 1 && hasOxygen ? 0.8 : 0),
      'Acid-Base Neutralization':
        -1.5 + (hasAcid && hasBase ? 3.8 : 0) + pkaDrive * 0.25,
      'Redox / Displacement':
        -0.6 + deltaE0 * 0.95 + (elements.length >= 1 && compounds.length >= 1 ? 1.4 : 0) - (hasNobleGas ? 4.0 : 0),
      'Precipitation / Metathesis':
        -1.6 + (saltCount >= 2 ? 3.6 : 0) + (compounds.some((c) => c.formula === 'AgNO3') ? 1.4 : 0),
      'Organic Addition / Substitution':
        -1.2 + (hasAlkeneOrAlkyne ? 2.1 : 0) + (hasAromatic ? 1.6 : 0) + (hasHalide && compounds.length >= 1 ? 1.1 : 0) + catalystBoost * 0.8,
      'Esterification / Condensation':
        -1.8 + (hasAlcohol && groups.has('carboxylic_acid') ? 4.2 : 0) + tempNorm * 0.5 + catalystBoost * 0.7,
      'No Reaction (Inert)':
        -0.3 + (hasNobleGas ? 5.5 : 0) + (reactants.length < 2 ? 3.8 : 0) - deltaEN * 0.7 - deltaE0 * 0.45 - Math.max(0, tempNorm) * 0.6,
    };

    const classProbabilities = softmax(logits);
    const topClass = classProbabilities[0];

    // --- 3. Activation Energy, Spontaneity, Yield & Kinetics ---
    const baseEa = topClass.reactionClass === 'Acid-Base Neutralization' || topClass.reactionClass === 'Precipitation / Metathesis'
      ? 12
      : topClass.reactionClass === 'No Reaction (Inert)'
      ? 240
      : Math.max(18, Math.round(115 - deltaEN * 26 - deltaE0 * 14 - catalystBoost * 24));

    const thermalRatio = (8.314 * Math.max(50, conditions.temperature)) / (baseEa * 1000);
    const spontaneityLogit =
      (topClass.reactionClass === 'No Reaction (Inert)' ? -3.0 : 0.4) +
      deltaEN * 0.95 +
      deltaE0 * 0.75 +
      pkaDrive * 0.35 +
      tempNorm * 0.6 +
      catalystBoost * 0.45 -
      (hasNobleGas ? 5.0 : 0);

    const spontaneityProbability = Number(sigmoid(spontaneityLogit).toFixed(3));

    const rawYield = topClass.reactionClass === 'No Reaction (Inert)'
      ? 2
      : Math.min(99, Math.max(8, Math.round(spontaneityProbability * 82 + catalystBoost * 10 + Math.min(12, pressureLog * 6) + Math.min(10, thermalRatio * 45))));

    // Apply user feedback adjustment if recorded
    const signature = [...symbols].sort().join('+') + '|' + compounds.map((c) => c.formula).sort().join('+');
    const fb = this.loadFeedback().find((r) => r.signature === signature);
    const estimatedYieldPct = Math.min(99, Math.max(1, Math.round(rawYield + (fb?.yieldDelta ?? 0))));

    const rateScore = thermalRatio * 100 + (catalystBoost ? 18 : 0) - baseEa * 0.35;
    const rateTier: MLReactionPrediction['rateTier'] =
      topClass.reactionClass === 'No Reaction (Inert)'
        ? 'negligible'
        : baseEa < 20 || rateScore > 30
        ? 'instantaneous'
        : rateScore > 8
        ? 'fast'
        : rateScore > -15
        ? 'moderate'
        : 'slow';

    // --- 4. Explainable Per-Feature Attribution Weights ---
    const featureWeights: MLFeatureWeight[] = [
      {
        feature: 'Electronegativity Gap (Δχ)',
        value: Number(deltaEN.toFixed(2)),
        contribution: Number(((deltaEN - 0.8) * 0.42).toFixed(2)),
        explanation: deltaEN > 1.7 ? 'Large Δχ strongly favors ionic electron transfer' : 'Moderate/low Δχ favors covalent sharing',
      },
      {
        feature: 'Redox Potential Gap (ΔE°)',
        value: Number(deltaE0.toFixed(2)),
        contribution: Number(((deltaE0 - 0.4) * 0.38).toFixed(2)),
        explanation: deltaE0 > 1.0 ? 'High cell potential drives spontaneous redox' : 'Mild redox driving force',
      },
      {
        feature: 'Thermal Activation (RT/Ea)',
        value: Number((thermalRatio * 100).toFixed(2)),
        contribution: Number((tempNorm * 0.35).toFixed(2)),
        explanation: conditions.temperature > 500 ? 'Elevated temperature accelerates collision energy' : 'Ambient kinetic energy regime',
      },
      {
        feature: 'Mean Ionization Energy',
        value: Math.round(meanIE),
        contribution: Number(((950 - meanIE) / 1400).toFixed(2)),
        explanation: meanIE < 700 ? 'Low IE metals readily donate valence electrons' : 'Higher IE holds valence electrons tightly',
      },
      {
        feature: 'Catalyst & Pressure Factor',
        value: Number((catalystBoost + Math.max(0, pressureLog)).toFixed(2)),
        contribution: Number((catalystBoost * 0.45 + pressureLog * 0.14).toFixed(2)),
        explanation: catalystBoost > 0 ? `Catalyst (${conditions.catalyst}) lowers Ea by ~24 kJ/mol` : 'Uncatalyzed pathway',
      },
      {
        feature: 'Acid-Base / Functional Match',
        value: Number((pkaDrive + (hasAlkeneOrAlkyne || hasAromatic ? 2 : 0)).toFixed(2)),
        contribution: Number(((pkaDrive * 0.12) + (hasAlcohol && groups.has('carboxylic_acid') ? 0.65 : 0)).toFixed(2)),
        explanation: hasAcid && hasBase ? 'Strong proton-transfer complementarity' : groups.size > 0 ? `Detected groups: ${[...groups].slice(0, 3).join(', ')}` : 'Elemental reactants',
      },
    ].sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution));

    // --- 5. Predicted Products & Optimal Conditions ---
    const predictedProducts = this.inferPredictedProducts(topClass.reactionClass, elements, compounds, topClass.probability);
    const suggestedConditions = this.suggestOptimalConditions(topClass.reactionClass, conditions.temperature, baseEa);

    return {
      predictedClass: topClass.reactionClass,
      classProbabilities,
      spontaneityProbability,
      estimatedYieldPct,
      rateTier,
      activationEnergyKJ: baseEa,
      suggestedConditions,
      featureWeights,
      predictedProducts,
      confidence: Number(Math.min(0.98, Math.max(0.35, topClass.probability * 0.9 + 0.1)).toFixed(3)),
    };
  }

  private inferPredictedProducts(
    reactionClass: string,
    elements: Element[],
    compounds: Compound3D[],
    baseConf: number
  ): Array<{ formula: string; name: string; confidence: number }> {
    const conf = Number(Math.min(0.97, Math.max(0.4, baseConf)).toFixed(2));
    if (reactionClass === 'No Reaction (Inert)') {
      return [{ formula: '—', name: 'Unreacted Starting Mixture', confidence: conf }];
    }
    if (reactionClass === 'Combustion / Oxidation') {
      const hasC = elements.some((e) => e.symbol === 'C') || compounds.some((c) => c.formula.includes('C'));
      const hasH = elements.some((e) => e.symbol === 'H') || compounds.some((c) => c.formula.includes('H'));
      const res: Array<{ formula: string; name: string; confidence: number }> = [];
      if (hasC) res.push({ formula: 'CO2', name: 'Carbon Dioxide', confidence: conf });
      if (hasH) res.push({ formula: 'H2O', name: 'Water Vapor', confidence: conf });
      if (res.length === 0 && elements.length > 0) {
        const m = elements.find((e) => e.symbol !== 'O') ?? elements[0];
        res.push({ formula: `${m.symbol}O`, name: `${m.name} Oxide`, confidence: conf });
      }
      return res;
    }
    if (reactionClass === 'Acid-Base Neutralization') {
      return [
        { formula: 'Salt(aq)', name: 'Neutralized Ionic Salt', confidence: conf },
        { formula: 'H2O', name: 'Water', confidence: Math.min(0.99, conf + 0.05) },
      ];
    }
    if (reactionClass === 'Esterification / Condensation') {
      return [
        { formula: 'RCOOR\'', name: 'Carboxylate Ester', confidence: conf },
        { formula: 'H2O', name: 'Condensation Water', confidence: conf },
      ];
    }
    if (reactionClass === 'Precipitation / Metathesis') {
      return [
        { formula: 'MX(s)↓', name: 'Insoluble Ionic Precipitate', confidence: conf },
        { formula: 'NY(aq)', name: 'Spectator Ion Salt', confidence: Number((conf * 0.92).toFixed(2)) },
      ];
    }
    if (elements.length >= 2) {
      const sorted = [...elements].sort((a, b) => (a.electronegativity ?? 1.5) - (b.electronegativity ?? 1.5));
      return [{
        formula: `${sorted[0].symbol}${sorted[sorted.length - 1].symbol}`,
        name: `${sorted[0].name} ${sorted[sorted.length - 1].name}ide`,
        confidence: conf,
      }];
    }
    return [{ formula: 'Product', name: `${reactionClass} Product`, confidence: conf }];
  }

  private suggestOptimalConditions(
    reactionClass: string,
    currentTempK: number,
    eaKJ: number
  ): MLReactionPrediction['suggestedConditions'] {
    switch (reactionClass) {
      case 'Esterification / Condensation':
        return { temperature: 355, pressure: 1.0, catalyst: 'Conc. H₂SO₄ (acid catalyst)', solvent: 'Reflux neat / Dean-Stark' };
      case 'Organic Addition / Substitution':
        return { temperature: 310, pressure: 1.0, catalyst: 'Pd/C or AlCl₃ (Lewis acid)', solvent: 'DMSO / CH₂Cl₂' };
      case 'Combustion / Oxidation':
        return { temperature: Math.max(700, currentTempK), pressure: 1.0, catalyst: 'Thermal ignition spark' };
      case 'Acid-Base Neutralization':
        return { temperature: 298.15, pressure: 1.0, solvent: 'Aqueous (H₂O)' };
      case 'Precipitation / Metathesis':
        return { temperature: 298.15, pressure: 1.0, solvent: 'Deionized H₂O' };
      default:
        return {
          temperature: Math.max(298.15, Math.round(260 + eaKJ * 3.2)),
          pressure: eaKJ > 110 ? 20.0 : 1.0,
          catalyst: eaKJ > 90 ? 'Pt / Fe surface catalyst' : undefined,
        };
    }
  }
}

export const mlReactionPredictor = new MLReactionPredictor();
