import { FunctionalGroupInfo, IsomerInfo, OrganicPathway } from '../types/chemistry';

export const FUNCTIONAL_GROUPS_CATALOG: FunctionalGroupInfo[] = [
  { id: 'alkane', name: 'Alkane (C–C)', pattern: 'C–C / C–H', formulaHint: 'CnH2n+2', suffix: '-ane', polarity: 'nonpolar', characteristicIR: '2850–2970 cm⁻¹ (C–H)', exampleName: 'Butane', exampleFormula: 'C4H10' },
  { id: 'alkene', name: 'Alkene (C=C)', pattern: 'C=C', formulaHint: 'R₂C=CR₂', suffix: '-ene', polarity: 'nonpolar', characteristicIR: '1640–1680 cm⁻¹ (C=C)', exampleName: 'Ethylene', exampleFormula: 'C2H4' },
  { id: 'alkyne', name: 'Alkyne (C≡C)', pattern: 'C≡C', formulaHint: 'RC≡CR', suffix: '-yne', polarity: 'nonpolar', characteristicIR: '2100–2260 cm⁻¹ (C≡C)', exampleName: 'Acetylene', exampleFormula: 'C2H2' },
  { id: 'aromatic', name: 'Aromatic Ring (Arene)', pattern: 'c1ccccc1', formulaHint: 'C₆H₅–R', suffix: '-benzene', polarity: 'nonpolar', characteristicIR: '1450–1600 cm⁻¹ (ring)', exampleName: 'Benzene', exampleFormula: 'C6H6' },
  { id: 'alcohol', name: 'Alcohol (–OH)', pattern: 'R–OH', formulaHint: 'R–OH', suffix: '-ol', polarity: 'strongly polar', characteristicIR: '3200–3550 cm⁻¹ (broad O–H)', exampleName: 'Ethanol', exampleFormula: 'C2H5OH' },
  { id: 'phenol', name: 'Phenol (Ar–OH)', pattern: 'Ar–OH', formulaHint: 'C₆H₅OH', suffix: '-phenol', polarity: 'strongly polar', characteristicIR: '3200–3500 cm⁻¹ + 1600 cm⁻¹', exampleName: 'Phenol', exampleFormula: 'C6H6O' },
  { id: 'ether', name: 'Ether (R–O–R)', pattern: 'C–O–C', formulaHint: 'R–O–R′', suffix: 'alkoxy- / ether', polarity: 'moderately polar', characteristicIR: '1050–1150 cm⁻¹ (C–O–C)', exampleName: 'Diethyl Ether', exampleFormula: 'C4H10O' },
  { id: 'aldehyde', name: 'Aldehyde (–CHO)', pattern: 'R–CH=O', formulaHint: 'RCHO', suffix: '-al', polarity: 'polar', characteristicIR: '1720–1740 cm⁻¹ + 2720 cm⁻¹', exampleName: 'Acetaldehyde', exampleFormula: 'C2H4O' },
  { id: 'ketone', name: 'Ketone (C=O)', pattern: 'R–CO–R′', formulaHint: 'RCOR′', suffix: '-one', polarity: 'polar', characteristicIR: '1705–1725 cm⁻¹ (C=O)', exampleName: 'Acetone', exampleFormula: 'C3H6O' },
  { id: 'carboxylic_acid', name: 'Carboxylic Acid (–COOH)', pattern: 'R–C(=O)OH', formulaHint: 'RCOOH', suffix: '-oic acid', polarity: 'strongly polar', characteristicIR: '1700–1725 + broad 2500–3300 cm⁻¹', exampleName: 'Acetic Acid', exampleFormula: 'CH3COOH' },
  { id: 'ester', name: 'Ester (–COOR)', pattern: 'R–C(=O)O–R′', formulaHint: 'RCOOR′', suffix: '-oate', polarity: 'polar', characteristicIR: '1735–1750 cm⁻¹ (C=O)', exampleName: 'Ethyl Acetate', exampleFormula: 'C4H8O2' },
  { id: 'amine', name: 'Amine (–NH₂)', pattern: 'R–NH₂', formulaHint: 'RNH₂', suffix: '-amine', polarity: 'polar', characteristicIR: '3300–3500 cm⁻¹ (N–H)', exampleName: 'Methylamine', exampleFormula: 'CH3NH2' },
  { id: 'amide', name: 'Amide (–CONH₂)', pattern: 'R–C(=O)NH₂', formulaHint: 'RCONH₂', suffix: '-amide', polarity: 'strongly polar', characteristicIR: '1640–1690 cm⁻¹ (amide I)', exampleName: 'Urea', exampleFormula: 'CH4N2O' },
  { id: 'halide', name: 'Alkyl / Aryl Halide', pattern: 'R–X (F,Cl,Br,I)', formulaHint: 'RX', suffix: 'fluoro-/chloro-/bromo-', polarity: 'moderately polar', characteristicIR: '500–850 cm⁻¹ (C–X)', exampleName: 'Bromoethane', exampleFormula: 'C2H5Br' },
  { id: 'nitro', name: 'Nitro Group (–NO₂)', pattern: 'R–NO₂', formulaHint: 'RNO₂', suffix: 'nitro-', polarity: 'strongly polar', characteristicIR: '1515–1560 & 1345 cm⁻¹', exampleName: 'Nitrobenzene', exampleFormula: 'C6H5NO2' },
  { id: 'nitrile', name: 'Nitrile (–C≡N)', pattern: 'R–C≡N', formulaHint: 'RCN', suffix: '-nitrile', polarity: 'strongly polar', characteristicIR: '2210–2260 cm⁻¹ (C≡N)', exampleName: 'Acetonitrile', exampleFormula: 'CH3CN' },
];

