import { Element, EmissionLine, GroupBlock, PhaseType } from '../types/chemistry';
import { getCPKColor } from '../lib/elementColors';

type RawElementTuple = [
  number,         // id
  string,         // symbol
  string,         // name
  number,         // atomic_mass
  string,         // electron_config
  number | null,  // electronegativity
  number,         // ionization_energy
  number,         // electron_affinity
  number | null,  // atomic_radius
  number | null,  // melting_point
  number | null,  // boiling_point
  number | null,  // density
  number | null,  // specific_heat
  number | null,  // thermal_conductivity
  number[],       // oxidation_states
  string | null,  // crystal_structure
  string,         // magnetic_properties
  string,         // color
  PhaseType,      // phase_at_stp
  GroupBlock,     // group_block
  number,         // period
  number | null,  // group_number
  boolean         // is_radioactive
];

const COVALENT_RADII: Record<number, number> = {
  1: 31, 2: 28, 3: 128, 4: 96, 5: 84, 6: 76, 7: 71, 8: 66, 9: 57, 10: 58,
  11: 166, 12: 141, 13: 121, 14: 111, 15: 107, 16: 105, 17: 102, 18: 106,
  19: 203, 20: 176, 21: 170, 22: 160, 23: 153, 24: 139, 25: 139, 26: 132,
  27: 126, 28: 124, 29: 132, 30: 122, 31: 122, 32: 120, 33: 119, 34: 120,
  35: 120, 36: 116, 37: 220, 38: 195, 39: 190, 40: 175, 41: 164, 42: 154,
  43: 147, 44: 146, 45: 142, 46: 139, 47: 145, 48: 144, 49: 142, 50: 139,
  51: 139, 52: 138, 53: 139, 54: 140, 55: 244, 56: 215, 57: 207, 72: 175,
  73: 170, 74: 162, 75: 151, 76: 144, 77: 141, 78: 136, 79: 136, 80: 132,
  81: 145, 82: 146, 83: 148, 84: 140, 85: 150, 86: 150, 87: 260, 88: 221,
  92: 196,
};

const FLAME_COLORS: Record<string, string> = {
  H: '#A5D8FF',
  Li: '#DC143C',
  B: '#32CD32',
  Na: '#FFB800',
  Mg: '#FFFFFF',
  K: '#C084FC',
  Ca: '#FF5722',
  Cu: '#00E676',
  Rb: '#A855F7',
  Sr: '#E11D48',
  Cs: '#60A5FA',
  Ba: '#84CC16',
  Pb: '#93C5FD',
  Fe: '#FBBF24',
  Zn: '#67E8F9',
};

