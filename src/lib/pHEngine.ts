import {
  AcidBaseProperties,
  BufferDesignResult,
  Compound3D,
  ElectrochemCellResult,
  HalfCellSpec,
  IndicatorName,
  TitrationPoint,
  TitrationSummary,
} from '../types/chemistry';

const KW = 1e-14;
const FARADAY = 96485.33212; // C/mol
const R_GAS = 8.314462618;   // J/(mol·K)

export const STANDARD_HALF_CELLS: HalfCellSpec[] = [
  {
    id: 'li', label: 'Li⁺ / Li', elementSymbol: 'Li', oxidizedSpecies: 'Li⁺(aq)', reducedSpecies: 'Li(s)',
    reductionHalfEquation: 'Li⁺ + e⁻ → Li(s)', standardPotentialV: -3.04, electrons: 1,
    electrodeColor: '#CBD5E1', solutionColor: '#E0F2FE', molarMass: 6.941,
  },
  {
    id: 'k', label: 'K⁺ / K', elementSymbol: 'K', oxidizedSpecies: 'K⁺(aq)', reducedSpecies: 'K(s)',
    reductionHalfEquation: 'K⁺ + e⁻ → K(s)', standardPotentialV: -2.93, electrons: 1,
    electrodeColor: '#D4D4D8', solutionColor: '#F3E8FF', molarMass: 39.098,
  },
  {
    id: 'na', label: 'Na⁺ / Na', elementSymbol: 'Na', oxidizedSpecies: 'Na⁺(aq)', reducedSpecies: 'Na(s)',
    reductionHalfEquation: 'Na⁺ + e⁻ → Na(s)', standardPotentialV: -2.71, electrons: 1,
    electrodeColor: '#E2E8F0', solutionColor: '#FEF9C3', molarMass: 22.99,
  },
  {
    id: 'mg', label: 'Mg²⁺ / Mg', elementSymbol: 'Mg', oxidizedSpecies: 'Mg²⁺(aq)', reducedSpecies: 'Mg(s)',
    reductionHalfEquation: 'Mg²⁺ + 2e⁻ → Mg(s)', standardPotentialV: -2.37, electrons: 2,
    electrodeColor: '#E5E7EB', solutionColor: '#E0F2FE', molarMass: 24.305,
  },
  {
    id: 'al', label: 'Al³⁺ / Al', elementSymbol: 'Al', oxidizedSpecies: 'Al³⁺(aq)', reducedSpecies: 'Al(s)',
    reductionHalfEquation: 'Al³⁺ + 3e⁻ → Al(s)', standardPotentialV: -1.66, electrons: 3,
    electrodeColor: '#CBD5E1', solutionColor: '#E0F2FE', molarMass: 26.982,
  },
  {
    id: 'zn', label: 'Zn²⁺ / Zn', elementSymbol: 'Zn', oxidizedSpecies: 'Zn²⁺(aq)', reducedSpecies: 'Zn(s)',
    reductionHalfEquation: 'Zn²⁺ + 2e⁻ → Zn(s)', standardPotentialV: -0.76, electrons: 2,
    electrodeColor: '#94A3B8', solutionColor: '#E0F2FE', molarMass: 65.38,
  },
  {
    id: 'cr', label: 'Cr³⁺ / Cr', elementSymbol: 'Cr', oxidizedSpecies: 'Cr³⁺(aq)', reducedSpecies: 'Cr(s)',
    reductionHalfEquation: 'Cr³⁺ + 3e⁻ → Cr(s)', standardPotentialV: -0.74, electrons: 3,
    electrodeColor: '#A1A1AA', solutionColor: '#86EFAC', molarMass: 51.996,
  },
  {
    id: 'fe', label: 'Fe²⁺ / Fe', elementSymbol: 'Fe', oxidizedSpecies: 'Fe²⁺(aq)', reducedSpecies: 'Fe(s)',
    reductionHalfEquation: 'Fe²⁺ + 2e⁻ → Fe(s)', standardPotentialV: -0.44, electrons: 2,
    electrodeColor: '#71717A', solutionColor: '#BBF7D0', molarMass: 55.845,
  },
  {
    id: 'ni', label: 'Ni²⁺ / Ni', elementSymbol: 'Ni', oxidizedSpecies: 'Ni²⁺(aq)', reducedSpecies: 'Ni(s)',
    reductionHalfEquation: 'Ni²⁺ + 2e⁻ → Ni(s)', standardPotentialV: -0.25, electrons: 2,
    electrodeColor: '#A3A3A3', solutionColor: '#4ADE80', molarMass: 58.693,
  },
  {
    id: 'sn', label: 'Sn²⁺ / Sn', elementSymbol: 'Sn', oxidizedSpecies: 'Sn²⁺(aq)', reducedSpecies: 'Sn(s)',
    reductionHalfEquation: 'Sn²⁺ + 2e⁻ → Sn(s)', standardPotentialV: -0.14, electrons: 2,
    electrodeColor: '#D1D5DB', solutionColor: '#F1F5F9', molarMass: 118.71,
  },
  {
    id: 'pb', label: 'Pb²⁺ / Pb', elementSymbol: 'Pb', oxidizedSpecies: 'Pb²⁺(aq)', reducedSpecies: 'Pb(s)',
    reductionHalfEquation: 'Pb²⁺ + 2e⁻ → Pb(s)', standardPotentialV: -0.13, electrons: 2,
    electrodeColor: '#52525B', solutionColor: '#F1F5F9', molarMass: 207.2,
  },
  {
    id: 'she', label: '2H⁺ / H₂ (SHE)', elementSymbol: 'H', oxidizedSpecies: '2H⁺(aq)', reducedSpecies: 'H₂(g)',
    reductionHalfEquation: '2H⁺ + 2e⁻ → H₂(g)', standardPotentialV: 0.00, electrons: 2,
    electrodeColor: '#E2E8F0', solutionColor: '#DBEAFE', molarMass: 2.016,
  },
  {
    id: 'cu', label: 'Cu²⁺ / Cu', elementSymbol: 'Cu', oxidizedSpecies: 'Cu²⁺(aq)', reducedSpecies: 'Cu(s)',
    reductionHalfEquation: 'Cu²⁺ + 2e⁻ → Cu(s)', standardPotentialV: 0.34, electrons: 2,
    electrodeColor: '#D97706', solutionColor: '#0284C7', molarMass: 63.546,
  },
  {
    id: 'i2', label: 'I₂ / 2I⁻', elementSymbol: 'I', oxidizedSpecies: 'I₂(s)', reducedSpecies: '2I⁻(aq)',
    reductionHalfEquation: 'I₂ + 2e⁻ → 2I⁻', standardPotentialV: 0.54, electrons: 2,
    electrodeColor: '#581C87', solutionColor: '#FDE68A', molarMass: 253.81,
  },
  {
    id: 'fe3', label: 'Fe³⁺ / Fe²⁺', elementSymbol: 'Fe', oxidizedSpecies: 'Fe³⁺(aq)', reducedSpecies: 'Fe²⁺(aq)',
    reductionHalfEquation: 'Fe³⁺ + e⁻ → Fe²⁺', standardPotentialV: 0.77, electrons: 1,
    electrodeColor: '#94A3B8', solutionColor: '#F59E0B', molarMass: 55.845,
  },
  {
    id: 'ag', label: 'Ag⁺ / Ag', elementSymbol: 'Ag', oxidizedSpecies: 'Ag⁺(aq)', reducedSpecies: 'Ag(s)',
    reductionHalfEquation: 'Ag⁺ + e⁻ → Ag(s)', standardPotentialV: 0.80, electrons: 1,
    electrodeColor: '#F8FAFC', solutionColor: '#E0F2FE', molarMass: 107.87,
  },
  {
    id: 'br2', label: 'Br₂ / 2Br⁻', elementSymbol: 'Br', oxidizedSpecies: 'Br₂(l)', reducedSpecies: '2Br⁻(aq)',
    reductionHalfEquation: 'Br₂ + 2e⁻ → 2Br⁻', standardPotentialV: 1.07, electrons: 2,
    electrodeColor: '#9A3412', solutionColor: '#EA580C', molarMass: 159.81,
  },
  {
    id: 'cl2', label: 'Cl₂ / 2Cl⁻', elementSymbol: 'Cl', oxidizedSpecies: 'Cl₂(g)', reducedSpecies: '2Cl⁻(aq)',
    reductionHalfEquation: 'Cl₂ + 2e⁻ → 2Cl⁻', standardPotentialV: 1.36, electrons: 2,
    electrodeColor: '#84CC16', solutionColor: '#D9F99D', molarMass: 70.906,
  },
  {
    id: 'au', label: 'Au³⁺ / Au', elementSymbol: 'Au', oxidizedSpecies: 'Au³⁺(aq)', reducedSpecies: 'Au(s)',
    reductionHalfEquation: 'Au³⁺ + 3e⁻ → Au(s)', standardPotentialV: 1.50, electrons: 3,
    electrodeColor: '#FACC15', solutionColor: '#FEF08A', molarMass: 196.97,
  },
  {
    id: 'f2', label: 'F₂ / 2F⁻', elementSymbol: 'F', oxidizedSpecies: 'F₂(g)', reducedSpecies: '2F⁻(aq)',
    reductionHalfEquation: 'F₂ + 2e⁻ → 2F⁻', standardPotentialV: 2.87, electrons: 2,
    electrodeColor: '#BEF264', solutionColor: '#ECFCCB', molarMass: 37.997,
  },
];

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export class PHEngine {
  getHalfCells(): HalfCellSpec[] {
    return STANDARD_HALF_CELLS;
  }

  getIndicatorColor(pH: number, indicator: IndicatorName = 'universal'): string {
    const c = Math.max(0, Math.min(14, pH));
    switch (indicator) {
      case 'phenolphthalein':
        if (c < 8.2) return '#E2E8F0';
        if (c < 10.0) return '#F472B6';
        return '#DB2777';
      case 'bromothymol_blue':
        if (c < 6.0) return '#FACC15';
        if (c <= 7.6) return '#22C55E';
        return '#2563EB';
      case 'methyl_orange':
        if (c < 3.1) return '#EF4444';
        if (c <= 4.4) return '#F97316';
        return '#FACC15';
      case 'litmus':
        if (c < 5.5) return '#EF4444';
        if (c <= 8.0) return '#A855F7';
        return '#3B82F6';
      case 'universal':
      default:
        if (c < 2) return '#DC2626';
        if (c < 4) return '#EA580C';
        if (c < 5.5) return '#F59E0B';
        if (c < 6.5) return '#EAB308';
        if (c <= 7.5) return '#22C55E';
        if (c < 9) return '#06B6D4';
        if (c < 10.5) return '#2563EB';
        if (c < 12) return '#4F46E5';
        return '#9333EA';
    }
  }

  analyzeAcidBase(pH: number, indicator: IndicatorName = 'universal'): AcidBaseProperties {
    const safePH = Math.max(0, Math.min(14, pH));
    const h3o = Math.pow(10, -safePH);
    const oh = KW / h3o;
    return {
      pH: safePH,
      pOH: 14 - safePH,
      hydroniumConcentration: h3o,
      hydroxideConcentration: oh,
      isAcidic: safePH < 6.95,
      isBasic: safePH > 7.05,
      isNeutral: Math.abs(safePH - 7) <= 0.05,
      indicatorColor: this.getIndicatorColor(safePH, indicator),
    };
  }

  // Exact charge-balance cubic/bisection solver for monoprotic acid (pKa) titrated with strong base
  solveMonoproticTitrationPH(
    acidConcM: number,
    acidVolML: number,
    baseConcM: number,
    baseVolML: number,
    pKa: number
  ): number {
    const totalVol = Math.max(1e-6, acidVolML + baseVolML);
    const Ca = (acidConcM * acidVolML) / totalVol; // analytical total acid
    const Cb = (baseConcM * baseVolML) / totalVol; // analytical strong base [Na+]

    // Strong acid (pKa <= 0): exact quadratic with water autoionization
    if (pKa <= 0) {
      const diff = Ca - Cb;
      if (Math.abs(diff) < 1e-12) return 7.0;
      if (diff > 0) {
        const h = 0.5 * (diff + Math.sqrt(diff * diff + 4 * KW));
        return Math.max(0, Math.min(14, -Math.log10(h)));
      }
      const oh = 0.5 * (-diff + Math.sqrt(diff * diff + 4 * KW));
      return Math.max(0, Math.min(14, 14 + Math.log10(oh)));
    }

    // Weak acid exact charge balance:
    // [H+] + [Na+] = [OH-] + [A-] => H + Cb - Kw/H - Ca * Ka / (H + Ka) = 0
    // Monotonically increasing function of H on (1e-15, 2.0) -> bisection in log10(H) gives machine precision!
    const Ka = Math.pow(10, -pKa);
    const f = (logH: number): number => {
      const H = Math.pow(10, logH);
      return H + Cb - KW / H - (Ca * Ka) / (H + Ka);
    };

    let lo = -14.5;
    let hi = 0.5;
    for (let iter = 0; iter < 60; iter++) {
      const mid = (lo + hi) * 0.5;
      if (f(mid) > 0) {
        hi = mid;
      } else {
        lo = mid;
      }
    }
    return Math.max(0, Math.min(14, -((lo + hi) * 0.5)));
  }

  simulateTitration(
    acidConcentration: number,
    acidVolumeML: number,
    baseConcentration: number,
    maxBaseVolumeML: number,
    pKa = 4.76,
    steps = 120,
    indicator: IndicatorName = 'universal'
  ): TitrationSummary {
    const eqVol = (acidConcentration * acidVolumeML) / Math.max(1e-6, baseConcentration);
    const halfEqVol = eqVol * 0.5;
    const points: TitrationPoint[] = [];

    for (let i = 0; i <= steps; i++) {
      const vBase = (maxBaseVolumeML * i) / steps;
      const pH = this.solveMonoproticTitrationPH(
        acidConcentration,
        acidVolumeML,
        baseConcentration,
        vBase,
        pKa
      );
      points.push({
        volumeAdded: Number(vBase.toFixed(2)),
        pH: Number(pH.toFixed(3)),
        isEquivalencePoint: Math.abs(vBase - eqVol) <= maxBaseVolumeML / (steps * 1.4),
        isHalfEquivalence: pKa > 0 && Math.abs(vBase - halfEqVol) <= maxBaseVolumeML / (steps * 1.4),
        indicatorColor: this.getIndicatorColor(pH, indicator),
      });
    }

    const initialPH = this.solveMonoproticTitrationPH(acidConcentration, acidVolumeML, baseConcentration, 0, pKa);
    const equivalencePH = this.solveMonoproticTitrationPH(acidConcentration, acidVolumeML, baseConcentration, eqVol, pKa);
    const halfEquivalencePH = pKa > 0
      ? this.solveMonoproticTitrationPH(acidConcentration, acidVolumeML, baseConcentration, halfEqVol, pKa)
      : null;

    return {
      points,
      initialPH: Number(initialPH.toFixed(2)),
      equivalenceVolumeML: Number(eqVol.toFixed(2)),
      equivalencePH: Number(equivalencePH.toFixed(2)),
      halfEquivalencePH: halfEquivalencePH !== null ? Number(halfEquivalencePH.toFixed(2)) : null,
      bufferRegion: pKa > 0 ? [Number(Math.max(0, pKa - 1).toFixed(2)), Number(Math.min(14, pKa + 1).toFixed(2))] : null,
    };
  }

  designBuffer(
    acidConcM: number,
    conjugateBaseConcM: number,
    pKa: number,
    indicator: IndicatorName = 'universal'
  ): BufferDesignResult {
    const safeAcid = Math.max(1e-5, acidConcM);
    const safeBase = Math.max(1e-5, conjugateBaseConcM);
    const ratio = safeBase / safeAcid;
    const pH = Math.max(0, Math.min(14, pKa + Math.log10(ratio)));
    const Ka = Math.pow(10, -pKa);
    const H = Math.pow(10, -pH);
    const Ctot = safeAcid + safeBase;
    // Van Slyke buffer capacity formula: β = 2.303 * [ Kw/H + H + Ctot*Ka*H/(Ka+H)^2 ]
    const beta = 2.303 * (KW / H + H + (Ctot * Ka * H) / Math.pow(Ka + H, 2));

    return {
      pH: Number(pH.toFixed(2)),
      bufferCapacity: Number(beta.toFixed(4)),
      ratioBaseToAcid: Number(ratio.toFixed(3)),
      effectiveRange: [Number(Math.max(0, pKa - 1).toFixed(2)), Number(Math.min(14, pKa + 1).toFixed(2))],
      indicatorColor: this.getIndicatorColor(pH, indicator),
    };
  }

  predictpKa(compound: Compound3D): number {
    if (compound.pka !== undefined) return compound.pka;
    if (compound.properties.pka !== undefined) return compound.properties.pka;
    if (compound.functional_groups.includes('carboxylic_acid')) return 4.76;
    if (compound.functional_groups.includes('phenol')) return 9.95;
    if (compound.functional_groups.includes('acid')) return -2.0;
    if (compound.functional_groups.includes('alcohol')) return 15.5;
    return 7.0;
  }

  simulateElectrochemCell(params: {
    anodeId: string;
    cathodeId: string;
    anodeIonConcM: number;
    cathodeIonConcM: number;
    temperatureK: number;
    appliedVoltageV?: number;
    currentAmps?: number;
    durationSeconds?: number;
  }): ElectrochemCellResult {
    const anode = STANDARD_HALF_CELLS.find((h) => h.id === params.anodeId) ?? STANDARD_HALF_CELLS[5]; // Zn
    const cathode = STANDARD_HALF_CELLS.find((h) => h.id === params.cathodeId) ?? STANDARD_HALF_CELLS[12]; // Cu

    const n = (anode.electrons * cathode.electrons) / gcd(anode.electrons, cathode.electrons);
    const e0Cell = cathode.standardPotentialV - anode.standardPotentialV;

    // Reaction quotient Q = [anode_ox]^(n/n_a) / [cathode_ox]^(n/n_c)
    const expAnode = n / anode.electrons;
    const expCathode = n / cathode.electrons;
    const cAn = Math.max(1e-6, params.anodeIonConcM);
    const cCat = Math.max(1e-6, params.cathodeIonConcM);
    const Q = Math.pow(cAn, expAnode) / Math.pow(cCat, expCathode);

    const nernstV = e0Cell - ((R_GAS * Math.max(200, params.temperatureK)) / (n * FARADAY)) * Math.log(Q);
    const appliedV = params.appliedVoltageV ?? 0;
    const effectiveV = nernstV + appliedV;
    const mode: 'galvanic' | 'electrolytic' = nernstV > 0 && appliedV === 0 ? 'galvanic' : appliedV > 0 || nernstV <= 0 ? 'electrolytic' : 'galvanic';

    const deltaGKJ = (-n * FARADAY * nernstV) / 1000;
    const lnK = (n * FARADAY * e0Cell) / (R_GAS * Math.max(200, params.temperatureK));
    const keq = Math.exp(Math.max(-300, Math.min(300, lnK)));

    // Faraday's first law of electrolysis: m = (I * t * M) / (n_cathode * F)
    let faradayMassGrams: number | undefined;
    if (params.currentAmps && params.durationSeconds && params.currentAmps > 0 && params.durationSeconds > 0) {
      const chargeC = params.currentAmps * params.durationSeconds;
      faradayMassGrams = Number(((chargeC * cathode.molarMass) / (cathode.electrons * FARADAY)).toFixed(4));
    }

    const overallEquation = `${expAnode > 1 ? expAnode + ' ' : ''}${anode.reducedSpecies} + ${expCathode > 1 ? expCathode + ' ' : ''}${cathode.oxidizedSpecies} → ${expAnode > 1 ? expAnode + ' ' : ''}${anode.oxidizedSpecies} + ${expCathode > 1 ? expCathode + ' ' : ''}${cathode.reducedSpecies}`;

    return {
      anode,
      cathode,
      standardPotentialV: Number(e0Cell.toFixed(3)),
      nernstPotentialV: Number(effectiveV.toFixed(3)),
      electronsTransferred: n,
      gibbsFreeEnergyKJ: Number(deltaGKJ.toFixed(2)),
      equilibriumConstant: keq,
      spontaneous: nernstV > 0,
      overallEquation,
      mode,
      faradayMassGrams,
    };
  }
}

export const phEngine = new PHEngine();
// Keep legacy export alias for any existing imports
export const pHEngine = phEngine;