export const ISOMER_SETS: Record<string, IsomerInfo[]> = {
  C4H10: [
    { name: 'n-Butane', formula: 'C4H10', smiles: 'CCCC', isomerType: 'constitutional', boilingPointK: 272.7, notes: 'Straight 4-carbon chain; stronger London dispersion forces.' },
    { name: 'Isobutane (2-Methylpropane)', formula: 'C4H10', smiles: 'CC(C)C', isomerType: 'constitutional', boilingPointK: 261.4, notes: 'Branched compact shape lowers surface contact and boiling point.' },
  ],
  C2H6O: [
    { name: 'Ethanol', formula: 'C2H6O', smiles: 'CCO', isomerType: 'constitutional', boilingPointK: 351.5, notes: 'Hydrogen-bonding –OH group makes it a liquid at STP.' },
    { name: 'Dimethyl Ether', formula: 'C2H6O', smiles: 'COC', isomerType: 'constitutional', boilingPointK: 248.4, notes: 'No O–H bond → no H-bond donor → gas at room temperature!' },
  ],
  C4H8: [
    { name: '(E)-But-2-ene (trans)', formula: 'C4H8', smiles: 'C/C=C/C', isomerType: 'geometric (E/Z)', boilingPointK: 274.0, notes: 'Methyl groups on opposite sides; lower steric strain, zero dipole.' },
    { name: '(Z)-But-2-ene (cis)', formula: 'C4H8', smiles: 'C/C=C\\C', isomerType: 'geometric (E/Z)', boilingPointK: 276.9, notes: 'Methyl groups on same side; net dipole 0.33 D raises boiling point.' },
    { name: 'But-1-ene', formula: 'C4H8', smiles: 'CCC=C', isomerType: 'constitutional', boilingPointK: 266.9, notes: 'Terminal double bond isomer.' },
  ],
  C3H6O3: [
    { name: '(S)-(+)-Lactic Acid', formula: 'C3H6O3', smiles: 'C[C@H](O)C(=O)O', isomerType: 'enantiomer (R/S)', boilingPointK: 395.0, notes: 'Biologically active enantiomer produced in human muscle glycolysis.' },
    { name: '(R)-(−)-Lactic Acid', formula: 'C3H6O3', smiles: 'C[C@@H](O)C(=O)O', isomerType: 'enantiomer (R/S)', boilingPointK: 395.0, notes: 'Non-superimposable mirror image; rotates plane-polarized light oppositely.' },
  ],
  C6H12: [
    { name: 'Cyclohexane (Chair)', formula: 'C6H12', smiles: 'C1CCCCC1', isomerType: 'conformational', boilingPointK: 353.9, notes: 'Zero angle strain and staggered bonds — lowest energy conformer.' },
    { name: 'Cyclohexane (Boat)', formula: 'C6H12', smiles: 'C1CCCCC1', isomerType: 'conformational', boilingPointK: 353.9, notes: '+29 kJ/mol higher due to flagpole H–H repulsion & eclipsing strain.' },
  ],
};

