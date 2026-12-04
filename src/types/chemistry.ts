// Canonical domain types for Quantum Chemistry Laboratory
// Shared contract across scientific engines, 3D/WebXR renderers, and UI panels

export type PhaseType = 'solid' | 'liquid' | 'gas';
export type ExtendedPhaseType = PhaseType | 'mixed';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';
export type StructureType = 'organic' | 'inorganic' | 'coordination';
export type GroupBlock = 's' | 'p' | 'd' | 'f';

export interface EmissionLine {
  wavelength: number; // nm (380-780 visible, plus UV/IR lines)
  intensity: number;  // 0..1 relative intensity
  color: string;      // CSS hex
  transition?: string;
}

export interface Element {
  id: number; // Atomic number Z (1..118)
  symbol: string;
  name: string;
  atomic_mass: number;
  electron_config: string;
  electronegativity: number | null;
  ionization_energy: number; // kJ/mol
  electron_affinity: number; // kJ/mol
  atomic_radius: number | null; // pm
  melting_point: number | null; // K
  boiling_point: number | null; // K
  density: number | null; // g/cm^3 (or g/L for gases)
  specific_heat: number | null; // J/(g*K)
  thermal_conductivity: number | null; // W/(m*K)
  oxidation_states: number[];
  crystal_structure: string | null;
  magnetic_properties: string;
  color: string;
  phase_at_stp: PhaseType;
  group_block: GroupBlock;
  period: number;
  group_number: number | null;
  is_radioactive: boolean;
  half_life: number | null;
  // Enriched scientific visual & quantum properties
  cpk_color: string;
  covalent_radius: number; // pm
  valence_electrons: number;
  flame_color?: string;
  emission_lines?: EmissionLine[];
}

export interface Atom3D {
  id: number;
  element: string;
  x: number; // Angstroms
  y: number;
  z: number;
  formalCharge?: number;
  partialCharge?: number;
}

export interface Bond3D {
  from: number; // Atom3D.id
  to: number;   // Atom3D.id
  order: 1 | 2 | 3 | 1.5;
  length?: number; // Angstroms
}

export interface MoleculeProperties {
  boiling_point?: number; // K
  melting_point?: number; // K
  density?: number; // g/cm^3
  polarity?: 'polar' | 'nonpolar' | 'ionic' | string;
  soluble_in_water?: boolean;
  pka?: number;
  pkb?: number;
  dipole_moment?: number; // Debye
  ph?: number;
  [key: string]: unknown;
}

export interface MoleculeSafetyInfo {
  hazards?: string[];
  toxicity?: string;
  ghs?: string[];
  [key: string]: unknown;
}

export interface Molecule {
  id: string;
  name: string;
  iupac_name: string | null;
  formula: string;
  smiles: string | null;
  molecular_weight: number;
  structure_type: StructureType;
  geometry: string | null;
  bond_angles: number[];
  functional_groups: string[];
  properties: MoleculeProperties;
  safety_info: MoleculeSafetyInfo;
  created_at?: string;
  updated_at?: string;
}

export interface Compound3D extends Molecule {
  category: string;
  phase_at_stp: PhaseType;
  color: string; // Hex or CSS color name
  enthalpy_formation: number; // kJ/mol (ΔHf°)
  entropy: number;            // J/(mol·K) (S°)
  gibbs_energy: number;       // kJ/mol (ΔGf°)
  pka?: number;
  pkb?: number;
  atoms: Atom3D[];
  bonds: Bond3D[];
}

// Legacy Supabase table aliases kept for compatibility
export interface Compound {
  id: string;
  formula: string;
  name: string;
  molecular_mass: number;
  structure: unknown;
  melting_point: number;
  boiling_point: number;
  density: number;
  enthalpy_formation: number;
  entropy: number;
  gibbs_energy: number;
  solubility: Record<string, number>;
  color: string;
  hazards: string[];
  created_at?: string;
}

export interface Reaction {
  id: string;
  reaction_type: string;
  reactants: Array<{ formula: string; coefficient: number }>;
  products: Array<{ formula: string; coefficient: number }>;
  conditions: {
    temperature?: number;
    pressure?: number;
    catalyst?: string;
  };
  enthalpy_change: number;
  entropy_change: number;
  activation_energy: number;
  rate_constant: number;
  equilibrium_constant: number;
  is_reversible: boolean;
  created_at?: string;
}

