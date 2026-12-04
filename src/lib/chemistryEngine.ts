import {
  BondingInfo,
  Element,
  MixtureComponentState,
  MixtureState,
  PhaseTransition,
  PhaseType,
  ReactionProduct,
  ReactionResult,
  VisualEffect,
} from '../types/chemistry';
import { COMPOUNDS_BY_FORMULA } from '../data/compounds';

const R_JOULES = 8.314462618; // J/(mol·K)

interface CuratedReactionRule {
  id: string;
  match: (symbols: Set<string>, formulas: Set<string>, atmosphere: string) => boolean;
  minTempK: number;
  reactionType: string;
  balancedEquation: string;
  enthalpyKJ: number;   // ΔH° per mole reaction
  entropyJ: number;     // ΔS° J/(mol·K)
  activationEnergyKJ: number;
  products: Array<{ formula: string; name: string; ratio: number; color: string; phase: PhaseType; molarMass: number }>;
  hazards: string[];
  effects: VisualEffect[];
  notes: string[];
}

const CURATED_REACTIONS: CuratedReactionRule[] = [
  {
    id: 'thermite',
    match: (s, f) => s.has('Al') && f.has('Fe2O3'),
    minTempK: 1100,
    reactionType: 'Aluminothermic Redox',
    balancedEquation: '2 Al(s) + Fe₂O₃(s) → 2 Fe(l) + Al₂O₃(s)',
    enthalpyKJ: -851.5,
    entropyJ: -38.5,
    activationEnergyKJ: 120,
    products: [
      { formula: 'Fe', name: 'Molten Iron', ratio: 2, color: '#F97316', phase: 'liquid', molarMass: 55.845 },
      { formula: 'Al2O3', name: 'Aluminum Oxide (Corundum)', ratio: 1, color: '#E2E8F0', phase: 'solid', molarMass: 101.961 },
    ],
    hazards: ['EXTREME HEAT (>2500 K): Molten iron ejection hazard', 'Cannot be extinguished with water'],
    effects: [
      { type: 'flame', intensity: 1.8, color: '#FF6B00', duration: 6000, label: 'Thermite Incandescence' },
      { type: 'light', intensity: 1.5, color: '#FFF7ED', duration: 5000 },
      { type: 'heat', intensity: 1.8, color: '#F97316', duration: 7000 },
    ],
    notes: ['Aluminum reduces Fe³⁺ to molten elemental iron with massive enthalpy release.'],
  },
  {
    id: 'na-h2o',
    match: (s, f) => s.has('Na') && f.has('H2O'),
    minTempK: 273,
    reactionType: 'Alkali Metal Single Displacement',
    balancedEquation: '2 Na(s) + 2 H₂O(l) → 2 NaOH(aq) + H₂(g)↑',
    enthalpyKJ: -368.6,
    entropyJ: 126.0,
    activationEnergyKJ: 15,
    products: [
      { formula: 'NaOH', name: 'Sodium Hydroxide (aq)', ratio: 2, color: '#E0F2FE', phase: 'liquid', molarMass: 39.997 },
      { formula: 'H2', name: 'Hydrogen Gas', ratio: 1, color: '#BAE6FD', phase: 'gas', molarMass: 2.016 },
    ],
    hazards: ['VIOLENT EXOTHERMIC: Evolved H₂ gas can ignite with yellow sodium sparks', 'Strongly caustic NaOH formed'],
    effects: [
      { type: 'gas_evolution', intensity: 1.6, color: '#E0F2FE', duration: 5000, label: 'H₂ Effervescence' },
      { type: 'flame', intensity: 1.3, color: '#FFB800', duration: 3500, label: 'Sodium Spark Ignition' },
      { type: 'heat', intensity: 1.2, color: '#FB923C', duration: 4500 },
    ],
    notes: ['Sodium melts into a skittering molten sphere while liberating flammable H₂ gas.'],
  },
  {
    id: 'k-h2o',
    match: (s, f) => s.has('K') && f.has('H2O'),
    minTempK: 273,
    reactionType: 'Alkali Metal Single Displacement',
    balancedEquation: '2 K(s) + 2 H₂O(l) → 2 KOH(aq) + H₂(g)↑',
    enthalpyKJ: -393.0,
    entropyJ: 132.0,
    activationEnergyKJ: 10,
    products: [
      { formula: 'KOH', name: 'Potassium Hydroxide (aq)', ratio: 2, color: '#E9D5FF', phase: 'liquid', molarMass: 56.106 },
      { formula: 'H2', name: 'Hydrogen Gas', ratio: 1, color: '#DDD6FE', phase: 'gas', molarMass: 2.016 },
    ],
    hazards: ['EXPLOSIVE IGNITION: Instant lilac-violet flame on water contact', 'Caustic KOH splatter'],
    effects: [
      { type: 'flame', intensity: 1.7, color: '#C084FC', duration: 4500, label: 'Lilac Potassium Flame' },
      { type: 'explosion', intensity: 1.1, color: '#D8B4FE', duration: 1500 },
      { type: 'gas_evolution', intensity: 1.5, color: '#F3E8FF', duration: 4500 },
    ],
    notes: ['Lower ionization energy than Na causes instantaneous self-ignition with K’s 404/766 nm lilac flame.'],
  },
  {
    id: 'hcl-naoh',
    match: (_s, f) => f.has('HCl') && f.has('NaOH'),
    minTempK: 273,
    reactionType: 'Acid-Base Neutralization',
    balancedEquation: 'HCl(aq) + NaOH(aq) → NaCl(aq) + H₂O(l)',
    enthalpyKJ: -57.3,
    entropyJ: 80.7,
    activationEnergyKJ: 8,
    products: [
      { formula: 'NaCl', name: 'Sodium Chloride (aq)', ratio: 1, color: '#E0F2FE', phase: 'liquid', molarMass: 58.443 },
      { formula: 'H2O', name: 'Water', ratio: 1, color: '#60A5FA', phase: 'liquid', molarMass: 18.015 },
    ],
    hazards: ['Exothermic neutralization — monitor solution temperature'],
    effects: [
      { type: 'color_change', intensity: 1.0, color: '#22C55E', duration: 4000, label: 'Neutralization (pH 7)' },
      { type: 'heat', intensity: 0.6, color: '#FB923C', duration: 3000 },
    ],
    notes: ['Complete proton transfer H₃O⁺ + OH⁻ → 2 H₂O with universal indicator turning emerald green at pH 7.'],
  },
  {
    id: 'agno3-nacl',
    match: (_s, f) => f.has('AgNO3') && (f.has('NaCl') || f.has('HCl') || f.has('KCl')),
    minTempK: 273,
    reactionType: 'Double-Displacement Precipitation',
    balancedEquation: 'AgNO₃(aq) + NaCl(aq) → AgCl(s)↓ + NaNO₃(aq)',
    enthalpyKJ: -65.5,
    entropyJ: -33.0,
    activationEnergyKJ: 5,
    products: [
      { formula: 'AgCl', name: 'Silver Chloride Precipitate', ratio: 1, color: '#F8FAFC', phase: 'solid', molarMass: 143.321 },
      { formula: 'NaNO3', name: 'Sodium Nitrate (aq)', ratio: 1, color: '#E0F2FE', phase: 'liquid', molarMass: 84.995 },
    ],
    hazards: ['AgCl darkens on UV exposure (photoreduction)'],
    effects: [
      { type: 'precipitate', intensity: 1.6, color: '#F8FAFC', duration: 6000, label: 'White AgCl Precipitate' },
      { type: 'crystallization', intensity: 1.2, color: '#E2E8F0', duration: 5000 },
    ],
    notes: ['Insoluble AgCl (Ksp = 1.77 × 10⁻¹⁰) crashes out immediately as a dense white curdy precipitate.'],
  },
  {
    id: 'nahco3-acetic',
    match: (_s, f) => f.has('NaHCO3') && (f.has('CH3COOH') || f.has('HCl') || f.has('HCOOH')),
    minTempK: 273,
    reactionType: 'Acid-Carbonate Effervescence',
    balancedEquation: 'NaHCO₃(s) + CH₃COOH(aq) → CH₃COONa(aq) + H₂O(l) + CO₂(g)↑',
    enthalpyKJ: 28.1,
    entropyJ: 245.0,
    activationEnergyKJ: 12,
    products: [
      { formula: 'CO2', name: 'Carbon Dioxide Gas', ratio: 1, color: '#E2E8F0', phase: 'gas', molarMass: 44.01 },
      { formula: 'H2O', name: 'Water', ratio: 1, color: '#93C5FD', phase: 'liquid', molarMass: 18.015 },
      { formula: 'CH3COONa', name: 'Sodium Acetate (aq)', ratio: 1, color: '#F1F5F9', phase: 'liquid', molarMass: 82.034 },
    ],
    hazards: ['Rapid CO₂ foaming — vent sealed vessels'],
    effects: [
      { type: 'bubbles', intensity: 1.7, color: '#E2E8F0', duration: 5500, label: 'Vigorous CO₂ Fizz' },
      { type: 'gas_evolution', intensity: 1.4, color: '#CBD5E1', duration: 5000 },
    ],
    notes: ['Entropy-driven endothermic reaction (ΔH > 0, TΔS > ΔH → ΔG < 0): cools the flask while foaming vigorously.'],
  },
  {
    id: 'fischer-ester',
    match: (_s, f) => f.has('C2H5OH') && f.has('CH3COOH'),
    minTempK: 330,
    reactionType: 'Fischer Esterification',
    balancedEquation: 'C₂H₅OH + CH₃COOH ⇌ CH₃COOC₂H₅ + H₂O',
    enthalpyKJ: -4.2,
    entropyJ: 12.5,
    activationEnergyKJ: 58,
    products: [
      { formula: 'C4H8O2', name: 'Ethyl Acetate (Ester)', ratio: 1, color: '#FEF3C7', phase: 'liquid', molarMass: 88.106 },
      { formula: 'H2O', name: 'Water', ratio: 1, color: '#93C5FD', phase: 'liquid', molarMass: 18.015 },
    ],
    hazards: ['Flammable organic vapors — reflux under fume hood'],
    effects: [
      { type: 'color_change', intensity: 0.9, color: '#FDE68A', duration: 4500, label: 'Fruity Ester Phase' },
      { type: 'heat', intensity: 0.5, color: '#F59E0B', duration: 3500 },
    ],
    notes: ['Nucleophilic acyl substitution yields fragrant ethyl acetate; K_eq ≈ 4 at 355 K.'],
  },
  {
    id: 'zn-cuso4',
    match: (s, f) => s.has('Zn') && f.has('CuSO4'),
    minTempK: 273,
    reactionType: 'Redox Single Displacement',
    balancedEquation: 'Zn(s) + CuSO₄(aq) → ZnSO₄(aq) + Cu(s)↓',
    enthalpyKJ: -218.7,
    entropyJ: -21.0,
    activationEnergyKJ: 22,
    products: [
      { formula: 'Cu', name: 'Metallic Copper Deposit', ratio: 1, color: '#D97706', phase: 'solid', molarMass: 63.546 },
      { formula: 'ZnSO4', name: 'Zinc Sulfate (aq)', ratio: 1, color: '#E0F2FE', phase: 'liquid', molarMass: 161.47 },
    ],
    hazards: ['Exothermic redox — E°cell = +1.10 V'],
    effects: [
      { type: 'color_change', intensity: 1.3, color: '#38BDF8', duration: 5000, label: 'Blue Cu²⁺ Fades' },
      { type: 'precipitate', intensity: 1.4, color: '#D97706', duration: 5500, label: 'Reddish Copper Plating' },
    ],
    notes: ['Zinc oxidizes (Zn → Zn²⁺ + 2e⁻) while Cu²⁺ reduces onto the zinc surface as reddish copper crystals.'],
  },
  {
    id: 'h2o2-decomp',
    match: (s, f) => f.has('H2O2') && (s.has('Mn') || s.has('Fe') || s.has('Pt') || f.has('KI')),
    minTempK: 273,
    reactionType: 'Catalytic Decomposition',
    balancedEquation: '2 H₂O₂(aq) —[catalyst]→ 2 H₂O(l) + O₂(g)↑',
    enthalpyKJ: -196.0,
    entropyJ: 125.7,
    activationEnergyKJ: 25,
    products: [
      { formula: 'H2O', name: 'Water', ratio: 2, color: '#60A5FA', phase: 'liquid', molarMass: 18.015 },
      { formula: 'O2', name: 'Oxygen Gas Plume', ratio: 1, color: '#E0F2FE', phase: 'gas', molarMass: 31.999 },
    ],
    hazards: ['Vigorous O₂ + steam foam evolution — exothermic'],
    effects: [
      { type: 'bubbles', intensity: 1.9, color: '#FFFFFF', duration: 5500, label: 'Catalytic O₂ Foam' },
      { type: 'gas_evolution', intensity: 1.8, color: '#BAE6FD', duration: 5500 },
      { type: 'heat', intensity: 1.1, color: '#FB923C', duration: 4000 },
    ],
    notes: ['Catalyst drops Ea from ~75 kJ/mol to ~25 kJ/mol, unleashing rapid oxygen disproportionation.'],
  },
  {
    id: 'ch4-comb',
    match: (s, f, atm) => f.has('CH4') && (s.has('O') || f.has('O2') || atm === 'oxygen' || atm === 'air'),
    minTempK: 750,
    reactionType: 'Hydrocarbon Combustion',
    balancedEquation: 'CH₄(g) + 2 O₂(g) → CO₂(g) + 2 H₂O(g)',
    enthalpyKJ: -890.4,
    entropyJ: -5.1,
    activationEnergyKJ: 150,
    products: [
      { formula: 'CO2', name: 'Carbon Dioxide', ratio: 1, color: '#CBD5E1', phase: 'gas', molarMass: 44.01 },
      { formula: 'H2O', name: 'Water Vapor', ratio: 2, color: '#93C5FD', phase: 'gas', molarMass: 18.015 },
    ],
    hazards: ['HIGHLY EXOTHERMIC COMBUSTION: Open flame & pressure surge'],
    effects: [
      { type: 'flame', intensity: 1.6, color: '#38BDF8', duration: 5000, label: 'Blue Methane Flame' },
      { type: 'heat', intensity: 1.4, color: '#F97316', duration: 5500 },
      { type: 'gas_evolution', intensity: 1.2, color: '#CBD5E1', duration: 4500 },
    ],
    notes: ['Complete combustion yields clean blue CH* radical emission and -890.4 kJ/mol heat.'],
  },
  {
    id: 'ethanol-comb',
    match: (s, f, atm) => f.has('C2H5OH') && (s.has('O') || f.has('O2') || atm === 'oxygen' || atm === 'air'),
    minTempK: 620,
    reactionType: 'Alcohol Combustion',
    balancedEquation: 'C₂H₅OH(l) + 3 O₂(g) → 2 CO₂(g) + 3 H₂O(g)',
    enthalpyKJ: -1366.8,
    entropyJ: 138.0,
    activationEnergyKJ: 120,
    products: [
      { formula: 'CO2', name: 'Carbon Dioxide', ratio: 2, color: '#CBD5E1', phase: 'gas', molarMass: 44.01 },
      { formula: 'H2O', name: 'Water Vapor', ratio: 3, color: '#93C5FD', phase: 'gas', molarMass: 18.015 },
    ],
    hazards: ['Flammable liquid & pale-blue alcohol flame'],
    effects: [
      { type: 'flame', intensity: 1.5, color: '#60A5FA', duration: 5000, label: 'Blue Ethanol Flame' },
      { type: 'heat', intensity: 1.4, color: '#FB923C', duration: 5000 },
    ],
    notes: ['Clean oxygenated fuel combustion releasing -1366.8 kJ/mol.'],
  },
  {
    id: 'h2-o2',
    match: (s, f) => (s.has('H') || f.has('H2')) && (s.has('O') || f.has('O2')),
    minTempK: 750,
    reactionType: 'Oxyhydrogen Combustion',
    balancedEquation: '2 H₂(g) + O₂(g) → 2 H₂O(g)',
    enthalpyKJ: -483.6,
    entropyJ: -88.9,
    activationEnergyKJ: 165,
    products: [
      { formula: 'H2O', name: 'Superheated Water Vapor', ratio: 2, color: '#93C5FD', phase: 'gas', molarMass: 18.015 },
    ],
    hazards: ['DETONATION HAZARD: Explosive hydrogen-oxygen ignition above 750 K'],
    effects: [
      { type: 'explosion', intensity: 1.8, color: '#BAE6FD', duration: 1800, label: 'Oxyhydrogen Detonation' },
      { type: 'flame', intensity: 1.5, color: '#93C5FD', duration: 3500 },
      { type: 'heat', intensity: 1.6, color: '#F97316', duration: 4500 },
    ],
    notes: ['Chain-branching radical ignition produces a shockwave and superheated steam.'],
  },
  {
    id: 'na-cl2',
    match: (s, f) => s.has('Na') && (s.has('Cl') || f.has('Cl2')),
    minTempK: 295,
    reactionType: 'Ionic Synthesis',
    balancedEquation: '2 Na(s) + Cl₂(g) → 2 NaCl(s)',
    enthalpyKJ: -822.4,
    entropyJ: -181.6,
    activationEnergyKJ: 35,
    products: [
      { formula: 'NaCl', name: 'Sodium Chloride (Table Salt)', ratio: 2, color: '#FFFFFF', phase: 'solid', molarMass: 58.443 },
    ],
    hazards: ['Intense yellow 589 nm flash & toxic Cl₂ precursor'],
    effects: [
      { type: 'flame', intensity: 1.6, color: '#FFB800', duration: 4000, label: 'Sodium D-Line Flame (589 nm)' },
      { type: 'light', intensity: 1.4, color: '#FDE047', duration: 3500 },
      { type: 'crystallization', intensity: 1.4, color: '#FFFFFF', duration: 5500, label: 'NaCl Cubic Crystals' },
    ],
    notes: ['Sodium transfers its 3s¹ electron to chlorine; massive Born-Haber lattice energy drives white NaCl smoke.'],
  },
  {
    id: 'mg-o2',
    match: (s, f, atm) => s.has('Mg') && (s.has('O') || f.has('O2') || atm === 'oxygen' || atm === 'air'),
    minTempK: 650,
    reactionType: 'Metal Combustion',
    balancedEquation: '2 Mg(s) + O₂(g) → 2 MgO(s)',
    enthalpyKJ: -1203.2,
    entropyJ: -216.6,
    activationEnergyKJ: 110,
    products: [
      { formula: 'MgO', name: 'Magnesium Oxide Ash', ratio: 2, color: '#F8FAFC', phase: 'solid', molarMass: 40.304 },
    ],
    hazards: ['ACTINIC UV FLASH: Do not view burning magnesium directly'],
    effects: [
      { type: 'light', intensity: 2.0, color: '#FFFFFF', duration: 4500, label: 'Actinic White Flash' },
      { type: 'flame', intensity: 1.7, color: '#F8FAFC', duration: 4500 },
      { type: 'precipitate', intensity: 1.2, color: '#F1F5F9', duration: 5000 },
    ],
    notes: ['Extremely exothermic alkaline-earth oxidation (-601.6 kJ/mol MgO).'],
  },
  {
    id: 'fe-o2',
    match: (s, f, atm) => s.has('Fe') && (s.has('O') || f.has('O2') || atm === 'oxygen' || atm === 'air'),
    minTempK: 295,
    reactionType: 'Metal Oxidation',
    balancedEquation: '4 Fe(s) + 3 O₂(g) → 2 Fe₂O₃(s)',
    enthalpyKJ: -1648.4,
    entropyJ: -549.6,
    activationEnergyKJ: 85,
    products: [
      { formula: 'Fe2O3', name: 'Iron(III) Oxide (Rust)', ratio: 2, color: '#B45309', phase: 'solid', molarMass: 159.687 },
    ],
    hazards: ['Hot sparks if iron powder is ignited in pure O₂'],
    effects: [
      { type: 'color_change', intensity: 1.2, color: '#B45309', duration: 5000, label: 'Rust-Red Oxide Layer' },
      { type: 'heat', intensity: 0.9, color: '#F97316', duration: 4000 },
    ],
    notes: ['Spontaneous oxidation accelerated dramatically at temperatures > 600 K.'],
  },
  {
    id: 'cu-o2',
    match: (s, f, atm) => s.has('Cu') && (s.has('O') || f.has('O2') || atm === 'oxygen' || atm === 'air'),
    minTempK: 550,
    reactionType: 'Metal Oxidation',
    balancedEquation: '2 Cu(s) + O₂(g) → 2 CuO(s)',
    enthalpyKJ: -314.6,
    entropyJ: -186.2,
    activationEnergyKJ: 95,
    products: [
      { formula: 'CuO', name: 'Copper(II) Oxide', ratio: 2, color: '#1E293B', phase: 'solid', molarMass: 79.545 },
    ],
    hazards: ['Vivid green copper emission flame at high temperature'],
    effects: [
      { type: 'flame', intensity: 1.4, color: '#00E676', duration: 4500, label: 'Emerald Copper Flame (522 nm)' },
      { type: 'color_change', intensity: 1.1, color: '#334155', duration: 4500 },
    ],
    notes: ['Reddish copper blackens to CuO while thermally excited Cu atoms emit emerald 510–522 nm light.'],
  },
  {
    id: 'n2-h2',
    match: (s, f) => (s.has('N') || f.has('N2')) && (s.has('H') || f.has('H2')),
    minTempK: 600,
    reactionType: 'Haber-Bosch Synthesis',
    balancedEquation: 'N₂(g) + 3 H₂(g) ⇌ 2 NH₃(g)',
    enthalpyKJ: -91.8,
    entropyJ: -198.8,
    activationEnergyKJ: 145,
    products: [
      { formula: 'NH3', name: 'Ammonia Gas', ratio: 2, color: '#93C5FD', phase: 'gas', molarMass: 17.031 },
    ],
    hazards: ['High-pressure reaction; NH₃ is pungent and corrosive'],
    effects: [
      { type: 'gas_evolution', intensity: 1.3, color: '#93C5FD', duration: 5000, label: 'Ammonia Vapor' },
      { type: 'heat', intensity: 0.7, color: '#FB923C', duration: 3500 },
    ],
    notes: ['Le Chatelier’s principle favors NH₃ at high pressure (4 mol gas → 2 mol gas).'],
  },
  {
    id: 's-o2',
    match: (s, f, atm) => s.has('S') && (s.has('O') || f.has('O2') || atm === 'oxygen' || atm === 'air'),
    minTempK: 500,
    reactionType: 'Nonmetal Combustion',
    balancedEquation: 'S(s) + O₂(g) → SO₂(g)',
    enthalpyKJ: -296.8,
    entropyJ: 11.1,
    activationEnergyKJ: 88,
    products: [
      { formula: 'SO2', name: 'Sulfur Dioxide Gas', ratio: 1, color: '#FDE047', phase: 'gas', molarMass: 64.066 },
    ],
    hazards: ['TOXIC GAS: SO₂ causes severe respiratory irritation and acid rain'],
    effects: [
      { type: 'flame', intensity: 1.4, color: '#3B82F6', duration: 4500, label: 'Electric Blue Sulfur Flame' },
      { type: 'gas_evolution', intensity: 1.4, color: '#FEF08A', duration: 5000 },
    ],
    notes: ['Molten sulfur burns with a vivid electric-blue flame emitting pungent SO₂.'],
  },
  {
    id: 'c-o2',
    match: (s, f, atm) => s.has('C') && (s.has('O') || f.has('O2') || atm === 'oxygen' || atm === 'air'),
    minTempK: 500,
    reactionType: 'Carbon Combustion',
    balancedEquation: 'C(s) + O₂(g) → CO₂(g)',
    enthalpyKJ: -393.5,
    entropyJ: 2.9,
    activationEnergyKJ: 120,
    products: [
      { formula: 'CO2', name: 'Carbon Dioxide', ratio: 1, color: '#CBD5E1', phase: 'gas', molarMass: 44.01 },
    ],
    hazards: ['Glowing embers & CO₂ buildup in enclosed spaces'],
    effects: [
      { type: 'flame', intensity: 1.3, color: '#F97316', duration: 4500, label: 'Incandescent Carbon Glow' },
      { type: 'gas_evolution', intensity: 1.2, color: '#CBD5E1', duration: 4500 },
    ],
    notes: ['Complete graphite oxidation releases -393.5 kJ/mol.'],
  },
];