export const ORGANIC_PATHWAYS: OrganicPathway[] = [
  {
    id: 'sn2',
    name: 'SN2 Bimolecular Nucleophilic Substitution',
    mechanismType: 'SN2',
    rateLaw: 'Rate = k [R–X][Nu⁻]',
    stereochemistry: '100% Walden Inversion (backside attack)',
    conditions: 'Primary substrate + strong nucleophile (OH⁻, CN⁻) + polar aprotic solvent (DMSO/Acetone)',
    overallEquation: 'HO⁻ + CH₃CH₂Br → CH₃CH₂OH + Br⁻',
    steps: [
      { title: 'Reactant Approach', description: 'Hydroxide nucleophile approaches the electrophilic α-carbon 180° opposite the C–Br bond (σ* antibonding lobe).', reactantsLabel: 'HO⁻ + CH₃CH₂–Br', productsLabel: 'Collision complex', electronFlow: 'Lone pair on O → σ*(C–Br)', energyKJ: 0 },
      { title: 'Pentacoordinate Transition State [‡]', description: 'Simultaneous C–O bond formation and C–Br bond cleavage in a trigonal bipyramidal planar transition state.', reactantsLabel: '[HO···CH₂(CH₃)···Br]⁻‡', productsLabel: 'Inverting umbrella geometry', electronFlow: 'C–Br σ electrons → Br⁻', energyKJ: 72, isTransitionState: true },
      { title: 'Leaving Group Departure & Inversion', description: 'Bromide departs cleanly, yielding ethanol with complete stereochemical inversion.', reactantsLabel: 'Transition state collapse', productsLabel: 'CH₃CH₂OH + Br⁻', electronFlow: 'C–O bond fully formed', energyKJ: -42 },
    ],
  },
  {
    id: 'sn1',
    name: 'SN1 Unimolecular Nucleophilic Substitution',
    mechanismType: 'SN1',
    rateLaw: 'Rate = k [R₃C–X] (first-order)',
    stereochemistry: 'Racemization (~50:50 R/S mixture)',
    conditions: 'Tertiary substrate + weak nucleophile (H₂O/ROH) + polar protic solvent',
    overallEquation: '(CH₃)₃C–Br + H₂O → (CH₃)₃C–OH + HBr',
    steps: [
      { title: 'Rate-Determining Ionization [TS1]', description: 'C–Br bond heterolytically cleaves to form a planar sp² tertiary carbocation stabilized by hyperconjugation.', reactantsLabel: '(CH₃)₃C–Br', productsLabel: '(CH₃)₃C⁺ + Br⁻', electronFlow: 'C–Br bond pair → Br⁻', energyKJ: 88, isTransitionState: true },
      { title: 'Planar Carbocation Intermediate', description: 'Trigonal planar empty p-orbital is equally accessible from top and bottom faces.', reactantsLabel: '(CH₃)₃C⁺ (planar sp²)', productsLabel: 'Solvated intermediate', electronFlow: 'Empty 2p orbital awaits Nu', energyKJ: 44 },
      { title: 'Nucleophilic Capture & Deprotonation', description: 'Water attacks either face followed by rapid proton transfer to yield tert-butanol.', reactantsLabel: '(CH₃)₃C⁺ + H₂O', productsLabel: '(CH₃)₃C–OH + H₃O⁺', electronFlow: 'H₂O lone pair → C⁺', energyKJ: -28 },
    ],
  },
  {
    id: 'e2',
    name: 'E2 Concerted β-Elimination',
    mechanismType: 'E2',
    rateLaw: 'Rate = k [R–X][Base]',
    stereochemistry: 'Stereospecific anti-periplanar (180° dihedral)',
    conditions: 'Strong bulky base (t-BuO⁻ / EtO⁻) + heat',
    overallEquation: 'CH₃CH₂Br + EtO⁻ → CH₂=CH₂ + EtOH + Br⁻',
    steps: [
      { title: 'Anti-Periplanar Alignment', description: 'β-Hydrogen and Br leaving group align 180° anti-periplanar for optimal p-orbital overlap.', reactantsLabel: 'EtO⁻ + H–CH₂–CH₂–Br', productsLabel: 'Aligned conformer', electronFlow: 'Base targets β-H', energyKJ: 0 },
      { title: 'Concerted Elimination [‡]', description: 'Base abstracts β-proton as C–H electrons collapse into the C=C π-bond and expel Br⁻ simultaneously.', reactantsLabel: '[EtO···H···CH₂=CH₂···Br]⁻‡', productsLabel: 'Forming π-bond', electronFlow: 'O⁻→H, C–H→C=C, C–Br→Br⁻', energyKJ: 78, isTransitionState: true },
      { title: 'Alkene Product (Zaitsev)', description: 'Ethylene gas, ethanol, and bromide ion separate.', reactantsLabel: 'TS collapse', productsLabel: 'CH₂=CH₂ + EtOH + Br⁻', electronFlow: 'π-bond complete', energyKJ: -22 },
    ],
  },
  {
    id: 'e1',
    name: 'E1 Unimolecular Elimination',
    mechanismType: 'E1',
    rateLaw: 'Rate = k [R₃C–X]',
    stereochemistry: 'Non-stereospecific (favors trans / Zaitsev alkene)',
    conditions: 'Tertiary halide + weak base + heat (polar protic)',
    overallEquation: '(CH₃)₃C–Br —[Δ]→ (CH₃)₂C=CH₂ + HBr',
    steps: [
      { title: 'Carbocation Formation [TS1]', description: 'Slow heterolytic departure of bromide forms a stable tertiary carbocation.', reactantsLabel: '(CH₃)₃C–Br', productsLabel: '(CH₃)₃C⁺ + Br⁻', electronFlow: 'C–Br → Br⁻', energyKJ: 86, isTransitionState: true },
      { title: 'Carbocation Intermediate', description: 'Planar carbocation sits in a local energy well.', reactantsLabel: '(CH₃)₃C⁺', productsLabel: 'Intermediate', electronFlow: 'β C–H hyperconjugation', energyKJ: 45 },
      { title: 'β-Proton Abstraction', description: 'Weak solvent base removes a β-proton to yield isobutylene.', reactantsLabel: '(CH₃)₃C⁺ + H₂O', productsLabel: '(CH₃)₂C=CH₂ + H₃O⁺', electronFlow: 'C–H electrons → C=C π', energyKJ: -14 },
    ],
  },
  {
    id: 'esterification',
    name: 'Fischer Esterification',
    mechanismType: 'Esterification',
    rateLaw: 'Rate = k [RCOOH][R′OH][H⁺]',
    stereochemistry: 'Retention of alcohol stereocenter',
    conditions: 'Carboxylic acid + Alcohol + catalytic H₂SO₄ + reflux (355 K)',
    overallEquation: 'CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O',
    steps: [
      { title: 'Carbonyl Protonation', description: 'Acid catalyst protonates carbonyl oxygen, activating the carbonyl carbon toward nucleophilic attack.', reactantsLabel: 'CH₃COOH + H⁺', productsLabel: 'CH₃C(OH)₂⁺', electronFlow: 'C=O lone pair → H⁺', energyKJ: 22 },
      { title: 'Tetrahedral Intermediate [‡]', description: 'Ethanol attacks the activated carbonyl carbon creating a tetrahedral oxonium intermediate.', reactantsLabel: 'CH₃C(OH)₂⁺ + C₂H₅OH', productsLabel: 'Tetrahedral adduct', electronFlow: 'EtOH O → C⁺', energyKJ: 62, isTransitionState: true },
      { title: 'Dehydration to Ester', description: 'Proton transfer and loss of H₂O reform the C=O bond yielding fruity ethyl acetate.', reactantsLabel: 'Tetrahedral collapse', productsLabel: 'CH₃COOC₂H₅ + H₂O', electronFlow: 'O lone pair → C=O, –H₂O', energyKJ: -4 },
    ],
  },
  {
    id: 'addition',
    name: 'Alkene Electrophilic Addition (Markovnikov)',
    mechanismType: 'Addition',
    rateLaw: 'Rate = k [Alkene][H–Br]',
    stereochemistry: 'Syn + Anti mixture via planar carbocation',
    conditions: 'Propene + HBr at 298 K',
    overallEquation: 'CH₃CH=CH₂ + HBr → CH₃CH(Br)CH₃',
    steps: [
      { title: 'π-Bond Protonation [TS1]', description: 'Nucleophilic π electrons attack H–Br, adding H to the less-substituted terminal carbon (Markovnikov rule).', reactantsLabel: 'CH₃CH=CH₂ + H–Br', productsLabel: 'CH₃CH⁺CH₃ + Br⁻', electronFlow: 'C=C π → H, H–Br → Br⁻', energyKJ: 64, isTransitionState: true },
      { title: 'Secondary Carbocation', description: 'More substituted secondary carbocation is stabilized by two adjacent methyl groups.', reactantsLabel: 'CH₃CH⁺CH₃', productsLabel: 'Intermediate', electronFlow: 'Empty p orbital at C2', energyKJ: 30 },
      { title: 'Bromide Capture', description: 'Bromide attacks the carbocation rapidly to give 2-bromopropane.', reactantsLabel: 'CH₃CH⁺CH₃ + Br⁻', productsLabel: 'CH₃CH(Br)CH₃', electronFlow: 'Br⁻ → C2⁺', energyKJ: -58 },
    ],
  },
  {
    id: 'combustion',
    name: 'Complete Hydrocarbon Combustion',
    mechanismType: 'Combustion',
    rateLaw: 'Chain-branching radical kinetics',
    stereochemistry: 'Complete C–C and C–H cleavage',
    conditions: 'O₂ excess + ignition > 750 K',
    overallEquation: 'CH₄ + 2 O₂ → CO₂ + 2 H₂O',
    steps: [
      { title: 'Radical Initiation [‡]', description: 'Thermal collision cleaves C–H forming methyl (•CH₃) and hydroperoxyl radicals.', reactantsLabel: 'CH₄ + O₂', productsLabel: '•CH₃ + HOO•', electronFlow: 'Homolytic cleavage', energyKJ: 150, isTransitionState: true },
      { title: 'Propagation via Formaldehyde & CO', description: 'Sequential oxidation steps convert •CH₃ → CH₂O → CO + •OH radicals.', reactantsLabel: '•CH₃ + O₂', productsLabel: 'CO + H₂O + •OH', electronFlow: 'Radical oxygen transfer', energyKJ: -260 },
      { title: 'Final Oxidation to CO₂ & H₂O', description: 'CO + •OH → CO₂ + •H completes the thermodynamic descent to -890.4 kJ/mol.', reactantsLabel: 'CO + •OH', productsLabel: 'CO₂ + 2 H₂O', electronFlow: 'Strong C=O & O–H formation', energyKJ: -890 },
    ],
  },
  {
    id: 'polymerization',
    name: 'Free-Radical Vinyl Polymerization',
    mechanismType: 'Polymerization',
    rateLaw: 'Rate = kp [M] (kd f [I] / kt)^0.5',
    stereochemistry: 'Atactic polyethylene / polystyrene chain',
    conditions: 'Ethylene monomer + peroxide initiator (RO–OR) + heat',
    overallEquation: 'n CH₂=CH₂ → –(CH₂–CH₂)ₙ–',
    steps: [
      { title: 'Initiator Homolysis [‡]', description: 'Peroxide O–O bond splits homolytically into two alkoxy radicals (2 RO•).', reactantsLabel: 'RO–OR', productsLabel: '2 RO•', electronFlow: 'Fishhook homolysis', energyKJ: 118, isTransitionState: true },
      { title: 'Chain Propagation', description: 'Radical adds to ethylene π-bond generating a new carbon radical that adds hundreds of monomers.', reactantsLabel: 'RO• + n CH₂=CH₂', productsLabel: 'RO–(CH₂CH₂)ₙ•', electronFlow: 'Head-to-tail radical addition', energyKJ: -45 },
      { title: 'Radical Termination', description: 'Two growing polymer chains combine or disproportionate into stable high-MW polyethylene.', reactantsLabel: '2 R–(CH₂CH₂)ₙ•', productsLabel: 'Polyethylene macromolecule', electronFlow: 'Radical-radical coupling', energyKJ: -102 },
    ],
  },
];