const EMISSION_LINES: Record<string, EmissionLine[]> = {
  H: [
    { wavelength: 410.2, intensity: 0.35, color: '#7C3AED', transition: 'Balmer δ (6→2)' },
    { wavelength: 434.0, intensity: 0.55, color: '#3B82F6', transition: 'Balmer γ (5→2)' },
    { wavelength: 486.1, intensity: 0.80, color: '#06B6D4', transition: 'Balmer β (4→2)' },
    { wavelength: 656.3, intensity: 1.00, color: '#EF4444', transition: 'Balmer α (3→2)' },
  ],
  He: [
    { wavelength: 447.1, intensity: 0.70, color: '#3B82F6', transition: '4d→2p' },
    { wavelength: 501.6, intensity: 0.65, color: '#10B981', transition: '3p→2s' },
    { wavelength: 587.6, intensity: 1.00, color: '#FACC15', transition: 'D3 (3d→2p)' },
    { wavelength: 667.8, intensity: 0.75, color: '#EF4444', transition: '3d→2p' },
    { wavelength: 706.5, intensity: 0.55, color: '#DC2626', transition: '3s→2p' },
  ],
  Li: [
    { wavelength: 460.3, intensity: 0.45, color: '#3B82F6', transition: '4d→2p' },
    { wavelength: 610.4, intensity: 0.65, color: '#F97316', transition: '3d→2p' },
    { wavelength: 670.8, intensity: 1.00, color: '#DC143C', transition: '2p→2s (crimson)' },
  ],
  B: [
    { wavelength: 494.0, intensity: 0.60, color: '#14B8A6', transition: 'BO₂ band' },
    { wavelength: 518.0, intensity: 0.90, color: '#22C55E', transition: 'BO₂ green band' },
    { wavelength: 547.0, intensity: 1.00, color: '#4ADE80', transition: 'BO₂ bright green' },
  ],
  Ne: [
    { wavelength: 540.1, intensity: 0.50, color: '#84CC16', transition: '3p→3s' },
    { wavelength: 585.2, intensity: 0.90, color: '#FACC15', transition: '3p→3s' },
    { wavelength: 614.3, intensity: 0.85, color: '#F97316', transition: '3p→3s' },
    { wavelength: 640.2, intensity: 1.00, color: '#EF4444', transition: '3p→3s (neon red)' },
    { wavelength: 692.9, intensity: 0.70, color: '#DC2626', transition: '3p→3s' },
  ],
  Na: [
    { wavelength: 589.0, intensity: 1.00, color: '#FFB800', transition: 'D2 (3p₃/₂→3s₁/₂)' },
    { wavelength: 589.6, intensity: 0.88, color: '#FFA000', transition: 'D1 (3p₁/₂→3s₁/₂)' },
    { wavelength: 568.8, intensity: 0.25, color: '#CA8A04', transition: '4d→3p' },
  ],
  K: [
    { wavelength: 404.4, intensity: 0.85, color: '#8B5CF6', transition: '5p→4s (violet)' },
    { wavelength: 766.5, intensity: 1.00, color: '#991B1B', transition: '4p₃/₂→4s' },
    { wavelength: 769.9, intensity: 0.85, color: '#7F1D1D', transition: '4p₁/₂→4s' },
  ],
  Ca: [
    { wavelength: 422.7, intensity: 0.95, color: '#6366F1', transition: '4p→4s' },
    { wavelength: 554.0, intensity: 0.65, color: '#84CC16', transition: 'CaOH band' },
    { wavelength: 622.0, intensity: 1.00, color: '#EA580C', transition: 'CaOH orange-red' },
  ],
  Fe: [
    { wavelength: 404.6, intensity: 0.70, color: '#7C3AED', transition: 'Fe I' },
    { wavelength: 438.4, intensity: 0.85, color: '#3B82F6', transition: 'Fe I' },
    { wavelength: 495.8, intensity: 0.65, color: '#06B6D4', transition: 'Fe I' },
    { wavelength: 527.0, intensity: 0.90, color: '#22C55E', transition: 'Fe I' },
    { wavelength: 532.8, intensity: 1.00, color: '#4ADE80', transition: 'Fe I' },
  ],
  Cu: [
    { wavelength: 510.6, intensity: 0.90, color: '#10B981', transition: '4p→4s²' },
    { wavelength: 515.3, intensity: 0.80, color: '#22C55E', transition: '4d→4p' },
    { wavelength: 521.8, intensity: 1.00, color: '#00E676', transition: '4d→4p (emerald)' },
    { wavelength: 578.2, intensity: 0.60, color: '#EAB308', transition: '4p→4s²' },
  ],
  Rb: [
    { wavelength: 420.2, intensity: 0.90, color: '#7C3AED', transition: '6p→5s' },
    { wavelength: 629.8, intensity: 0.65, color: '#EF4444', transition: '6d→5p' },
    { wavelength: 780.0, intensity: 1.00, color: '#991B1B', transition: '5p→5s' },
  ],
  Sr: [
    { wavelength: 407.8, intensity: 0.80, color: '#7C3AED', transition: 'Sr II' },
    { wavelength: 460.7, intensity: 0.95, color: '#2563EB', transition: '5p→5s' },
    { wavelength: 606.0, intensity: 0.75, color: '#F97316', transition: 'SrOH band' },
    { wavelength: 674.0, intensity: 1.00, color: '#E11D48', transition: 'SrOH crimson' },
  ],
  Cs: [
    { wavelength: 455.5, intensity: 1.00, color: '#3B82F6', transition: '7p₃/₂→6s (blue)' },
    { wavelength: 459.3, intensity: 0.80, color: '#60A5FA', transition: '7p₁/₂→6s' },
    { wavelength: 672.3, intensity: 0.55, color: '#EF4444', transition: '7d→6p' },
  ],
  Ba: [
    { wavelength: 455.4, intensity: 0.70, color: '#3B82F6', transition: 'Ba II' },
    { wavelength: 524.2, intensity: 0.95, color: '#22C55E', transition: 'BaOH green' },
    { wavelength: 553.5, intensity: 1.00, color: '#84CC16', transition: '6p→6s (apple green)' },
  ],
  Hg: [
    { wavelength: 404.7, intensity: 0.75, color: '#7C3AED', transition: '7s→6p (violet)' },
    { wavelength: 435.8, intensity: 0.95, color: '#3B82F6', transition: '7s→6p (blue)' },
    { wavelength: 546.1, intensity: 1.00, color: '#22C55E', transition: '7s→6p (green)' },
    { wavelength: 577.0, intensity: 0.80, color: '#EAB308', transition: '6d→6p (yellow)' },
    { wavelength: 579.1, intensity: 0.78, color: '#FACC15', transition: '6d→6p (yellow)' },
  ],
};

function estimateValenceElectrons(id: number, groupNumber: number | null, block: GroupBlock): number {
  if (id === 2) return 2;
  if (groupNumber !== null) {
    if (groupNumber <= 2) return groupNumber;
    if (groupNumber >= 13) return groupNumber - 10;
    return groupNumber; // d-block valence count
  }
  return block === 'f' ? 3 : 2;
}