const KNOWN_COMPOUND_NAMES: Record<string, string> = {
  H2O: 'Water', NaCl: 'Sodium Chloride', KCl: 'Potassium Chloride', LiCl: 'Lithium Chloride',
  Fe2O3: 'Iron(III) Oxide (Rust)', FeO: 'Iron(II) Oxide', CuO: 'Copper(II) Oxide',
  Al2O3: 'Aluminum Oxide', MgO: 'Magnesium Oxide', CaO: 'Calcium Oxide', ZnO: 'Zinc Oxide',
  NH3: 'Ammonia', CO2: 'Carbon Dioxide', SO2: 'Sulfur Dioxide', NO2: 'Nitrogen Dioxide',
  HCl: 'Hydrochloric Acid', HF: 'Hydrogen Fluoride', HBr: 'Hydrogen Bromide', HI: 'Hydrogen Iodide',
  NaF: 'Sodium Fluoride', NaBr: 'Sodium Bromide', NaI: 'Sodium Iodide',
  CaCl2: 'Calcium Chloride', MgCl2: 'Magnesium Chloride', AlCl3: 'Aluminum Chloride',
  FeCl3: 'Iron(III) Chloride', CuCl2: 'Copper(II) Chloride', ZnCl2: 'Zinc Chloride',
  Na2O: 'Sodium Oxide', K2O: 'Potassium Oxide', Li2O: 'Lithium Oxide',
  Na2S: 'Sodium Sulfide', FeS: 'Iron(II) Sulfide', CuS: 'Copper(II) Sulfide', ZnS: 'Zinc Sulfide',
  H2S: 'Hydrogen Sulfide', CH4: 'Methane', SiO2: 'Silicon Dioxide', TiO2: 'Titanium Dioxide',
  AgCl: 'Silver Chloride', PbI2: 'Lead(II) Iodide',
};