const ALKANE_ROOTS = ['', 'meth', 'eth', 'prop', 'but', 'pent', 'hex', 'hept', 'oct', 'non', 'dec'];

export class OrganicEngine {
  getFunctionalGroups(): FunctionalGroupInfo[] {
    return FUNCTIONAL_GROUPS_CATALOG;
  }

  getPathways(): OrganicPathway[] {
    return ORGANIC_PATHWAYS;
  }

  getIsomerSets(): Record<string, IsomerInfo[]> {
    return ISOMER_SETS;
  }

  detectFunctionalGroups(input: string): FunctionalGroupInfo[] {
    const s = input.trim();
    if (!s) return [];
    const detected = new Set<string>();

    if (/c1ccccc1|C6H5|C6H6/i.test(s)) detected.add('aromatic');
    if (/C\(=O\)O(?!C)|COOH/i.test(s)) detected.add('carboxylic_acid');
    else if (/C\(=O\)OC|COOC/i.test(s)) detected.add('ester');
    else if (/C\(=O\)N|CONH/i.test(s)) detected.add('amide');
    else if (/C=O|CHO|CO/i.test(s)) {
      if (/CHO|C=O$/.test(s)) detected.add('aldehyde');
      else if (/C\(=O\)C/.test(s)) detected.add('ketone');
    }
    if (/C#N|CN/.test(s)) detected.add('nitrile');
    if (/NO2|\[N\+\]\(=O\)\[O-\]/i.test(s)) detected.add('nitro');
    if (/C#C/.test(s)) detected.add('alkyne');
    if (/C=C/.test(s)) detected.add('alkene');
    if (/(OH|O$)/.test(s) && !detected.has('carboxylic_acid') && !detected.has('ester')) {
      detected.add(detected.has('aromatic') ? 'phenol' : 'alcohol');
    }
    if (/COC|C-O-C/.test(s) && !detected.has('ester')) detected.add('ether');
    if (/NH2|N(?!O)/.test(s) && !detected.has('amide') && !detected.has('nitrile') && !detected.has('nitro')) detected.add('amine');
    if (/(F|Cl|Br|I)/.test(s)) detected.add('halide');
    if (detected.size === 0 && /C/.test(s)) detected.add('alkane');

    return FUNCTIONAL_GROUPS_CATALOG.filter((fg) => detected.has(fg.id));
  }

  buildIUPACName(params: {
    carbonCount: number;
    bondType: 'single' | 'double' | 'triple';
    functionalGroup: 'none' | 'alcohol' | 'aldehyde' | 'ketone' | 'carboxylic_acid' | 'amine' | 'chloro' | 'bromo';
    substituentPos?: number;
  }): { iupacName: string; formula: string; smiles: string; molarMass: number } {
    const n = Math.max(1, Math.min(10, Math.round(params.carbonCount)));
    const root = ALKANE_ROOTS[n] ?? `C${n}`;
    const pos = Math.max(1, Math.min(n, params.substituentPos ?? 1));

    const infix = params.bondType === 'double' && n >= 2 ? 'en' : params.bondType === 'triple' && n >= 2 ? 'yn' : 'an';
    let hCount = params.bondType === 'double' && n >= 2 ? 2 * n : params.bondType === 'triple' && n >= 2 ? 2 * n - 2 : 2 * n + 2;
    let oCount = 0;
    let nCount = 0;
    let clCount = 0;
    let brCount = 0;

    let name = `${root}${infix}e`;
    let smiles = 'C'.repeat(n);
    if (params.bondType === 'double' && n >= 2) smiles = 'C=C' + 'C'.repeat(n - 2);
    if (params.bondType === 'triple' && n >= 2) smiles = 'C#C' + 'C'.repeat(n - 2);

    switch (params.functionalGroup) {
      case 'alcohol':
        name = n <= 2 ? `${root}${infix}ol` : `${root}${infix}-${pos}-ol`;
        oCount = 1;
        smiles += 'O';
        break;
      case 'aldehyde':
        name = `${root}${infix}al`;
        hCount = Math.max(2, hCount - 2);
        oCount = 1;
        smiles += '=O';
        break;
      case 'ketone':
        name = n >= 3 ? `${root}${infix}-${Math.max(2, Math.min(n - 1, pos))}-one` : 'propan-2-one (min 3 carbons)';
        hCount = Math.max(2, hCount - 2);
        oCount = 1;
        smiles = n >= 3 ? 'CC(=O)' + 'C'.repeat(n - 2) : 'CC(=O)C';
        break;
      case 'carboxylic_acid':
        name = `${root}${infix}oic acid`;
        hCount = Math.max(2, hCount - 2);
        oCount = 2;
        smiles += '(=O)O';
        break;
      case 'amine':
        name = n <= 2 ? `${root}${infix}amine` : `${root}${infix}-${pos}-amine`;
        hCount += 1;
        nCount = 1;
        smiles += 'N';
        break;
      case 'chloro':
        name = n <= 2 ? `chloro${root}${infix}e` : `${pos}-chloro${root}${infix}e`;
        hCount = Math.max(1, hCount - 1);
        clCount = 1;
        smiles += 'Cl';
        break;
      case 'bromo':
        name = n <= 2 ? `bromo${root}${infix}e` : `${pos}-bromo${root}${infix}e`;
        hCount = Math.max(1, hCount - 1);
        brCount = 1;
        smiles += 'Br';
        break;
      default:
        break;
    }

    const formula =
      `C${n > 1 ? n : ''}H${hCount > 1 ? hCount : ''}` +
      (oCount > 0 ? `O${oCount > 1 ? oCount : ''}` : '') +
      (nCount > 0 ? `N${nCount > 1 ? nCount : ''}` : '') +
      (clCount > 0 ? `Cl${clCount > 1 ? clCount : ''}` : '') +
      (brCount > 0 ? `Br${brCount > 1 ? brCount : ''}` : '');

    const molarMass = Number(
      (n * 12.011 + hCount * 1.008 + oCount * 15.999 + nCount * 14.007 + clCount * 35.453 + brCount * 79.904).toFixed(3)
    );

    return {
      iupacName: name.charAt(0).toUpperCase() + name.slice(1),
      formula,
      smiles,
      molarMass,
    };
  }
}

export const organicEngine = new OrganicEngine();