const RAW_ELEMENTS: RawElementTuple[] = [
  [1, 'H', 'Hydrogen', 1.008, '1s1', 2.20, 1312.0, 72.8, 53, 14.01, 20.28, 0.00008988, 14.304, 0.1805, [-1, 1], 'hexagonal', 'diamagnetic', 'colorless', 'gas', 's', 1, 1, false],
  [2, 'He', 'Helium', 4.003, '1s2', null, 2372.3, 0, 31, 0.95, 4.22, 0.0001785, 5.193, 0.1513, [0], 'hexagonal', 'diamagnetic', 'colorless', 'gas', 's', 1, 18, false],
  [3, 'Li', 'Lithium', 6.941, '[He] 2s1', 0.98, 520.2, 59.6, 167, 453.69, 1615, 0.534, 3.582, 84.8, [1], 'body-centered cubic', 'paramagnetic', 'silvery-white', 'solid', 's', 2, 1, false],
  [4, 'Be', 'Beryllium', 9.012, '[He] 2s2', 1.57, 899.5, 0, 112, 1560, 2742, 1.85, 1.825, 200, [2], 'hexagonal', 'diamagnetic', 'steel gray', 'solid', 's', 2, 2, false],
  [5, 'B', 'Boron', 10.811, '[He] 2s2 2p1', 2.04, 800.6, 26.7, 87, 2349, 4200, 2.34, 1.026, 27.4, [3], 'rhombohedral', 'diamagnetic', 'black', 'solid', 'p', 2, 13, false],
  [6, 'C', 'Carbon', 12.011, '[He] 2s2 2p2', 2.55, 1086.5, 153.9, 67, 3823, 4098, 2.267, 0.709, 140, [-4, -3, -2, -1, 1, 2, 3, 4], 'hexagonal', 'diamagnetic', 'black', 'solid', 'p', 2, 14, false],
  [7, 'N', 'Nitrogen', 14.007, '[He] 2s2 2p3', 3.04, 1402.3, 7, 56, 63.15, 77.36, 0.0012506, 1.040, 0.02583, [-3, -2, -1, 1, 2, 3, 4, 5], 'hexagonal', 'diamagnetic', 'colorless', 'gas', 'p', 2, 15, false],
  [8, 'O', 'Oxygen', 15.999, '[He] 2s2 2p4', 3.44, 1313.9, 141, 48, 54.36, 90.20, 0.001429, 0.918, 0.02658, [-2, -1, 1, 2], 'cubic', 'paramagnetic', 'colorless', 'gas', 'p', 2, 16, false],
  [9, 'F', 'Fluorine', 18.998, '[He] 2s2 2p5', 3.98, 1681.0, 328, 42, 53.53, 85.03, 0.001696, 0.824, 0.0277, [-1], 'cubic', 'diamagnetic', 'pale yellow', 'gas', 'p', 2, 17, false],
  [10, 'Ne', 'Neon', 20.180, '[He] 2s2 2p6', null, 2080.7, 0, 38, 24.56, 27.07, 0.0008999, 1.030, 0.0491, [0], 'face-centered cubic', 'diamagnetic', 'colorless', 'gas', 'p', 2, 18, false],
  [11, 'Na', 'Sodium', 22.990, '[Ne] 3s1', 0.93, 495.8, 52.8, 190, 370.87, 1156, 0.971, 1.228, 142, [1], 'body-centered cubic', 'paramagnetic', 'silvery-white', 'solid', 's', 3, 1, false],
  [12, 'Mg', 'Magnesium', 24.305, '[Ne] 3s2', 1.31, 737.7, 0, 145, 923, 1363, 1.738, 1.023, 156, [2], 'hexagonal', 'paramagnetic', 'silvery-white', 'solid', 's', 3, 2, false],
  [13, 'Al', 'Aluminum', 26.982, '[Ne] 3s2 3p1', 1.61, 577.5, 42.5, 118, 933.47, 2792, 2.698, 0.897, 237, [3], 'face-centered cubic', 'paramagnetic', 'silvery-gray', 'solid', 'p', 3, 13, false],
  [14, 'Si', 'Silicon', 28.086, '[Ne] 3s2 3p2', 1.90, 786.5, 133.6, 111, 1687, 3538, 2.3296, 0.705, 149, [-4, -3, -2, -1, 1, 2, 3, 4], 'diamond cubic', 'diamagnetic', 'dark gray', 'solid', 'p', 3, 14, false],
  [15, 'P', 'Phosphorus', 30.974, '[Ne] 3s2 3p3', 2.19, 1011.8, 72, 98, 317.30, 550, 1.82, 0.769, 0.236, [-3, -2, -1, 1, 2, 3, 4, 5], 'cubic', 'diamagnetic', 'white', 'solid', 'p', 3, 15, false],
  [16, 'S', 'Sulfur', 32.065, '[Ne] 3s2 3p4', 2.58, 999.6, 200, 88, 388.36, 717.87, 2.067, 0.710, 0.205, [-2, -1, 1, 2, 3, 4, 5, 6], 'orthorhombic', 'diamagnetic', 'yellow', 'solid', 'p', 3, 16, false],
  [17, 'Cl', 'Chlorine', 35.453, '[Ne] 3s2 3p5', 3.16, 1251.2, 349, 79, 171.6, 239.11, 0.003214, 0.479, 0.0089, [-1, 1, 2, 3, 4, 5, 6, 7], 'orthorhombic', 'diamagnetic', 'yellow-green', 'gas', 'p', 3, 17, false],
  [18, 'Ar', 'Argon', 39.948, '[Ne] 3s2 3p6', null, 1520.6, 0, 71, 83.80, 87.30, 0.0017837, 0.520, 0.01772, [0], 'face-centered cubic', 'diamagnetic', 'colorless', 'gas', 'p', 3, 18, false],
  [19, 'K', 'Potassium', 39.098, '[Ar] 4s1', 0.82, 418.8, 48.4, 243, 336.53, 1032, 0.862, 0.757, 102.5, [1], 'body-centered cubic', 'paramagnetic', 'silvery-white', 'solid', 's', 4, 1, false],
  [20, 'Ca', 'Calcium', 40.078, '[Ar] 4s2', 1.00, 589.8, 2.37, 194, 1115, 1757, 1.54, 0.647, 201, [2], 'face-centered cubic', 'paramagnetic', 'silvery-white', 'solid', 's', 4, 2, false],
  [21, 'Sc', 'Scandium', 44.956, '[Ar] 3d1 4s2', 1.36, 633.1, 18, 184, 1814, 3109, 2.989, 0.568, 15.8, [3], 'hexagonal', 'paramagnetic', 'silvery-white', 'solid', 'd', 4, 3, false],
  [22, 'Ti', 'Titanium', 47.867, '[Ar] 3d2 4s2', 1.54, 658.8, 7.6, 176, 1941, 3560, 4.506, 0.523, 21.9, [2, 3, 4], 'hexagonal', 'paramagnetic', 'silvery', 'solid', 'd', 4, 4, false],
  [23, 'V', 'Vanadium', 50.942, '[Ar] 3d3 4s2', 1.63, 650.9, 50.6, 171, 2183, 3680, 6.11, 0.489, 30.7, [2, 3, 4, 5], 'body-centered cubic', 'paramagnetic', 'silvery-gray', 'solid', 'd', 4, 5, false],
  [24, 'Cr', 'Chromium', 51.996, '[Ar] 3d5 4s1', 1.66, 652.9, 64.3, 166, 2180, 2944, 7.15, 0.449, 93.9, [2, 3, 6], 'body-centered cubic', 'antiferromagnetic', 'silvery', 'solid', 'd', 4, 6, false],
  [25, 'Mn', 'Manganese', 54.938, '[Ar] 3d5 4s2', 1.55, 717.3, 0, 161, 1519, 2334, 7.44, 0.479, 7.81, [2, 3, 4, 6, 7], 'body-centered cubic', 'paramagnetic', 'silvery', 'solid', 'd', 4, 7, false],
  [26, 'Fe', 'Iron', 55.845, '[Ar] 3d6 4s2', 1.83, 762.5, 15.7, 156, 1811, 3134, 7.874, 0.449, 80.4, [2, 3], 'body-centered cubic', 'ferromagnetic', 'lustrous gray', 'solid', 'd', 4, 8, false],
  [27, 'Co', 'Cobalt', 58.933, '[Ar] 3d7 4s2', 1.88, 760.4, 63.7, 152, 1768, 3200, 8.86, 0.421, 100, [2, 3], 'hexagonal', 'ferromagnetic', 'lustrous gray', 'solid', 'd', 4, 9, false],
  [28, 'Ni', 'Nickel', 58.693, '[Ar] 3d8 4s2', 1.91, 737.1, 112, 149, 1728, 3186, 8.912, 0.444, 90.9, [2, 3], 'face-centered cubic', 'ferromagnetic', 'lustrous silvery', 'solid', 'd', 4, 10, false],
  [29, 'Cu', 'Copper', 63.546, '[Ar] 3d10 4s1', 1.90, 745.5, 118.4, 145, 1357.77, 2835, 8.96, 0.385, 401, [1, 2], 'face-centered cubic', 'diamagnetic', 'reddish', 'solid', 'd', 4, 11, false],
  [30, 'Zn', 'Zinc', 65.38, '[Ar] 3d10 4s2', 1.65, 906.4, 0, 142, 692.88, 1180, 7.134, 0.388, 116, [2], 'hexagonal', 'diamagnetic', 'bluish-white', 'solid', 'd', 4, 12, false],
  [31, 'Ga', 'Gallium', 69.723, '[Ar] 3d10 4s2 4p1', 1.81, 578.8, 28.9, 136, 302.91, 2477, 5.907, 0.371, 40.6, [3], 'orthorhombic', 'diamagnetic', 'silvery', 'solid', 'p', 4, 13, false],
  [32, 'Ge', 'Germanium', 72.64, '[Ar] 3d10 4s2 4p2', 2.01, 762.0, 119, 125, 1211.40, 3106, 5.323, 0.320, 60.2, [-4, 2, 4], 'diamond cubic', 'diamagnetic', 'grayish-white', 'solid', 'p', 4, 14, false],
  [33, 'As', 'Arsenic', 74.922, '[Ar] 3d10 4s2 4p3', 2.18, 947.0, 78, 114, 1090, 887, 5.776, 0.329, 50.2, [-3, 3, 5], 'rhombohedral', 'diamagnetic', 'metallic gray', 'solid', 'p', 4, 15, false],
  [34, 'Se', 'Selenium', 78.96, '[Ar] 3d10 4s2 4p4', 2.55, 941.0, 195, 103, 494, 958, 4.809, 0.321, 0.52, [-2, 2, 4, 6], 'hexagonal', 'diamagnetic', 'gray', 'solid', 'p', 4, 16, false],
  [35, 'Br', 'Bromine', 79.904, '[Ar] 3d10 4s2 4p5', 2.96, 1139.9, 324.6, 94, 265.8, 332.0, 3.122, 0.474, 0.122, [-1, 1, 3, 4, 5, 7], 'orthorhombic', 'diamagnetic', 'reddish-brown', 'liquid', 'p', 4, 17, false],
  [36, 'Kr', 'Krypton', 83.798, '[Ar] 3d10 4s2 4p6', 3.00, 1350.8, 0, 88, 115.79, 119.93, 0.003733, 0.248, 0.00943, [0, 2], 'face-centered cubic', 'diamagnetic', 'colorless', 'gas', 'p', 4, 18, false],
  [37, 'Rb', 'Rubidium', 85.468, '[Kr] 5s1', 0.82, 403.0, 46.9, 265, 312.46, 961, 1.532, 0.363, 58.2, [1], 'body-centered cubic', 'paramagnetic', 'silvery-white', 'solid', 's', 5, 1, false],
  [38, 'Sr', 'Strontium', 87.62, '[Kr] 5s2', 0.95, 549.5, 5.03, 219, 1050, 1655, 2.64, 0.301, 35.4, [2], 'face-centered cubic', 'paramagnetic', 'silvery-white', 'solid', 's', 5, 2, false],
  [39, 'Y', 'Yttrium', 88.906, '[Kr] 4d1 5s2', 1.22, 600.0, 29.6, 212, 1799, 3609, 4.469, 0.298, 17.2, [3], 'hexagonal', 'paramagnetic', 'silvery-white', 'solid', 'd', 5, 3, false],
  [40, 'Zr', 'Zirconium', 91.224, '[Kr] 4d2 5s2', 1.33, 640.1, 41.1, 206, 2128, 4682, 6.506, 0.278, 22.6, [4], 'hexagonal', 'paramagnetic', 'silvery-white', 'solid', 'd', 5, 4, false],
  [41, 'Nb', 'Niobium', 92.906, '[Kr] 4d4 5s1', 1.6, 652.1, 86.1, 198, 2750, 5017, 8.57, 0.265, 53.7, [3, 5], 'body-centered cubic', 'paramagnetic', 'gray', 'solid', 'd', 5, 5, false],
  [42, 'Mo', 'Molybdenum', 95.96, '[Kr] 4d5 5s1', 2.16, 684.3, 71.9, 190, 2896, 4912, 10.22, 0.251, 138, [2, 3, 4, 5, 6], 'body-centered cubic', 'paramagnetic', 'silvery', 'solid', 'd', 5, 6, false],
  [43, 'Tc', 'Technetium', 98, '[Kr] 4d5 5s2', 1.9, 702.0, 53, 183, 2430, 4538, 11.5, 0.243, 50.6, [4, 7], 'hexagonal', 'paramagnetic', 'silvery-gray', 'solid', 'd', 5, 7, true],
  [44, 'Ru', 'Ruthenium', 101.07, '[Kr] 4d7 5s1', 2.2, 710.2, 101.3, 178, 2607, 4423, 12.37, 0.238, 117, [3, 4], 'hexagonal', 'paramagnetic', 'silvery-white', 'solid', 'd', 5, 8, false],
  [45, 'Rh', 'Rhodium', 102.91, '[Kr] 4d8 5s1', 2.28, 719.7, 110.3, 173, 2237, 3968, 12.41, 0.243, 150, [3], 'face-centered cubic', 'paramagnetic', 'silvery-white', 'solid', 'd', 5, 9, false],
  [46, 'Pd', 'Palladium', 106.42, '[Kr] 4d10', 2.20, 804.4, 53.7, 169, 1828.05, 3236, 12.02, 0.244, 71.8, [2, 4], 'face-centered cubic', 'paramagnetic', 'silvery-white', 'solid', 'd', 5, 10, false],
  [47, 'Ag', 'Silver', 107.87, '[Kr] 4d10 5s1', 1.93, 731.0, 125.6, 165, 1234.93, 2435, 10.501, 0.235, 429, [1], 'face-centered cubic', 'diamagnetic', 'lustrous white', 'solid', 'd', 5, 11, false],
  [48, 'Cd', 'Cadmium', 112.41, '[Kr] 4d10 5s2', 1.69, 867.8, 0, 161, 594.22, 1040, 8.69, 0.232, 96.6, [2], 'hexagonal', 'diamagnetic', 'silvery', 'solid', 'd', 5, 12, false],
  [49, 'In', 'Indium', 114.82, '[Kr] 4d10 5s2 5p1', 1.78, 558.3, 28.9, 156, 429.75, 2345, 7.31, 0.233, 81.8, [3], 'tetragonal', 'diamagnetic', 'silvery-white', 'solid', 'p', 5, 13, false],
  [50, 'Sn', 'Tin', 118.71, '[Kr] 4d10 5s2 5p2', 1.96, 708.6, 107.3, 145, 505.08, 2875, 7.287, 0.228, 66.8, [-4, 2, 4], 'tetragonal', 'diamagnetic', 'silvery-white', 'solid', 'p', 5, 14, false],
  [51, 'Sb', 'Antimony', 121.76, '[Kr] 4d10 5s2 5p3', 2.05, 834.0, 103.2, 133, 903.78, 1860, 6.685, 0.207, 24.4, [-3, 3, 5], 'rhombohedral', 'diamagnetic', 'silvery', 'solid', 'p', 5, 15, false],
  [52, 'Te', 'Tellurium', 127.60, '[Kr] 4d10 5s2 5p4', 2.1, 869.3, 190.2, 123, 722.66, 1261, 6.232, 0.202, 2.35, [-2, 2, 4, 6], 'hexagonal', 'diamagnetic', 'silvery', 'solid', 'p', 5, 16, false],
  [53, 'I', 'Iodine', 126.90, '[Kr] 4d10 5s2 5p5', 2.66, 1008.4, 295.2, 115, 386.85, 457.4, 4.93, 0.214, 0.449, [-1, 1, 3, 5, 7], 'orthorhombic', 'diamagnetic', 'violet-black', 'solid', 'p', 5, 17, false],
  [54, 'Xe', 'Xenon', 131.29, '[Kr] 4d10 5s2 5p6', 2.6, 1170.4, 0, 108, 161.4, 165.03, 0.005887, 0.158, 0.00565, [0, 2, 4, 6], 'face-centered cubic', 'diamagnetic', 'colorless', 'gas', 'p', 5, 18, false],
  [55, 'Cs', 'Cesium', 132.91, '[Xe] 6s1', 0.79, 375.7, 45.5, 298, 301.59, 944, 1.873, 0.242, 35.9, [1], 'body-centered cubic', 'paramagnetic', 'silvery-gold', 'solid', 's', 6, 1, false],
  [56, 'Ba', 'Barium', 137.33, '[Xe] 6s2', 0.89, 502.9, 13.95, 253, 1000, 2170, 3.594, 0.204, 18.4, [2], 'body-centered cubic', 'paramagnetic', 'silvery-white', 'solid', 's', 6, 2, false],
  [57, 'La', 'Lanthanum', 138.91, '[Xe] 5d1 6s2', 1.10, 538.1, 48, 195, 1193, 3737, 6.145, 0.195, 13.4, [3], 'hexagonal', 'paramagnetic', 'silvery-white', 'solid', 'f', 6, 3, false],
  [58, 'Ce', 'Cerium', 140.12, '[Xe] 4f1 5d1 6s2', 1.12, 534.4, 50, 185, 1068, 3716, 6.770, 0.192, 11.3, [3, 4], 'face-centered cubic', 'paramagnetic', 'silvery', 'solid', 'f', 6, null, false],
  [59, 'Pr', 'Praseodymium', 140.91, '[Xe] 4f3 6s2', 1.13, 527.0, 50, 247, 1208, 3793, 6.773, 0.193, 12.5, [3], 'hexagonal', 'paramagnetic', 'silvery-white', 'solid', 'f', 6, null, false],
  [60, 'Nd', 'Neodymium', 144.24, '[Xe] 4f4 6s2', 1.14, 533.1, 50, 206, 1297, 3347, 7.007, 0.190, 16.5, [3], 'hexagonal', 'paramagnetic', 'silvery-white', 'solid', 'f', 6, null, false],
  [61, 'Pm', 'Promethium', 145, '[Xe] 4f5 6s2', 1.13, 540.0, 50, 205, 1315, 3273, 7.26, 0.185, 17.9, [3], 'hexagonal', 'paramagnetic', 'silvery', 'solid', 'f', 6, null, true],
  [62, 'Sm', 'Samarium', 150.36, '[Xe] 4f6 6s2', 1.17, 544.5, 50, 238, 1345, 2067, 7.520, 0.197, 13.3, [2, 3], 'rhombohedral', 'paramagnetic', 'silvery-white', 'solid', 'f', 6, null, false],
  [63, 'Eu', 'Europium', 151.96, '[Xe] 4f7 6s2', 1.2, 547.1, 50, 231, 1099, 1802, 5.243, 0.182, 13.9, [2, 3], 'body-centered cubic', 'paramagnetic', 'silvery-white', 'solid', 'f', 6, null, false],
  [64, 'Gd', 'Gadolinium', 157.25, '[Xe] 4f7 5d1 6s2', 1.20, 593.4, 50, 233, 1585, 3546, 7.895, 0.236, 10.6, [3], 'hexagonal', 'ferromagnetic', 'silvery-white', 'solid', 'f', 6, null, false],
  [65, 'Tb', 'Terbium', 158.93, '[Xe] 4f9 6s2', 1.2, 565.8, 50, 225, 1629, 3503, 8.229, 0.182, 11.1, [3], 'hexagonal', 'paramagnetic', 'silvery-white', 'solid', 'f', 6, null, false],
  [66, 'Dy', 'Dysprosium', 162.50, '[Xe] 4f10 6s2', 1.22, 573.0, 50, 228, 1680, 2840, 8.550, 0.170, 10.7, [3], 'hexagonal', 'paramagnetic', 'silvery', 'solid', 'f', 6, null, false],
  [67, 'Ho', 'Holmium', 164.93, '[Xe] 4f11 6s2', 1.23, 581.0, 50, 226, 1734, 2993, 8.795, 0.165, 16.2, [3], 'hexagonal', 'paramagnetic', 'silvery', 'solid', 'f', 6, null, false],
  [68, 'Er', 'Erbium', 167.26, '[Xe] 4f12 6s2', 1.24, 589.3, 50, 226, 1802, 3141, 9.066, 0.168, 14.5, [3], 'hexagonal', 'paramagnetic', 'silvery', 'solid', 'f', 6, null, false],
  [69, 'Tm', 'Thulium', 168.93, '[Xe] 4f13 6s2', 1.25, 596.7, 50, 222, 1818, 2223, 9.321, 0.160, 16.9, [3], 'hexagonal', 'paramagnetic', 'silvery', 'solid', 'f', 6, null, false],
  [70, 'Yb', 'Ytterbium', 173.05, '[Xe] 4f14 6s2', 1.1, 603.4, 50, 222, 1097, 1469, 6.965, 0.155, 38.5, [2, 3], 'face-centered cubic', 'paramagnetic', 'silvery', 'solid', 'f', 6, null, false],
  [71, 'Lu', 'Lutetium', 174.97, '[Xe] 4f14 5d1 6s2', 1.27, 523.5, 33, 217, 1925, 3675, 9.840, 0.154, 16.4, [3], 'hexagonal', 'paramagnetic', 'silvery-white', 'solid', 'd', 6, 3, false],
  [72, 'Hf', 'Hafnium', 178.49, '[Xe] 4f14 5d2 6s2', 1.3, 658.5, 0, 208, 2506, 4876, 13.31, 0.144, 23.0, [4], 'hexagonal', 'paramagnetic', 'silvery', 'solid', 'd', 6, 4, false],
  [73, 'Ta', 'Tantalum', 180.95, '[Xe] 4f14 5d3 6s2', 1.5, 761.0, 31, 200, 3290, 5731, 16.654, 0.140, 57.5, [5], 'body-centered cubic', 'paramagnetic', 'gray', 'solid', 'd', 6, 5, false],
  [74, 'W', 'Tungsten', 183.84, '[Xe] 4f14 5d4 6s2', 2.36, 770.0, 78.6, 193, 3695, 5828, 19.25, 0.132, 173, [2, 3, 4, 5, 6], 'body-centered cubic', 'paramagnetic', 'grayish-white', 'solid', 'd', 6, 6, false],
  [75, 'Re', 'Rhenium', 186.21, '[Xe] 4f14 5d5 6s2', 1.9, 760.0, 14.5, 188, 3459, 5869, 21.02, 0.137, 48.0, [4, 7], 'hexagonal', 'paramagnetic', 'silvery-gray', 'solid', 'd', 6, 7, false],
  [76, 'Os', 'Osmium', 190.23, '[Xe] 4f14 5d6 6s2', 2.2, 840.0, 106.1, 185, 3306, 5285, 22.59, 0.130, 87.6, [3, 4], 'hexagonal', 'paramagnetic', 'bluish-silver', 'solid', 'd', 6, 8, false],
  [77, 'Ir', 'Iridium', 192.22, '[Xe] 4f14 5d7 6s2', 2.20, 880.0, 151, 180, 2719, 4701, 22.56, 0.131, 147, [3, 4], 'face-centered cubic', 'paramagnetic', 'silvery-white', 'solid', 'd', 6, 9, false],
  [78, 'Pt', 'Platinum', 195.08, '[Xe] 4f14 5d9 6s1', 2.28, 870.0, 205.3, 177, 2041.4, 4098, 21.46, 0.133, 71.6, [2, 4], 'face-centered cubic', 'paramagnetic', 'silvery-white', 'solid', 'd', 6, 10, false],
  [79, 'Au', 'Gold', 196.97, '[Xe] 4f14 5d10 6s1', 2.54, 890.1, 222.8, 174, 1337.33, 3129, 19.282, 0.129, 318, [1, 3], 'face-centered cubic', 'diamagnetic', 'metallic yellow', 'solid', 'd', 6, 11, false],
  [80, 'Hg', 'Mercury', 200.59, '[Xe] 4f14 5d10 6s2', 2.00, 1007.1, 0, 171, 234.43, 629.88, 13.5336, 0.140, 8.30, [1, 2], 'rhombohedral', 'diamagnetic', 'silvery', 'liquid', 'd', 6, 12, false],
  [81, 'Tl', 'Thallium', 204.38, '[Xe] 4f14 5d10 6s2 6p1', 1.62, 589.4, 19.2, 156, 577, 1746, 11.85, 0.129, 46.1, [1, 3], 'hexagonal', 'diamagnetic', 'silvery-white', 'solid', 'p', 6, 13, false],
  [82, 'Pb', 'Lead', 207.2, '[Xe] 4f14 5d10 6s2 6p2', 2.33, 715.6, 35.1, 154, 600.61, 2022, 11.342, 0.129, 35.3, [2, 4], 'face-centered cubic', 'diamagnetic', 'bluish-white', 'solid', 'p', 6, 14, false],
  [83, 'Bi', 'Bismuth', 208.98, '[Xe] 4f14 5d10 6s2 6p3', 2.02, 703.0, 91.2, 143, 544.7, 1837, 9.807, 0.122, 7.97, [3, 5], 'rhombohedral', 'diamagnetic', 'silvery', 'solid', 'p', 6, 15, false],
  [84, 'Po', 'Polonium', 209, '[Xe] 4f14 5d10 6s2 6p4', 2.0, 812.1, 183.3, 135, 527, 1235, 9.32, 0.125, 20, [2, 4], 'cubic', 'paramagnetic', 'silvery', 'solid', 'p', 6, 16, true],
  [85, 'At', 'Astatine', 210, '[Xe] 4f14 5d10 6s2 6p5', 2.2, 920.0, 270.1, 127, 575, 610, 7, 0.202, 1.7, [-1, 1, 3, 5, 7], 'face-centered cubic', 'diamagnetic', 'metallic', 'solid', 'p', 6, 17, true],
  [86, 'Rn', 'Radon', 222, '[Xe] 4f14 5d10 6s2 6p6', 2.2, 1037.0, 0, 120, 202, 211.3, 0.00973, 0.094, 0.00361, [0, 2], 'face-centered cubic', 'diamagnetic', 'colorless', 'gas', 'p', 6, 18, true],
  [87, 'Fr', 'Francium', 223, '[Rn] 7s1', 0.7, 380.0, 46.89, 348, 300, 950, 1.87, 0.210, 15, [1], 'body-centered cubic', 'paramagnetic', 'silvery', 'solid', 's', 7, 1, true],
  [88, 'Ra', 'Radium', 226, '[Rn] 7s2', 0.9, 509.3, 9.6, 283, 973, 2010, 5.5, 0.094, 18.6, [2], 'body-centered cubic', 'paramagnetic', 'silvery-white', 'solid', 's', 7, 2, true],
  [89, 'Ac', 'Actinium', 227, '[Rn] 6d1 7s2', 1.1, 499.0, 33.77, 260, 1323, 3471, 10.07, 0.120, 12, [3], 'face-centered cubic', 'paramagnetic', 'silvery', 'solid', 'f', 7, 3, true],
  [90, 'Th', 'Thorium', 232.04, '[Rn] 6d2 7s2', 1.3, 587.0, 112.7, 237, 2115, 5061, 11.72, 0.113, 54.0, [4], 'face-centered cubic', 'paramagnetic', 'silvery', 'solid', 'f', 7, null, true],
  [91, 'Pa', 'Protactinium', 231.04, '[Rn] 5f2 6d1 7s2', 1.5, 568.0, 53.03, 243, 1841, 4300, 15.37, 0.121, 47, [5], 'tetragonal', 'paramagnetic', 'silvery', 'solid', 'f', 7, null, true],
  [92, 'U', 'Uranium', 238.03, '[Rn] 5f3 6d1 7s2', 1.38, 597.6, 50.94, 240, 1405.3, 4404, 18.95, 0.116, 27.5, [3, 4, 5, 6], 'orthorhombic', 'paramagnetic', 'silvery-gray', 'solid', 'f', 7, null, true],
  [93, 'Np', 'Neptunium', 237, '[Rn] 5f4 6d1 7s2', 1.36, 604.5, 45.85, 221, 917, 4273, 20.25, 0.120, 6.3, [3, 4, 5, 6], 'orthorhombic', 'paramagnetic', 'silvery', 'solid', 'f', 7, null, true],
  [94, 'Pu', 'Plutonium', 244, '[Rn] 5f6 7s2', 1.28, 584.7, 0, 243, 912.5, 3505, 19.84, 0.130, 6.74, [3, 4, 5, 6], 'monoclinic', 'paramagnetic', 'silvery', 'solid', 'f', 7, null, true],
  [95, 'Am', 'Americium', 243, '[Rn] 5f7 7s2', 1.13, 578.0, 9.93, 244, 1449, 2880, 13.69, 0.150, 10, [3, 4, 5, 6], 'hexagonal', 'paramagnetic', 'silvery', 'solid', 'f', 7, null, true],
  [96, 'Cm', 'Curium', 247, '[Rn] 5f7 6d1 7s2', 1.28, 581.0, 27.17, 245, 1613, 3383, 13.51, 0.130, 8.8, [3], 'hexagonal', 'paramagnetic', 'silvery', 'solid', 'f', 7, null, true],
  [97, 'Bk', 'Berkelium', 247, '[Rn] 5f9 7s2', 1.3, 601.0, 0, 244, 1259, 2900, 14.79, 0.122, 10, [3, 4], 'hexagonal', 'paramagnetic', 'silvery', 'solid', 'f', 7, null, true],
  [98, 'Cf', 'Californium', 251, '[Rn] 5f10 7s2', 1.3, 608.0, 0, 245, 1173, 1743, 15.1, 0.125, 10, [3], 'hexagonal', 'paramagnetic', 'silvery', 'solid', 'f', 7, null, true],
  [99, 'Es', 'Einsteinium', 252, '[Rn] 5f11 7s2', 1.3, 619.0, 0, 245, 1133, 1269, 8.84, 0.118, 10, [3], 'face-centered cubic', 'paramagnetic', 'silvery', 'solid', 'f', 7, null, true],
  [100, 'Fm', 'Fermium', 257, '[Rn] 5f12 7s2', 1.3, 627.0, 0, 245, 1800, null, null, null, 10, [3], null, 'paramagnetic', 'unknown', 'solid', 'f', 7, null, true],
  [101, 'Md', 'Mendelevium', 258, '[Rn] 5f13 7s2', 1.3, 635.0, 0, 245, 1100, null, null, null, 10, [2, 3], null, 'paramagnetic', 'unknown', 'solid', 'f', 7, null, true],
  [102, 'No', 'Nobelium', 259, '[Rn] 5f14 7s2', 1.3, 642.0, 0, 245, 1100, null, null, null, 10, [2, 3], null, 'paramagnetic', 'unknown', 'solid', 'f', 7, null, true],
  [103, 'Lr', 'Lawrencium', 262, '[Rn] 5f14 7s2 7p1', 1.3, 470.0, 0, 245, 1900, null, null, null, 10, [3], null, 'paramagnetic', 'unknown', 'solid', 'd', 7, 3, true],
  [104, 'Rf', 'Rutherfordium', 267, '[Rn] 5f14 6d2 7s2', null, 580.0, 0, null, 2400, 5800, 23.2, null, null, [4], null, 'unknown', 'unknown', 'solid', 'd', 7, 4, true],
  [105, 'Db', 'Dubnium', 268, '[Rn] 5f14 6d3 7s2', null, 664.8, 0, null, null, null, 29.3, null, null, [5], null, 'unknown', 'unknown', 'solid', 'd', 7, 5, true],
  [106, 'Sg', 'Seaborgium', 271, '[Rn] 5f14 6d4 7s2', null, 757.4, 0, null, null, null, 35.0, null, null, [6], null, 'unknown', 'unknown', 'solid', 'd', 7, 6, true],
  [107, 'Bh', 'Bohrium', 272, '[Rn] 5f14 6d5 7s2', null, 740.0, 0, null, null, null, 37.1, null, null, [7], null, 'unknown', 'unknown', 'solid', 'd', 7, 7, true],
  [108, 'Hs', 'Hassium', 270, '[Rn] 5f14 6d6 7s2', null, 730.0, 0, null, null, null, 40.7, null, null, [8], null, 'unknown', 'unknown', 'solid', 'd', 7, 8, true],
  [109, 'Mt', 'Meitnerium', 276, '[Rn] 5f14 6d7 7s2', null, 800.0, 0, null, null, null, 37.4, null, null, [9], null, 'unknown', 'unknown', 'solid', 'd', 7, 9, true],
  [110, 'Ds', 'Darmstadtium', 281, '[Rn] 5f14 6d9 7s1', null, 960.0, 0, null, null, null, 34.8, null, null, [10], null, 'unknown', 'unknown', 'solid', 'd', 7, 10, true],
  [111, 'Rg', 'Roentgenium', 280, '[Rn] 5f14 6d10 7s1', null, 1020.0, 0, null, null, null, 28.7, null, null, [11], null, 'unknown', 'unknown', 'solid', 'd', 7, 11, true],
  [112, 'Cn', 'Copernicium', 285, '[Rn] 5f14 6d10 7s2', null, 1155.0, 0, null, null, 357, 23.7, null, null, [2], null, 'unknown', 'unknown', 'gas', 'd', 7, 12, true],
  [113, 'Nh', 'Nihonium', 284, '[Rn] 5f14 6d10 7s2 7p1', null, 704.9, 66.6, null, 700, 1400, 16, null, null, [1, 3], null, 'unknown', 'unknown', 'solid', 'p', 7, 13, true],
  [114, 'Fl', 'Flerovium', 289, '[Rn] 5f14 6d10 7s2 7p2', null, 832.2, 0, null, 340, 420, 14, null, null, [2, 4], null, 'unknown', 'unknown', 'solid', 'p', 7, 14, true],
  [115, 'Mc', 'Moscovium', 288, '[Rn] 5f14 6d10 7s2 7p3', null, 538.3, 35.3, null, 670, 1400, 13.5, null, null, [1, 3], null, 'unknown', 'unknown', 'solid', 'p', 7, 15, true],
  [116, 'Lv', 'Livermorium', 293, '[Rn] 5f14 6d10 7s2 7p4', null, 663.9, 74.9, null, 708.5, 1085, 12.9, null, null, [2, 4], null, 'unknown', 'unknown', 'solid', 'p', 7, 16, true],
  [117, 'Ts', 'Tennessine', 294, '[Rn] 5f14 6d10 7s2 7p5', null, 742.9, 165.9, null, 723, 883, 7.2, null, null, [-1, 1, 3, 5], null, 'unknown', 'unknown', 'solid', 'p', 7, 17, true],
  [118, 'Og', 'Oganesson', 294, '[Rn] 5f14 6d10 7s2 7p6', null, 860.1, 5.4, null, null, 350, 5, null, null, [0, 2, 4, 6], null, 'unknown', 'unknown', 'gas', 'p', 7, 18, true],
];