export interface Experiment {
  id: string;
  user_id: string;
  title: string;
  description: string;
  temperature: number;
  pressure: number;
  volume: number;
  atmosphere: string;
  components?: Array<{ elementId?: number; compoundId?: string; mass: number; moles: number }>;
  results: ReactionResult | null;
  visual_state?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface MixtureComponent {
  id: string;
  experiment_id: string;
  element_id?: number;
  compound_id?: string;
  mass: number;
  moles: number;
  added_at: string;
  sequence: number;
}

export interface MixtureComponentState {
  element?: Element;
  compound?: Compound3D;
  mass: number;
  moles: number;
}

export interface MixtureState {
  components: MixtureComponentState[];
  temperature: number; // K
  pressure: number;    // atm
  volume: number;      // L
  atmosphere: string;  // 'air' | 'nitrogen' | 'oxygen' | 'argon' | 'vacuum' | 'CO2'
}

export type VisualEffectType =
  | 'color_change'
  | 'gas_evolution'
  | 'precipitate'
  | 'heat'
  | 'light'
  | 'explosion'
  | 'flame'
  | 'bubbles'
  | 'crystallization';

export interface VisualEffect {
  type: VisualEffectType;
  intensity: number; // 0..2
  color?: string;
  duration: number;  // ms
  label?: string;
}

export interface ReactionProduct {
  formula: string;
  name: string;
  mass: number;
  moles: number;
  color: string;
  phase: PhaseType;
  description?: string;
}

export interface PhaseTransition {
  substance: string;
  from: PhaseType;
  to: PhaseType;
}

export interface ReactionResult {
  balancedEquation: string;
  reactionType: string;
  products: ReactionProduct[];
  energy_change: number;       // ΔH in kJ/mol
  entropy_change: number;      // ΔS in J/(mol·K)
  gibbs_free_energy: number;   // ΔG in kJ/mol
  spontaneous: boolean;
  activation_energy: number;   // Ea in kJ/mol
  rate_constant: number;       // k (s^-1 or M^-1 s^-1)
  temperature_change: number;  // ΔT in K
  phase_transitions: PhaseTransition[];
  hazards: string[];
  visual_effects: VisualEffect[];
  notes: string[];
}

export interface BondingInfo {
  bond_type: 'ionic' | 'covalent' | 'metallic' | 'none';
  bond_strength: number; // kJ/mol
  polarity: number;      // 0..1
}

export interface RecipeIngredient {
  element_id?: number;
  compound_id?: string;
  mass: number;
  moles: number;
}

export interface Recipe {
  id: string;
  name: string;
  description: string;
  category: string;
  difficulty: DifficultyLevel;
  ingredients: RecipeIngredient[];
  temperature: number;
  pressure: number;
  volume: number;
  atmosphere: string;
  expected_products: Array<{ formula: string; description?: string; mass?: number }>;
  safety_notes: string[];
}

// --- Spectroscopy ---
export type SpectrumType = 'ir' | 'uv_vis' | 'nmr_1h' | 'nmr_13c' | 'mass_spec' | 'emission';

export interface SpectrumPeak {
  position: number;
  intensity: number; // 0..1
  width: number;
  assignment: string;
  multiplicity?: string;
  integration?: number;
  color?: string;
}

export interface Spectrum {
  type: SpectrumType;
  title: string;
  peaks: SpectrumPeak[];
  xAxis: { label: string; unit: string; inverted?: boolean };
  yAxis: { label: string; unit: string };
  range: { min: number; max: number };
  perceivedColor?: string;
  summary: string;
}

export interface SpectroscopyData {
  id: string;
  molecule_id: string;
  spectrum_type: SpectrumType;
  peaks: SpectrumPeak[];
  conditions: Record<string, unknown>;
}

// --- Quantum Mechanics ---
export interface SubshellFilling {
  name: string; // e.g. '1s', '3d'
  n: number;
  l: number;
  electrons: number;
  maxElectrons: number;
  energyEV: number;
  spins: Array<'up' | 'down'>;
}

export interface MolecularOrbitalLevel {
  name: string;
  type: 'bonding' | 'antibonding' | 'nonbonding';
  energyEV: number;
  electrons: number;
  isHOMO?: boolean;
  isLUMO?: boolean;
}

export interface MolecularOrbital {
  id: string;
  molecule_id: string;
  orbital_type: 'bonding' | 'antibonding' | 'nonbonding';
  energy_level: number;
  orbital_name: string;
  electron_count: number;
  visualization_data?: Record<string, unknown>;
}

export interface OrbitalSamplePoint {
  x: number;
  y: number;
  z: number;
  phase: 1 | -1;
  density: number; // 0..1 normalized |psi|^2
}

export interface QuantumAnalysis {
  subshells: SubshellFilling[];
  valenceElectrons: number;
  unpairedElectrons: number;
  magneticProperty: 'diamagnetic' | 'paramagnetic';
  zeff: number;
  molecularOrbitals: MolecularOrbitalLevel[];
  homoLumoGapEV: number;
  excitationWavelengthNm: number;
  bondOrder: number;
  hybridization: string;
  geometry: string;
  bondAngles: number[];
  dipoleMomentDebye: number;
}

// --- pH & Electrochemistry ---
export type IndicatorName = 'universal' | 'phenolphthalein' | 'bromothymol_blue' | 'methyl_orange' | 'litmus';

export interface AcidBaseProperties {
  pH: number;
  pOH: number;
  hydroniumConcentration: number;
  hydroxideConcentration: number;
  isAcidic: boolean;
  isBasic: boolean;
  isNeutral: boolean;
  indicatorColor: string;
}

export interface TitrationPoint {
  volumeAdded: number;
  pH: number;
  isEquivalencePoint: boolean;
  isHalfEquivalence?: boolean;
  indicatorColor: string;
}

export interface TitrationSummary {
  points: TitrationPoint[];
  initialPH: number;
  equivalenceVolumeML: number;
  equivalencePH: number;
  halfEquivalencePH: number | null;
  bufferRegion: [number, number] | null;
}

export interface BufferDesignResult {
  pH: number;
  bufferCapacity: number; // mol/(L·pH)
  ratioBaseToAcid: number;
  effectiveRange: [number, number];
  indicatorColor: string;
}

export interface HalfCellSpec {
  id: string;
  label: string;
  elementSymbol: string;
  oxidizedSpecies: string;
  reducedSpecies: string;
  reductionHalfEquation: string;
  standardPotentialV: number; // E° in Volts vs SHE
  electrons: number;
  electrodeColor: string;
  solutionColor: string;
  molarMass: number; // g/mol for Faraday electrolysis
}

export interface ElectrochemCellResult {
  anode: HalfCellSpec;
  cathode: HalfCellSpec;
  standardPotentialV: number;
  nernstPotentialV: number;
  electronsTransferred: number;
  gibbsFreeEnergyKJ: number;
  equilibriumConstant: number;
  spontaneous: boolean;
  overallEquation: string;
  mode: 'galvanic' | 'electrolytic';
  faradayMassGrams?: number;
}

// --- Organic Chemistry ---
export interface FunctionalGroupInfo {
  id: string;
  name: string;
  pattern: string;
  formulaHint: string;
  suffix: string;
  polarity: 'nonpolar' | 'moderately polar' | 'polar' | 'strongly polar';
  characteristicIR: string;
  exampleName: string;
  exampleFormula: string;
}

export interface IsomerInfo {
  name: string;
  formula: string;
  smiles: string;
  isomerType: 'constitutional' | 'geometric (E/Z)' | 'enantiomer (R/S)' | 'conformational';
  boilingPointK: number;
  notes: string;
}

export interface OrganicPathwayStep {
  title: string;
  description: string;
  reactantsLabel: string;
  productsLabel: string;
  electronFlow: string;
  energyKJ: number;
  isTransitionState?: boolean;
}

export interface OrganicPathway {
  id: string;
  name: string;
  mechanismType: 'SN2' | 'SN1' | 'E2' | 'E1' | 'Esterification' | 'Addition' | 'Combustion' | 'Polymerization';
  rateLaw: string;
  stereochemistry: string;
  conditions: string;
  overallEquation: string;
  steps: OrganicPathwayStep[];
}

// --- Machine Learning Reaction Predictor ---
export interface MLFeatureWeight {
  feature: string;
  value: number;
  contribution: number; // signed weight impact
  explanation: string;
}

export interface MLReactionPrediction {
  predictedClass: string;
  classProbabilities: Array<{ reactionClass: string; probability: number }>;
  spontaneityProbability: number;
  estimatedYieldPct: number;
  rateTier: 'instantaneous' | 'fast' | 'moderate' | 'slow' | 'negligible';
  activationEnergyKJ: number;
  suggestedConditions: {
    temperature: number;
    pressure: number;
    catalyst?: string;
    solvent?: string;
  };
  featureWeights: MLFeatureWeight[];
  predictedProducts: Array<{ formula: string; name: string; confidence: number }>;
  confidence: number;
}

// --- Multi-User Collaboration ---
export interface CollabPeer {
  id: string;
  name: string;
  color: string;
  activeTab: string;
  lastSeen: number;
}

export interface LabSnapshot {
  version: 1;
  roomId: string;
  updatedBy: string;
  updatedAt: number;
  components: Array<{ elementId?: number; compoundId?: string; mass: number }>;
  temperature: number;
  pressure: number;
  volume: number;
  atmosphere: string;
  selectedCompoundId?: string;
  activeTab?: string;
}

export interface CollabEvent {
  id: string;
  timestamp: number;
  peerName: string;
  peerColor: string;
  action: string;
}

// --- Educational Tutorials ---
export interface TutorialQuiz {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface TutorialStepValidation {
  type: 'select_elements' | 'set_temp_min' | 'run_reaction' | 'open_tab' | 'select_compound' | 'quiz';
  elementSymbols?: string[];
  minTempK?: number;
  tab?: string;
  compoundFormula?: string;
  quiz?: TutorialQuiz;
}

export interface TutorialStep {
  step: number;
  title: string;
  content: string;
  theoryCard?: string;
  safetyNote?: string;
  actionLabel: string;
  validation?: TutorialStepValidation;
}

export interface TutorialMission {
  id: string;
  title: string;
  description: string;
  difficulty_level: DifficultyLevel;
  category: 'general' | 'organic' | 'inorganic' | 'physical' | 'analytical' | 'electrochemistry';
  estimated_time: number;
  objectives: string[];
  prerequisites: string[];
  steps: TutorialStep[];
}

export type Tutorial = TutorialMission;

export interface UserProgress {
  id: string;
  user_id: string;
  tutorial_id: string;
  completed_steps: number[];
  completed: boolean;
  score: number | null;
  started_at: string;
  completed_at: string | null;
}