export class ChemistryEngine {
  predictBonding(element1: Element, element2: Element): BondingInfo {
    const en1 = element1.electronegativity ?? 0;
    const en2 = element2.electronegativity ?? 0;
    const enDiff = Math.abs(en1 - en2);

    if (element1.group_number === 18 || element2.group_number === 18) {
      return { bond_type: 'none', bond_strength: 0, polarity: 0 };
    }
    if (enDiff >= 1.7) {
      return {
        bond_type: 'ionic',
        bond_strength: Math.round(320 + enDiff * 185),
        polarity: Math.min(1, enDiff / 3.2),
      };
    }
    const isMetal1 = element1.group_block === 'd' || element1.group_block === 'f' || (element1.group_number !== null && element1.group_number <= 2 && element1.id > 1);
    const isMetal2 = element2.group_block === 'd' || element2.group_block === 'f' || (element2.group_number !== null && element2.group_number <= 2 && element2.id > 1);
    if (isMetal1 && isMetal2) {
      return { bond_type: 'metallic', bond_strength: 220, polarity: 0 };
    }
    return {
      bond_type: 'covalent',
      bond_strength: Math.round(360 + (1.7 - enDiff) * 45),
      polarity: Number((enDiff / 1.7).toFixed(2)),
    };
  }

  predictReaction(mixture: MixtureState): ReactionResult {
    const { components, temperature, pressure, atmosphere } = mixture;

    if (components.length === 0) {
      return this.emptyNoReaction(mixture, 'Add elements or compounds to begin a reaction.');
    }

    const symbols = new Set<string>();
    const formulas = new Set<string>();
    for (const c of components) {
      if (c.element) symbols.add(c.element.symbol);
      if (c.compound) formulas.add(c.compound.formula);
    }

    // Check inert atmosphere blocking pure single-element oxidation
    const isInertAtmosphere = atmosphere === 'argon' || atmosphere === 'vacuum' || atmosphere === 'nitrogen';

    // 1. Try curated scientifically verified reactions first
    for (const rule of CURATED_REACTIONS) {
      if (!rule.match(symbols, formulas, atmosphere)) continue;

      // Require explicit O if atmosphere is inert
      if (isInertAtmosphere && (rule.id.endsWith('-o2') || rule.id.endsWith('-comb')) && !symbols.has('O') && !formulas.has('O2')) {
        continue;
      }

      if (temperature < rule.minTempK) {
        return this.emptyNoReaction(
          mixture,
          `Activation threshold not met for ${rule.reactionType}: raise temperature to at least ${rule.minTempK} K (current: ${temperature.toFixed(0)} K).`,
          rule.activationEnergyKJ
        );
      }

      const limitingScale = this.estimateReactionScale(components);
      const totalDeltaH = rule.enthalpyKJ * limitingScale;
      const deltaG = rule.enthalpyKJ - (temperature * rule.entropyJ) / 1000;
      const rateConstant = this.calculateArrheniusRate(rule.activationEnergyKJ, temperature, pressure);
      const tempChange = this.calculateRealisticTemperatureChange(totalDeltaH, components, temperature);
      const finalTemp = Math.max(1, temperature + tempChange);

      const products: ReactionProduct[] = rule.products.map((p) => {
        const moles = p.ratio * limitingScale;
        const known = COMPOUNDS_BY_FORMULA[p.formula];
        const finalPhase = known
          ? this.determinePhase(finalTemp, pressure, known.properties.melting_point ?? 273, known.properties.boiling_point ?? 373)
          : p.phase;
        return {
          formula: p.formula,
          name: p.name,
          moles,
          mass: moles * p.molarMass,
          color: p.color,
          phase: finalPhase,
          description: p.name,
        };
      });

      return {
        balancedEquation: rule.balancedEquation,
        reactionType: rule.reactionType,
        products,
        energy_change: Number(rule.enthalpyKJ.toFixed(2)),
        entropy_change: Number(rule.entropyJ.toFixed(2)),
        gibbs_free_energy: Number(deltaG.toFixed(2)),
        spontaneous: deltaG < 0,
        activation_energy: rule.activationEnergyKJ,
        rate_constant: rateConstant,
        temperature_change: Number(tempChange.toFixed(2)),
        phase_transitions: this.checkPhaseTransitions({ ...mixture, temperature: finalTemp }),
        hazards: [...rule.hazards],
        visual_effects: [...rule.effects],
        notes: [...rule.notes],
      };
    }

    // 2. General deterministic binary element synthesis solver
    const elementComponents = components.filter((c): c is MixtureComponentState & { element: Element } => Boolean(c.element));
    if (elementComponents.length >= 2) {
      return this.solveGeneralElementSynthesis(elementComponents, mixture);
    }

    // 3. Single element heated in reactive oxygen/air atmosphere
    if (elementComponents.length === 1 && (atmosphere === 'oxygen' || atmosphere === 'air') && temperature >= 550) {
      const el = elementComponents[0].element;
      if (el.group_number !== 18 && el.symbol !== 'O' && el.symbol !== 'Au' && el.symbol !== 'Pt') {
        const fakeO: Element = {
          id: 8, symbol: 'O', name: 'Oxygen', atomic_mass: 15.999, electron_config: '[He] 2s2 2p4',
          electronegativity: 3.44, ionization_energy: 1313.9, electron_affinity: 141, atomic_radius: 48,
          melting_point: 54.36, boiling_point: 90.2, density: 0.00143, specific_heat: 0.918,
          thermal_conductivity: 0.0266, oxidation_states: [-2], crystal_structure: 'cubic',
          magnetic_properties: 'paramagnetic', color: 'colorless', phase_at_stp: 'gas',
          group_block: 'p', period: 2, group_number: 16, is_radioactive: false, half_life: null,
          cpk_color: '#FF0D0D', covalent_radius: 66, valence_electrons: 6,
        };
        return this.solveGeneralElementSynthesis(
          [elementComponents[0], { element: fakeO, mass: elementComponents[0].mass, moles: elementComponents[0].moles * 1.5 }],
          mixture
        );
      }
    }

    return this.emptyNoReaction(
      mixture,
      'No spontaneous chemical reaction detected under current stoichiometry and temperature. Try heating or selecting complementary reactants.'
    );
  }