export const ELEMENTS_DATA: Element[] = RAW_ELEMENTS.map((t) => ({
  id: t[0],
  symbol: t[1],
  name: t[2],
  atomic_mass: t[3],
  electron_config: t[4],
  electronegativity: t[5],
  ionization_energy: t[6],
  electron_affinity: t[7],
  atomic_radius: t[8],
  melting_point: t[9],
  boiling_point: t[10],
  density: t[11],
  specific_heat: t[12],
  thermal_conductivity: t[13],
  oxidation_states: t[14],
  crystal_structure: t[15],
  magnetic_properties: t[16],
  color: t[17],
  phase_at_stp: t[18],
  group_block: t[19],
  period: t[20],
  group_number: t[21],
  is_radioactive: t[22],
  half_life: null,
  cpk_color: getCPKColor(t[1]),
  covalent_radius: COVALENT_RADII[t[0]] ?? (t[8] ? Math.round(t[8] * 0.78) : 145),
  valence_electrons: estimateValenceElectrons(t[0], t[21], t[19]),
  flame_color: FLAME_COLORS[t[1]],
  emission_lines: EMISSION_LINES[t[1]],
}));

export const ELEMENTS_BY_ID: Record<number, Element> = Object.fromEntries(
  ELEMENTS_DATA.map((el) => [el.id, el])
);

export const ELEMENTS_BY_SYMBOL: Record<string, Element> = Object.fromEntries(
  ELEMENTS_DATA.map((el) => [el.symbol, el])
);