  private solveGeneralElementSynthesis(
    elComps: Array<MixtureComponentState & { element: Element }>,
    mixture: MixtureState
  ): ReactionResult {
    const products: ReactionProduct[] = [];
    const hazards: string[] = [];
    const visual_effects: VisualEffect[] = [];
    const equations: string[] = [];
    let totalEnthalpy = 0;
    let totalEntropy = 0;
    let avgEa = 60;

    for (let i = 0; i < elComps.length; i++) {
      for (let j = i + 1; j < elComps.length; j++) {
        const c1 = elComps[i];
        const c2 = elComps[j];
        const el1 = c1.element;
        const el2 = c2.element;

        if (el1.group_number === 18 || el2.group_number === 18) continue;

        const bonding = this.predictBonding(el1, el2);
        const en1 = el1.electronegativity ?? 1.5;
        const en2 = el2.electronegativity ?? 1.5;
        const enDiff = Math.abs(en1 - en2);

        // Deterministic activation barrier from electronegativity gap
        const ea = Math.max(15, Math.round(145 - enDiff * 42));
        const minTemp = Math.max(273, Math.round(250 + ea * 3.1));

        if (mixture.temperature < minTemp && enDiff < 1.6) {
          continue;
        }

        // Order cation (lower EN) first, anion (higher EN) second (IUPAC ionic/binary order)
        const [cation, catComp, anion, anComp] = en1 <= en2 ? [el1, c1, el2, c2] : [el2, c2, el1, c1];
        const oxCat = this.getPreferredOxidationState(cation, true);
        const oxAn = this.getPreferredOxidationState(anion, false);
        if (oxCat <= 0 || oxAn >= 0) continue;

        const r1 = Math.abs(oxAn);
        const r2 = Math.abs(oxCat);
        const d = this.gcd(r1, r2);
        const s1 = r1 / d;
        const s2 = r2 / d;

        const formula = `${cation.symbol}${s1 > 1 ? s1 : ''}${anion.symbol}${s2 > 1 ? s2 : ''}`;
        const limitingMoles = Math.min(catComp.moles / s1, anComp.moles / s2);
        const molarMass = cation.atomic_mass * s1 + anion.atomic_mass * s2;
        const known = COMPOUNDS_BY_FORMULA[formula];

        const reactionEnthalpy = known
          ? known.enthalpy_formation
          : -Math.round(90 + enDiff * 175 + (s1 + s2) * 28);
        const reactionEntropy = -Math.round(45 + (cation.phase_at_stp === 'gas' ? 65 : 10) + (anion.phase_at_stp === 'gas' ? 85 : 10));

        totalEnthalpy += reactionEnthalpy;
        totalEntropy += reactionEntropy;
        avgEa = ea;

        const color = known?.color ?? this.predictProductColor(cation, anion, bonding);
        const name = known?.name ?? KNOWN_COMPOUND_NAMES[formula] ?? `${cation.name} ${anion.name}ide`;
        const phase: PhaseType = known?.phase_at_stp ?? (bonding.bond_type === 'ionic' ? 'solid' : 'gas');

        products.push({
          formula,
          name,
          moles: limitingMoles,
          mass: limitingMoles * molarMass,
          color,
          phase,
          description: name,
        });

        equations.push(`${s1 > 1 ? s1 + ' ' : ''}${cation.symbol} + ${s2 > 1 ? s2 + ' ' : ''}${anion.symbol} → ${formula}`);

        if (cation.flame_color || anion.flame_color) {
          visual_effects.push({
            type: 'flame',
            intensity: Math.min(1.8, 0.8 + enDiff * 0.35),
            color: cation.flame_color ?? anion.flame_color,
            duration: 4000,
            label: `${cation.name} Thermal Emission`,
          });
        }
        if (bonding.bond_type === 'ionic') {
          visual_effects.push({
            type: 'crystallization',
            intensity: 1.2,
            color,
            duration: 4500,
            label: `${formula} Ionic Lattice`,
          });
        } else if (phase === 'gas') {
          visual_effects.push({
            type: 'gas_evolution',
            intensity: 1.2,
            color,
            duration: 4500,
          });
        } else {
          visual_effects.push({
            type: 'color_change',
            intensity: 1.0,
            color,
            duration: 4000,
          });
        }

        if (cation.group_number === 1) {
          hazards.push(`REACTIVE ALKALI METAL (${cation.symbol}): Highly exothermic reaction`);
        }
        if (anion.group_number === 17) {
          hazards.push(`CORROSIVE HALOGEN (${anion.symbol}): Toxic oxidizer`);
        }
        if (cation.is_radioactive || anion.is_radioactive) {
          hazards.push('RADIOLOGICAL HAZARD: Radioactive isotope present in reaction vessel');
        }
      }
    }

    if (products.length === 0) {
      return this.emptyNoReaction(
        mixture,
        'Reactants remain unreactive at this temperature (e.g. noble gases or high activation barrier). Increase temperature or select reactive pairs.',
        avgEa
      );
    }

    const scale = this.estimateReactionScale(mixture.components);
    const deltaG = totalEnthalpy - (mixture.temperature * totalEntropy) / 1000;
    const tempChange = this.calculateRealisticTemperatureChange(totalEnthalpy * scale, mixture.components, mixture.temperature);
    const finalTemp = Math.max(1, mixture.temperature + tempChange);

    if (totalEnthalpy < -250) {
      visual_effects.push({ type: 'heat', intensity: 1.3, color: '#F97316', duration: 4500 });
    }

    return {
      balancedEquation: equations.join(' ; '),
      reactionType: 'Direct Binary Synthesis',
      products,
      energy_change: Number(totalEnthalpy.toFixed(2)),
      entropy_change: Number(totalEntropy.toFixed(2)),
      gibbs_free_energy: Number(deltaG.toFixed(2)),
      spontaneous: deltaG < 0,
      activation_energy: avgEa,
      rate_constant: this.calculateArrheniusRate(avgEa, mixture.temperature, mixture.pressure),
      temperature_change: Number(tempChange.toFixed(2)),
      phase_transitions: this.checkPhaseTransitions({ ...mixture, temperature: finalTemp }),
      hazards: [...new Set(hazards)],
      visual_effects,
      notes: [`Predicted via IUPAC electronegativity ordering and Hess's-Law thermochemistry.`],
    };
  }

  private emptyNoReaction(mixture: MixtureState, note: string, activationEnergy = 0): ReactionResult {
    return {
      balancedEquation: 'No net chemical reaction',
      reactionType: 'Physical Mixture',
      products: mixture.components.map((c) => {
        const formula = c.element?.symbol ?? c.compound?.formula ?? 'Unknown';
        const name = c.element?.name ?? c.compound?.name ?? formula;
        return {
          formula,
          name,
          mass: c.mass,
          moles: c.moles,
          color: c.element?.cpk_color ?? c.compound?.color ?? '#94A3B8',
          phase: c.element?.phase_at_stp ?? c.compound?.phase_at_stp ?? 'solid',
          description: name,
        };
      }),
      energy_change: 0,
      entropy_change: 0,
      gibbs_free_energy: 0,
      spontaneous: false,
      activation_energy: activationEnergy,
      rate_constant: 0,
      temperature_change: 0,
      phase_transitions: this.checkPhaseTransitions(mixture),
      hazards: [],
      visual_effects: [],
      notes: [note],
    };
  }

  private estimateReactionScale(components: MixtureComponentState[]): number {
    const validMoles = components.map((c) => c.moles).filter((m) => m > 0);
    if (validMoles.length === 0) return 0.1;
    return Math.max(0.01, Math.min(...validMoles));
  }

  private calculateArrheniusRate(eaKJ: number, tempK: number, pressureAtm: number): number {
    const safeT = Math.max(10, tempK);
    const A = 1e6 * Math.pow(Math.max(0.1, pressureAtm), 0.35);
    const k = A * Math.exp((-eaKJ * 1000) / (R_JOULES * safeT));
    return Number(k.toExponential(3));
  }

  private calculateRealisticTemperatureChange(
    heatReleasedKJ: number,
    components: MixtureComponentState[],
    currentTempK: number
  ): number {
    // Heat capacity of vessel contents + borosilicate calorimeter thermal mass (~220 J/K)
    let heatCapacityJK = 220;
    for (const c of components) {
      const cp = c.element?.specific_heat ?? 1.8;
      heatCapacityJK += Math.max(0, c.mass) * cp;
    }
    const qJoules = -heatReleasedKJ * 1000;
    const rawDeltaT = qJoules / heatCapacityJK;
    // Clamp physically: never drop below 1 K or exceed +2400 K in a single step
    const minDeltaT = -(currentTempK - 1);
    return Math.max(minDeltaT, Math.min(2400, rawDeltaT));
  }

  private getPreferredOxidationState(element: Element, wantPositive: boolean): number {
    const states = element.oxidation_states ?? [];
    if (wantPositive) {
      const pos = states.filter((s) => s > 0);
      if (pos.length === 0) return 0;
      if (element.symbol === 'Fe') return 3;
      if (element.symbol === 'Cu') return 2;
      if (element.symbol === 'C') return 4;
      if (element.symbol === 'S') return 4;
      return pos[0];
    }
    const neg = states.filter((s) => s < 0);
    if (neg.length === 0) return 0;
    return neg[neg.length - 1]; // closest to zero negative oxidation state (e.g., -1 for Cl, -2 for O)
  }

  private gcd(a: number, b: number): number {
    return b === 0 ? a : this.gcd(b, a % b);
  }

  private predictProductColor(cation: Element, anion: Element, bonding: BondingInfo): string {
    if (cation.symbol === 'Cu') return anion.symbol === 'O' ? '#1E293B' : '#0EA5E9';
    if (cation.symbol === 'Fe') return anion.symbol === 'O' ? '#B45309' : '#64748B';
    if (cation.symbol === 'Au') return '#F59E0B';
    if (bonding.bond_type === 'ionic') return '#F8FAFC';
    if (bonding.bond_type === 'metallic') return '#94A3B8';
    return '#BAE6FD';
  }

  checkPhaseTransitions(mixture: MixtureState): PhaseTransition[] {
    const transitions: PhaseTransition[] = [];
    for (const component of mixture.components) {
      if (component.element) {
        const el = component.element;
        if (el.melting_point !== null && el.boiling_point !== null) {
          const currentPhase = this.determinePhase(
            mixture.temperature,
            mixture.pressure,
            el.melting_point,
            el.boiling_point
          );
          if (currentPhase !== el.phase_at_stp) {
            transitions.push({ substance: el.symbol, from: el.phase_at_stp, to: currentPhase });
          }
        }
      } else if (component.compound) {
        const cmp = component.compound;
        const mp = cmp.properties.melting_point;
        const bp = cmp.properties.boiling_point;
        if (mp !== undefined && bp !== undefined) {
          const currentPhase = this.determinePhase(mixture.temperature, mixture.pressure, mp, bp);
          if (currentPhase !== cmp.phase_at_stp) {
            transitions.push({ substance: cmp.formula, from: cmp.phase_at_stp, to: currentPhase });
          }
        }
      }
    }
    return transitions;
  }

  determinePhase(
    temperature: number,
    pressure: number,
    meltingPoint: number,
    boilingPoint: number
  ): PhaseType {
    const pFactor = Math.max(0.01, pressure);
    const adjustedMelting = meltingPoint * Math.pow(pFactor, 0.03);
    const adjustedBoiling = boilingPoint * Math.pow(pFactor, 0.12);

    if (temperature < adjustedMelting) return 'solid';
    if (temperature < adjustedBoiling) return 'liquid';
    return 'gas';
  }

  calculateIdealGasProperties(mixture: MixtureState) {
    const totalMoles = mixture.components.reduce((sum, c) => sum + c.moles, 0);
    if (totalMoles === 0) return { pressure: 0, volume: mixture.volume, density: 0, moles: 0 };

    const calculatedPressureAtm = (totalMoles * 0.082057 * mixture.temperature) / Math.max(0.01, mixture.volume);
    const totalMass = mixture.components.reduce((sum, c) => sum + c.mass, 0);
    const density = totalMass / Math.max(0.01, mixture.volume);

    return {
      pressure: calculatedPressureAtm,
      volume: mixture.volume,
      density,
      moles: totalMoles,
    };
  }

  calculateGibbsFreeEnergy(enthalpyKJ: number, entropyJ: number, temperatureK: number): number {
    return enthalpyKJ - (temperatureK * entropyJ) / 1000;
  }

  predictSpontaneity(gibbsEnergyKJ: number): boolean {
    return gibbsEnergyKJ < 0;
  }

  calculateEquilibriumConstant(gibbsEnergyKJ: number, temperatureK: number): number {
    const exponent = (-gibbsEnergyKJ * 1000) / (R_JOULES * Math.max(1, temperatureK));
    return Math.exp(Math.max(-500, Math.min(500, exponent)));
  }
}

export const chemistryEngine = new ChemistryEngine();
