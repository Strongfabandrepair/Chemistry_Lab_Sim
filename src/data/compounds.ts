import { Atom3D, Bond3D, Compound3D, PhaseType, StructureType } from '../types/chemistry';

// Helper builders for accurate 3D molecular coordinates (in Angstroms)
function linear2(e1: string, e2: string, d: number, order: 1 | 2 | 3 = 1): { atoms: Atom3D[]; bonds: Bond3D[] } {
  return {
    atoms: [
      { id: 0, element: e1, x: -d / 2, y: 0, z: 0 },
      { id: 1, element: e2, x: d / 2, y: 0, z: 0 },
    ],
    bonds: [{ from: 0, to: 1, order, length: d }],
  };
}

function linear3(center: string, l1: string, l2: string, d: number, order: 1 | 2 | 3 = 2): { atoms: Atom3D[]; bonds: Bond3D[] } {
  return {
    atoms: [
      { id: 0, element: center, x: 0, y: 0, z: 0 },
      { id: 1, element: l1, x: -d, y: 0, z: 0 },
      { id: 2, element: l2, x: d, y: 0, z: 0 },
    ],
    bonds: [
      { from: 0, to: 1, order, length: d },
      { from: 0, to: 2, order, length: d },
    ],
  };
}

function bent(center: string, l1: string, l2: string, d: number, angleDeg: number, order: 1 | 2 | 1.5 = 1): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const half = ((angleDeg / 2) * Math.PI) / 180;
  return {
    atoms: [
      { id: 0, element: center, x: 0, y: 0.25, z: 0 },
      { id: 1, element: l1, x: -d * Math.sin(half), y: 0.25 - d * Math.cos(half), z: 0 },
      { id: 2, element: l2, x: d * Math.sin(half), y: 0.25 - d * Math.cos(half), z: 0 },
    ],
    bonds: [
      { from: 0, to: 1, order, length: d },
      { from: 0, to: 2, order, length: d },
    ],
  };
}

function trigonalPlanar(
  center: string,
  ligands: [string, string, string],
  d: number,
  orders: [1 | 2 | 1.5, 1 | 2 | 1.5, 1 | 2 | 1.5] = [1, 1, 1]
): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const atoms: Atom3D[] = [{ id: 0, element: center, x: 0, y: 0, z: 0 }];
  const bonds: Bond3D[] = [];
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 + Math.PI / 2;
    atoms.push({ id: i + 1, element: ligands[i], x: d * Math.cos(a), y: d * Math.sin(a), z: 0 });
    bonds.push({ from: 0, to: i + 1, order: orders[i], length: d });
  }
  return { atoms, bonds };
}

function trigonalPyramidal(center: string, ligand: string, d: number, angleDeg = 107): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const rad = (angleDeg * Math.PI) / 180;
  const sinT = Math.sqrt((2 * (1 - Math.cos(rad))) / 3);
  const cosT = Math.sqrt(Math.max(0.01, 1 - sinT * sinT));
  const atoms: Atom3D[] = [{ id: 0, element: center, x: 0, y: 0.35, z: 0 }];
  const bonds: Bond3D[] = [];
  for (let i = 0; i < 3; i++) {
    const phi = (i * 2 * Math.PI) / 3;
    atoms.push({
      id: i + 1,
      element: ligand,
      x: d * sinT * Math.cos(phi),
      y: 0.35 - d * cosT,
      z: d * sinT * Math.sin(phi),
    });
    bonds.push({ from: 0, to: i + 1, order: 1, length: d });
  }
  return { atoms, bonds };
}

function tetrahedral(
  center: string,
  ligands: [string, string, string, string],
  d: number,
  orders: [1 | 2, 1 | 2, 1 | 2, 1 | 2] = [1, 1, 1, 1]
): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const s = d / Math.sqrt(3);
  const dirs: [number, number, number][] = [
    [s, s, s],
    [s, -s, -s],
    [-s, s, -s],
    [-s, -s, s],
  ];
  const atoms: Atom3D[] = [{ id: 0, element: center, x: 0, y: 0, z: 0 }];
  const bonds: Bond3D[] = [];
  dirs.forEach(([x, y, z], i) => {
    atoms.push({ id: i + 1, element: ligands[i], x, y, z });
    bonds.push({ from: 0, to: i + 1, order: orders[i], length: d });
  });
  return { atoms, bonds };
}

function trigonalBipyramidal(center: string, ligand: string, d: number): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const atoms: Atom3D[] = [
    { id: 0, element: center, x: 0, y: 0, z: 0 },
    { id: 1, element: ligand, x: 0, y: d * 1.05, z: 0 },
    { id: 2, element: ligand, x: 0, y: -d * 1.05, z: 0 },
  ];
  const bonds: Bond3D[] = [
    { from: 0, to: 1, order: 1, length: d * 1.05 },
    { from: 0, to: 2, order: 1, length: d * 1.05 },
  ];
  for (let i = 0; i < 3; i++) {
    const phi = (i * 2 * Math.PI) / 3;
    atoms.push({ id: i + 3, element: ligand, x: d * Math.cos(phi), y: 0, z: d * Math.sin(phi) });
    bonds.push({ from: 0, to: i + 3, order: 1, length: d });
  }
  return { atoms, bonds };
}

function octahedral(center: string, ligands: [string, string, string, string, string, string], d: number): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const dirs: [number, number, number][] = [
    [d, 0, 0], [-d, 0, 0],
    [0, d, 0], [0, -d, 0],
    [0, 0, d], [0, 0, -d],
  ];
  return {
    atoms: [
      { id: 0, element: center, x: 0, y: 0, z: 0 },
      ...dirs.map(([x, y, z], i) => ({ id: i + 1, element: ligands[i], x, y, z })),
    ],
    bonds: dirs.map((_, i) => ({ from: 0, to: i + 1, order: 1 as const, length: d })),
  };
}

function squarePlanar(center: string, ligands: [string, string, string, string], d: number): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const dirs: [number, number, number][] = [
    [d, 0, 0], [0, d, 0], [-d, 0, 0], [0, -d, 0],
  ];
  return {
    atoms: [
      { id: 0, element: center, x: 0, y: 0, z: 0 },
      ...dirs.map(([x, y, z], i) => ({ id: i + 1, element: ligands[i], x, y, z })),
    ],
    bonds: dirs.map((_, i) => ({ from: 0, to: i + 1, order: 1 as const, length: d })),
  };
}

function benzeneWithSubstituents(substituents: Record<number, { element: string; extra?: Array<{ element: string; dx: number; dy: number; dz: number; order?: 1 | 2 | 3 }> }> = {}): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const r = 1.40;
  const rH = 2.48;
  const atoms: Atom3D[] = [];
  const bonds: Bond3D[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    atoms.push({ id: i, element: 'C', x: r * Math.cos(a), y: r * Math.sin(a), z: 0 });
  }
  for (let i = 0; i < 6; i++) {
    bonds.push({ from: i, to: (i + 1) % 6, order: 1.5, length: 1.40 });
  }
  let nextId = 6;
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const sub = substituents[i];
    if (sub) {
      const subId = nextId++;
      const sx = (r + 1.45) * Math.cos(a);
      const sy = (r + 1.45) * Math.sin(a);
      atoms.push({ id: subId, element: sub.element, x: sx, y: sy, z: 0 });
      bonds.push({ from: i, to: subId, order: 1, length: 1.45 });
      if (sub.extra) {
        for (const ex of sub.extra) {
          const exId = nextId++;
          atoms.push({ id: exId, element: ex.element, x: sx + ex.dx, y: sy + ex.dy, z: ex.dz });
          bonds.push({ from: subId, to: exId, order: ex.order ?? 1 });
        }
      }
    } else {
      const hId = nextId++;
      atoms.push({ id: hId, element: 'H', x: rH * Math.cos(a), y: rH * Math.sin(a), z: 0 });
      bonds.push({ from: i, to: hId, order: 1, length: 1.08 });
    }
  }
  return { atoms, bonds };
}

function alkaneChain(carbons: number, functionalEnd?: 'OH' | 'COOH' | 'NH2' | 'Cl' | 'Br' | 'CHO' | 'CN'): { atoms: Atom3D[]; bonds: Bond3D[] } {
  const atoms: Atom3D[] = [];
  const bonds: Bond3D[] = [];
  const stepX = 1.26;
  const stepY = 0.88;
  const offset = ((carbons - 1) * stepX) / 2;

  for (let i = 0; i < carbons; i++) {
    atoms.push({
      id: i,
      element: 'C',
      x: i * stepX - offset,
      y: i % 2 === 0 ? -stepY / 2 : stepY / 2,
      z: 0,
    });
    if (i > 0) {
      bonds.push({ from: i - 1, to: i, order: 1, length: 1.54 });
    }
  }

  let nextId = carbons;
  for (let i = 0; i < carbons; i++) {
    const c = atoms[i];
    const dirY = i % 2 === 0 ? -1 : 1;
    const isLast = i === carbons - 1;
    const isFirst = i === 0;

    if (isLast && functionalEnd === 'COOH') {
      const o1 = nextId++;
      const o2 = nextId++;
      const h1 = nextId++;
      atoms.push({ id: o1, element: 'O', x: c.x + 0.5, y: c.y + dirY * 1.15, z: 0 });
      atoms.push({ id: o2, element: 'O', x: c.x + 1.25, y: c.y - dirY * 0.45, z: 0 });
      atoms.push({ id: h1, element: 'H', x: c.x + 1.9, y: c.y - dirY * 0.1, z: 0 });
      bonds.push({ from: i, to: o1, order: 2, length: 1.22 });
      bonds.push({ from: i, to: o2, order: 1, length: 1.36 });
      bonds.push({ from: o2, to: h1, order: 1, length: 0.97 });
      continue;
    }

    if (isLast && functionalEnd === 'CHO') {
      const o1 = nextId++;
      const h1 = nextId++;
      atoms.push({ id: o1, element: 'O', x: c.x + 0.6, y: c.y + dirY * 1.1, z: 0 });
      atoms.push({ id: h1, element: 'H', x: c.x + 1.05, y: c.y - dirY * 0.45, z: 0 });
      bonds.push({ from: i, to: o1, order: 2, length: 1.21 });
      bonds.push({ from: i, to: h1, order: 1, length: 1.10 });
      continue;
    }

    if (isLast && functionalEnd === 'CN') {
      const n1 = nextId++;
      atoms.push({ id: n1, element: 'N', x: c.x + 1.16, y: c.y, z: 0 });
      bonds.push({ from: i, to: n1, order: 3, length: 1.16 });
      continue;
    }

    // Two side hydrogens on every carbon
    const hA = nextId++;
    const hB = nextId++;
    atoms.push({ id: hA, element: 'H', x: c.x, y: c.y + dirY * 0.62, z: 0.89 });
    atoms.push({ id: hB, element: 'H', x: c.x, y: c.y + dirY * 0.62, z: -0.89 });
    bonds.push({ from: i, to: hA, order: 1, length: 1.09 });
    bonds.push({ from: i, to: hB, order: 1, length: 1.09 });

    if (isFirst) {
      const h0 = nextId++;
      atoms.push({ id: h0, element: 'H', x: c.x - 1.02, y: c.y - dirY * 0.36, z: 0 });
      bonds.push({ from: i, to: h0, order: 1, length: 1.09 });
    }
    if (isLast) {
      if (functionalEnd === 'OH') {
        const o1 = nextId++;
        const h1 = nextId++;
        atoms.push({ id: o1, element: 'O', x: c.x + 1.25, y: c.y - dirY * 0.5, z: 0 });
        atoms.push({ id: h1, element: 'H', x: c.x + 1.95, y: c.y + dirY * 0.1, z: 0 });
        bonds.push({ from: i, to: o1, order: 1, length: 1.43 });
        bonds.push({ from: o1, to: h1, order: 1, length: 0.96 });
      } else if (functionalEnd === 'NH2') {
        const n1 = nextId++;
        const h1 = nextId++;
        const h2 = nextId++;
        atoms.push({ id: n1, element: 'N', x: c.x + 1.3, y: c.y - dirY * 0.5, z: 0 });
        atoms.push({ id: h1, element: 'H', x: c.x + 1.85, y: c.y - dirY * 0.85, z: 0.72 });
        atoms.push({ id: h2, element: 'H', x: c.x + 1.85, y: c.y - dirY * 0.85, z: -0.72 });
        bonds.push({ from: i, to: n1, order: 1, length: 1.47 });
        bonds.push({ from: n1, to: h1, order: 1, length: 1.01 });
        bonds.push({ from: n1, to: h2, order: 1, length: 1.01 });
      } else if (functionalEnd === 'Cl' || functionalEnd === 'Br') {
        const x1 = nextId++;
        atoms.push({ id: x1, element: functionalEnd, x: c.x + 1.55, y: c.y - dirY * 0.65, z: 0 });
        bonds.push({ from: i, to: x1, order: 1, length: functionalEnd === 'Cl' ? 1.77 : 1.94 });
      } else {
        const hEnd = nextId++;
        atoms.push({ id: hEnd, element: 'H', x: c.x + 1.02, y: c.y - dirY * 0.36, z: 0 });
        bonds.push({ from: i, to: hEnd, order: 1, length: 1.09 });
      }
    }
  }
  return { atoms, bonds };
}

function ionicCluster(cation: string, anion: string, dist: number): { atoms: Atom3D[]; bonds: Bond3D[] } {
  // 2x2x2 miniature rock-salt unit cell for striking 3D ionic lattice display
  const h = dist / 2;
  const coords: Array<[number, number, number, string]> = [
    [-h, -h, -h, cation], [h, -h, -h, anion], [-h, h, -h, anion], [h, h, -h, cation],
    [-h, -h, h, anion], [h, -h, h, cation], [-h, h, h, cation], [h, h, h, anion],
  ];
  const atoms: Atom3D[] = coords.map(([x, y, z, element], id) => ({ id, element, x, y, z }));
  const edges: Array<[number, number]> = [
    [0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3],
    [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7],
  ];
  const bonds: Bond3D[] = edges.map(([from, to]) => ({ from, to, order: 1, length: dist }));
  return { atoms, bonds };
}

interface CompoundSeed {
  id: string;
  name: string;
  iupac: string;
  formula: string;
  smiles: string;
  mw: number;
  type: StructureType;
  category: string;
  geometry: string;
  angles: number[];
  groups: string[];
  phase: PhaseType;
  color: string;
  dh: number;
  s: number;
  dg: number;
  mp: number;
  bp: number;
  density: number;
  polarity: 'polar' | 'nonpolar' | 'ionic';
  soluble: boolean;
  dipole?: number;
  pka?: number;
  pkb?: number;
  hazards: string[];
  struct: { atoms: Atom3D[]; bonds: Bond3D[] };
}

const SEEDS: CompoundSeed[] = [
  // === ESSENTIAL INORGANIC MOLECULES & GASES (1-18) ===
  {
    id: 'water', name: 'Water', iupac: 'Oxidane', formula: 'H2O', smiles: 'O', mw: 18.015,
    type: 'inorganic', category: 'Solvent', geometry: 'bent', angles: [104.5], groups: ['hydroxyl'],
    phase: 'liquid', color: '#60A5FA', dh: -285.8, s: 69.9, dg: -237.1, mp: 273.15, bp: 373.15,
    density: 1.00, polarity: 'polar', soluble: true, dipole: 1.85, pka: 15.7, hazards: [],
    struct: bent('O', 'H', 'H', 0.96, 104.5),
  },
  {
    id: 'co2', name: 'Carbon Dioxide', iupac: 'Carbon dioxide', formula: 'CO2', smiles: 'O=C=O', mw: 44.01,
    type: 'inorganic', category: 'Oxide', geometry: 'linear', angles: [180], groups: ['oxide'],
    phase: 'gas', color: '#CBD5E1', dh: -393.5, s: 213.8, dg: -394.4, mp: 216.6, bp: 194.7,
    density: 0.00198, polarity: 'nonpolar', soluble: true, dipole: 0, hazards: ['Asphyxiant at high concentration'],
    struct: linear3('C', 'O', 'O', 1.16, 2),
  },
  {
    id: 'co', name: 'Carbon Monoxide', iupac: 'Carbon monoxide', formula: 'CO', smiles: '[C-]#[O+]', mw: 28.01,
    type: 'inorganic', category: 'Oxide', geometry: 'linear', angles: [180], groups: ['oxide'],
    phase: 'gas', color: '#94A3B8', dh: -110.5, s: 197.7, dg: -137.2, mp: 68.1, bp: 81.6,
    density: 0.00114, polarity: 'polar', soluble: false, dipole: 0.11, hazards: ['Acute toxicity', 'Flammable gas'],
    struct: linear2('C', 'O', 1.13, 3),
  },
  {
    id: 'nh3', name: 'Ammonia', iupac: 'Azane', formula: 'NH3', smiles: 'N', mw: 17.031,
    type: 'inorganic', category: 'Base', geometry: 'trigonal_pyramidal', angles: [107.0], groups: ['amine'],
    phase: 'gas', color: '#93C5FD', dh: -45.9, s: 192.8, dg: -16.4, mp: 195.4, bp: 239.8,
    density: 0.00073, polarity: 'polar', soluble: true, dipole: 1.47, pkb: 4.75, hazards: ['Corrosive', 'Toxic gas'],
    struct: trigonalPyramidal('N', 'H', 1.01, 107),
  },
  {
    id: 'h2o2', name: 'Hydrogen Peroxide', iupac: 'Dioxidane', formula: 'H2O2', smiles: 'OO', mw: 34.015,
    type: 'inorganic', category: 'Oxidizer', geometry: 'skewed', angles: [94.8, 111.5], groups: ['peroxide'],
    phase: 'liquid', color: '#BAE6FD', dh: -187.8, s: 109.6, dg: -120.4, mp: 272.7, bp: 423.4,
    density: 1.45, polarity: 'polar', soluble: true, dipole: 1.57, pka: 11.65, hazards: ['Strong oxidizer', 'Corrosive'],
    struct: {
      atoms: [
        { id: 0, element: 'O', x: -0.73, y: 0, z: 0 },
        { id: 1, element: 'O', x: 0.73, y: 0, z: 0 },
        { id: 2, element: 'H', x: -1.1, y: 0.88, z: 0.25 },
        { id: 3, element: 'H', x: 1.1, y: -0.5, z: 0.75 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1, length: 1.47 },
        { from: 0, to: 2, order: 1, length: 0.97 },
        { from: 1, to: 3, order: 1, length: 0.97 },
      ],
    },
  },
  {
    id: 'o3', name: 'Ozone', iupac: 'Trioxygen', formula: 'O3', smiles: '[O-][O+]=O', mw: 47.998,
    type: 'inorganic', category: 'Oxidizer', geometry: 'bent', angles: [116.8], groups: ['oxide'],
    phase: 'gas', color: '#38BDF8', dh: 142.7, s: 238.9, dg: 163.2, mp: 80.7, bp: 161.3,
    density: 0.00214, polarity: 'polar', soluble: false, dipole: 0.53, hazards: ['Strong oxidizer', 'Respiratory irritant'],
    struct: bent('O', 'O', 'O', 1.28, 116.8, 1.5),
  },
  {
    id: 'no2', name: 'Nitrogen Dioxide', iupac: 'Nitrogen dioxide', formula: 'NO2', smiles: '[O-][N+]=O', mw: 46.006,
    type: 'inorganic', category: 'Oxide', geometry: 'bent', angles: [134.1], groups: ['nitro', 'oxide'],
    phase: 'gas', color: '#B45309', dh: 33.2, s: 240.1, dg: 51.3, mp: 261.9, bp: 294.3,
    density: 0.00188, polarity: 'polar', soluble: true, dipole: 0.32, hazards: ['Toxic gas', 'Oxidizer'],
    struct: bent('N', 'O', 'O', 1.19, 134.1, 1.5),
  },
  {
    id: 'n2o', name: 'Nitrous Oxide', iupac: 'Dinitrogen monoxide', formula: 'N2O', smiles: '[N-]=[N+]=O', mw: 44.013,
    type: 'inorganic', category: 'Oxide', geometry: 'linear', angles: [180], groups: ['oxide'],
    phase: 'gas', color: '#E2E8F0', dh: 82.1, s: 219.9, dg: 104.2, mp: 182.3, bp: 184.7,
    density: 0.00198, polarity: 'polar', soluble: true, dipole: 0.17, hazards: ['Oxidizing gas', 'Anesthetic'],
    struct: linear3('N', 'N', 'O', 1.16, 2),
  },
  {
    id: 'so2', name: 'Sulfur Dioxide', iupac: 'Sulfur dioxide', formula: 'SO2', smiles: 'O=S=O', mw: 64.066,
    type: 'inorganic', category: 'Oxide', geometry: 'bent', angles: [119.3], groups: ['oxide'],
    phase: 'gas', color: '#FDE047', dh: -296.8, s: 248.2, dg: -300.1, mp: 200.5, bp: 263.1,
    density: 0.00263, polarity: 'polar', soluble: true, dipole: 1.63, hazards: ['Toxic gas', 'Acid rain precursor'],
    struct: bent('S', 'O', 'O', 1.43, 119.3, 2),
  },
  {
    id: 'so3', name: 'Sulfur Trioxide', iupac: 'Sulfur trioxide', formula: 'SO3', smiles: 'O=S(=O)=O', mw: 80.064,
    type: 'inorganic', category: 'Oxide', geometry: 'trigonal_planar', angles: [120], groups: ['oxide'],
    phase: 'liquid', color: '#FEF9C3', dh: -395.7, s: 256.8, dg: -371.1, mp: 290.0, bp: 318.0,
    density: 1.92, polarity: 'nonpolar', soluble: true, dipole: 0, hazards: ['Reacts violently with water', 'Corrosive'],
    struct: trigonalPlanar('S', ['O', 'O', 'O'], 1.42, [2, 2, 2]),
  },
  {
    id: 'h2s', name: 'Hydrogen Sulfide', iupac: 'Sulfane', formula: 'H2S', smiles: 'S', mw: 34.082,
    type: 'inorganic', category: 'Acid', geometry: 'bent', angles: [92.1], groups: ['thiol'],
    phase: 'gas', color: '#FACC15', dh: -20.6, s: 205.8, dg: -33.4, mp: 187.7, bp: 212.8,
    density: 0.00136, polarity: 'polar', soluble: true, dipole: 0.97, pka: 7.0, hazards: ['Extremely toxic', 'Flammable'],
    struct: bent('S', 'H', 'H', 1.34, 92.1),
  },
  {
    id: 'sf6', name: 'Sulfur Hexafluoride', iupac: 'Hexafluoro-λ6-sulfane', formula: 'SF6', smiles: 'FS(F)(F)(F)(F)F', mw: 146.055,
    type: 'inorganic', category: 'Halide', geometry: 'octahedral', angles: [90, 180], groups: ['halide'],
    phase: 'gas', color: '#A3E635', dh: -1220.5, s: 291.5, dg: -1116.5, mp: 222.4, bp: 209.3,
    density: 0.00617, polarity: 'nonpolar', soluble: false, dipole: 0, hazards: ['Potent greenhouse gas'],
    struct: octahedral('S', ['F', 'F', 'F', 'F', 'F', 'F'], 1.56),
  },
  {
    id: 'pcl5', name: 'Phosphorus Pentachloride', iupac: 'Pentachlorophosphorane', formula: 'PCl5', smiles: 'ClP(Cl)(Cl)(Cl)Cl', mw: 208.24,
    type: 'inorganic', category: 'Halide', geometry: 'trigonal_bipyramidal', angles: [90, 120], groups: ['halide'],
    phase: 'solid', color: '#D9F99D', dh: -443.5, s: 166.5, dg: -305.0, mp: 433.7, bp: 439.9,
    density: 2.10, polarity: 'nonpolar', soluble: true, dipole: 0, hazards: ['Corrosive', 'Reacts violently with water'],
    struct: trigonalBipyramidal('P', 'Cl', 2.02),
  },
  {
    id: 'bf3', name: 'Boron Trifluoride', iupac: 'Trifluoroborane', formula: 'BF3', smiles: 'FB(F)F', mw: 67.806,
    type: 'inorganic', category: 'Halide', geometry: 'trigonal_planar', angles: [120], groups: ['halide'],
    phase: 'gas', color: '#BEF264', dh: -1136.0, s: 254.4, dg: -1119.4, mp: 146.1, bp: 172.8,
    density: 0.00276, polarity: 'nonpolar', soluble: true, dipole: 0, hazards: ['Toxic gas', 'Strong Lewis acid'],
    struct: trigonalPlanar('B', ['F', 'F', 'F'], 1.31),
  },
  {
    id: 'hcn', name: 'Hydrogen Cyanide', iupac: 'Formonitrile', formula: 'HCN', smiles: 'C#N', mw: 27.026,
    type: 'inorganic', category: 'Acid', geometry: 'linear', angles: [180], groups: ['nitrile'],
    phase: 'liquid', color: '#93C5FD', dh: 135.1, s: 201.8, dg: 124.7, mp: 259.9, bp: 298.8,
    density: 0.687, polarity: 'polar', soluble: true, dipole: 2.98, pka: 9.21, hazards: ['Fatal if inhaled', 'Flammable'],
    struct: {
      atoms: [
        { id: 0, element: 'H', x: -1.07, y: 0, z: 0 },
        { id: 1, element: 'C', x: 0, y: 0, z: 0 },
        { id: 2, element: 'N', x: 1.15, y: 0, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1, length: 1.07 },
        { from: 1, to: 2, order: 3, length: 1.15 },
      ],
    },
  },
  {
    id: 'ph3', name: 'Phosphine', iupac: 'Phosphane', formula: 'PH3', smiles: 'P', mw: 33.998,
    type: 'inorganic', category: 'Hydride', geometry: 'trigonal_pyramidal', angles: [93.5], groups: ['hydride'],
    phase: 'gas', color: '#FDBA74', dh: 5.4, s: 210.2, dg: 13.4, mp: 139.4, bp: 185.4,
    density: 0.00138, polarity: 'polar', soluble: false, dipole: 0.58, hazards: ['Pyrophoric', 'Acutely toxic'],
    struct: trigonalPyramidal('P', 'H', 1.42, 93.5),
  },

  // === MINERAL ACIDS & BASES (17-26) ===
  {
    id: 'hcl', name: 'Hydrochloric Acid', iupac: 'Chlorane', formula: 'HCl', smiles: 'Cl', mw: 36.461,
    type: 'inorganic', category: 'Acid', geometry: 'linear', angles: [180], groups: ['acid', 'halide'],
    phase: 'gas', color: '#86EFAC', dh: -92.3, s: 186.9, dg: -95.3, mp: 158.9, bp: 188.1,
    density: 1.18, polarity: 'polar', soluble: true, dipole: 1.08, pka: -6.3, hazards: ['Strong acid', 'Corrosive'],
    struct: linear2('H', 'Cl', 1.27, 1),
  },
  {
    id: 'hf', name: 'Hydrofluoric Acid', iupac: 'Fluorane', formula: 'HF', smiles: 'F', mw: 20.006,
    type: 'inorganic', category: 'Acid', geometry: 'linear', angles: [180], groups: ['acid', 'halide'],
    phase: 'liquid', color: '#D9F99D', dh: -273.3, s: 173.8, dg: -275.4, mp: 189.6, bp: 292.7,
    density: 1.15, polarity: 'polar', soluble: true, dipole: 1.82, pka: 3.17, hazards: ['Extremely toxic', 'Etches glass'],
    struct: linear2('H', 'F', 0.92, 1),
  },
  {
    id: 'h2so4', name: 'Sulfuric Acid', iupac: 'Sulfuric acid', formula: 'H2SO4', smiles: 'OS(=O)(=O)O', mw: 98.079,
    type: 'inorganic', category: 'Acid', geometry: 'tetrahedral', angles: [109.5], groups: ['acid', 'hydroxyl'],
    phase: 'liquid', color: '#FEF08A', dh: -814.0, s: 156.9, dg: -690.0, mp: 283.5, bp: 610.0,
    density: 1.84, polarity: 'polar', soluble: true, dipole: 2.72, pka: -3.0, hazards: ['Strong acid', 'Severe burns', 'Dehydrating agent'],
    struct: {
      atoms: [
        { id: 0, element: 'S', x: 0, y: 0, z: 0 },
        { id: 1, element: 'O', x: 0.95, y: 0.95, z: 0.6 },
        { id: 2, element: 'O', x: -0.95, y: 0.95, z: -0.6 },
        { id: 3, element: 'O', x: 0.95, y: -0.95, z: -0.6 },
        { id: 4, element: 'O', x: -0.95, y: -0.95, z: 0.6 },
        { id: 5, element: 'H', x: 1.75, y: -0.8, z: -1.1 },
        { id: 6, element: 'H', x: -1.75, y: -0.8, z: 1.1 },
      ],
      bonds: [
        { from: 0, to: 1, order: 2, length: 1.42 },
        { from: 0, to: 2, order: 2, length: 1.42 },
        { from: 0, to: 3, order: 1, length: 1.57 },
        { from: 0, to: 4, order: 1, length: 1.57 },
        { from: 3, to: 5, order: 1, length: 0.97 },
        { from: 4, to: 6, order: 1, length: 0.97 },
      ],
    },
  },
  {
    id: 'hno3', name: 'Nitric Acid', iupac: 'Nitric acid', formula: 'HNO3', smiles: 'O[N+](=O)[O-]', mw: 63.012,
    type: 'inorganic', category: 'Acid', geometry: 'trigonal_planar', angles: [120], groups: ['acid', 'nitro'],
    phase: 'liquid', color: '#FDE68A', dh: -174.1, s: 155.6, dg: -80.7, mp: 231.6, bp: 356.0,
    density: 1.51, polarity: 'polar', soluble: true, dipole: 2.17, pka: -1.4, hazards: ['Strong acid', 'Strong oxidizer'],
    struct: {
      atoms: [
        { id: 0, element: 'N', x: 0, y: 0, z: 0 },
        { id: 1, element: 'O', x: 0, y: 1.21, z: 0 },
        { id: 2, element: 'O', x: 1.05, y: -0.6, z: 0 },
        { id: 3, element: 'O', x: -1.2, y: -0.65, z: 0 },
        { id: 4, element: 'H', x: -1.9, y: 0.05, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 2, length: 1.21 },
        { from: 0, to: 2, order: 1.5, length: 1.21 },
        { from: 0, to: 3, order: 1, length: 1.40 },
        { from: 3, to: 4, order: 1, length: 0.96 },
      ],
    },
  },
  {
    id: 'h3po4', name: 'Phosphoric Acid', iupac: 'Phosphoric acid', formula: 'H3PO4', smiles: 'OP(=O)(O)O', mw: 97.994,
    type: 'inorganic', category: 'Acid', geometry: 'tetrahedral', angles: [109.5], groups: ['acid', 'hydroxyl'],
    phase: 'solid', color: '#F1F5F9', dh: -1279.0, s: 110.5, dg: -1119.1, mp: 315.5, bp: 431.0,
    density: 1.88, polarity: 'polar', soluble: true, pka: 2.15, hazards: ['Corrosive'],
    struct: {
      atoms: [
        { id: 0, element: 'P', x: 0, y: 0, z: 0 },
        { id: 1, element: 'O', x: 0, y: 1.52, z: 0 },
        { id: 2, element: 'O', x: 1.4, y: -0.5, z: 0 },
        { id: 3, element: 'O', x: -0.7, y: -0.5, z: 1.2 },
        { id: 4, element: 'O', x: -0.7, y: -0.5, z: -1.2 },
        { id: 5, element: 'H', x: 2.1, y: 0.1, z: 0 },
        { id: 6, element: 'H', x: -1.1, y: 0.1, z: 1.8 },
        { id: 7, element: 'H', x: -1.1, y: 0.1, z: -1.8 },
      ],
      bonds: [
        { from: 0, to: 1, order: 2, length: 1.52 },
        { from: 0, to: 2, order: 1, length: 1.57 },
        { from: 0, to: 3, order: 1, length: 1.57 },
        { from: 0, to: 4, order: 1, length: 1.57 },
        { from: 2, to: 5, order: 1, length: 0.97 },
        { from: 3, to: 6, order: 1, length: 0.97 },
        { from: 4, to: 7, order: 1, length: 0.97 },
      ],
    },
  },
  {
    id: 'h2co3', name: 'Carbonic Acid', iupac: 'Carbonic acid', formula: 'H2CO3', smiles: 'OC(=O)O', mw: 62.025,
    type: 'inorganic', category: 'Acid', geometry: 'trigonal_planar', angles: [120], groups: ['acid', 'carbonyl', 'hydroxyl'],
    phase: 'liquid', color: '#E0F2FE', dh: -699.7, s: 187.4, dg: -623.1, mp: 273.15, bp: 373.15,
    density: 1.0, polarity: 'polar', soluble: true, pka: 6.35, hazards: [],
    struct: {
      atoms: [
        { id: 0, element: 'C', x: 0, y: 0, z: 0 },
        { id: 1, element: 'O', x: 0, y: 1.22, z: 0 },
        { id: 2, element: 'O', x: 1.15, y: -0.68, z: 0 },
        { id: 3, element: 'O', x: -1.15, y: -0.68, z: 0 },
        { id: 4, element: 'H', x: 1.85, y: -0.1, z: 0 },
        { id: 5, element: 'H', x: -1.85, y: -0.1, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 2, length: 1.22 },
        { from: 0, to: 2, order: 1, length: 1.34 },
        { from: 0, to: 3, order: 1, length: 1.34 },
        { from: 2, to: 4, order: 1, length: 0.97 },
        { from: 3, to: 5, order: 1, length: 0.97 },
      ],
    },
  },
  {
    id: 'naoh', name: 'Sodium Hydroxide', iupac: 'Sodium hydroxide', formula: 'NaOH', smiles: '[Na+].[OH-]', mw: 39.997,
    type: 'inorganic', category: 'Base', geometry: 'linear', angles: [180], groups: ['hydroxyl', 'base'],
    phase: 'solid', color: '#F8FAFC', dh: -425.6, s: 64.5, dg: -379.5, mp: 596.0, bp: 1661.0,
    density: 2.13, polarity: 'ionic', soluble: true, pkb: -0.56, hazards: ['Strong caustic base', 'Severe burns'],
    struct: {
      atoms: [
        { id: 0, element: 'Na', x: -1.5, y: 0, z: 0 },
        { id: 1, element: 'O', x: 0.45, y: 0, z: 0 },
        { id: 2, element: 'H', x: 1.42, y: 0, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1, length: 1.95 },
        { from: 1, to: 2, order: 1, length: 0.97 },
      ],
    },
  },
  {
    id: 'koh', name: 'Potassium Hydroxide', iupac: 'Potassium hydroxide', formula: 'KOH', smiles: '[K+].[OH-]', mw: 56.106,
    type: 'inorganic', category: 'Base', geometry: 'linear', angles: [180], groups: ['hydroxyl', 'base'],
    phase: 'solid', color: '#F8FAFC', dh: -424.7, s: 78.9, dg: -378.9, mp: 633.0, bp: 1600.0,
    density: 2.04, polarity: 'ionic', soluble: true, pkb: -0.5, hazards: ['Strong caustic base'],
    struct: {
      atoms: [
        { id: 0, element: 'K', x: -1.65, y: 0, z: 0 },
        { id: 1, element: 'O', x: 0.55, y: 0, z: 0 },
        { id: 2, element: 'H', x: 1.52, y: 0, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1, length: 2.2 },
        { from: 1, to: 2, order: 1, length: 0.97 },
      ],
    },
  },

  // === SALTS, OXIDES & COORDINATION COMPOUNDS (25-36) ===
  {
    id: 'nacl', name: 'Sodium Chloride', iupac: 'Sodium chloride', formula: 'NaCl', smiles: '[Na+].[Cl-]', mw: 58.443,
    type: 'inorganic', category: 'Salt', geometry: 'cubic', angles: [90], groups: ['halide', 'salt'],
    phase: 'solid', color: '#FFFFFF', dh: -411.2, s: 72.1, dg: -384.1, mp: 1074.0, bp: 1738.0,
    density: 2.165, polarity: 'ionic', soluble: true, hazards: [],
    struct: ionicCluster('Na', 'Cl', 2.4),
  },
  {
    id: 'kcl', name: 'Potassium Chloride', iupac: 'Potassium chloride', formula: 'KCl', smiles: '[K+].[Cl-]', mw: 74.551,
    type: 'inorganic', category: 'Salt', geometry: 'cubic', angles: [90], groups: ['halide', 'salt'],
    phase: 'solid', color: '#F8FAFC', dh: -436.5, s: 82.6, dg: -408.5, mp: 1043.0, bp: 1693.0,
    density: 1.984, polarity: 'ionic', soluble: true, hazards: [],
    struct: ionicCluster('K', 'Cl', 2.6),
  },
  {
    id: 'caco3', name: 'Calcium Carbonate', iupac: 'Calcium carbonate', formula: 'CaCO3', smiles: '[Ca+2].[O-]C(=O)[O-]', mw: 100.087,
    type: 'inorganic', category: 'Salt', geometry: 'trigonal_planar', angles: [120], groups: ['carbonate', 'salt'],
    phase: 'solid', color: '#F1F5F9', dh: -1207.6, s: 91.7, dg: -1129.1, mp: 1100.0, bp: 1170.0,
    density: 2.71, polarity: 'ionic', soluble: false, hazards: [],
    struct: {
      atoms: [
        { id: 0, element: 'C', x: 0, y: 0, z: 0 },
        { id: 1, element: 'O', x: 0, y: 1.28, z: 0 },
        { id: 2, element: 'O', x: 1.11, y: -0.64, z: 0 },
        { id: 3, element: 'O', x: -1.11, y: -0.64, z: 0 },
        { id: 4, element: 'Ca', x: 0, y: -2.15, z: 0.4 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1.5, length: 1.28 },
        { from: 0, to: 2, order: 1.5, length: 1.28 },
        { from: 0, to: 3, order: 1.5, length: 1.28 },
        { from: 2, to: 4, order: 1 },
        { from: 3, to: 4, order: 1 },
      ],
    },
  },
  {
    id: 'nahco3', name: 'Sodium Bicarbonate', iupac: 'Sodium hydrogen carbonate', formula: 'NaHCO3', smiles: '[Na+].OC(=O)[O-]', mw: 84.007,
    type: 'inorganic', category: 'Salt', geometry: 'trigonal_planar', angles: [120], groups: ['carbonate', 'salt'],
    phase: 'solid', color: '#FFFFFF', dh: -950.8, s: 101.7, dg: -851.0, mp: 323.0, bp: 543.0,
    density: 2.20, polarity: 'ionic', soluble: true, pka: 10.33, hazards: [],
    struct: {
      atoms: [
        { id: 0, element: 'C', x: 0, y: 0, z: 0 },
        { id: 1, element: 'O', x: 0, y: 1.26, z: 0 },
        { id: 2, element: 'O', x: 1.12, y: -0.65, z: 0 },
        { id: 3, element: 'O', x: -1.12, y: -0.65, z: 0 },
        { id: 4, element: 'H', x: -1.85, y: -0.05, z: 0 },
        { id: 5, element: 'Na', x: 2.3, y: 0.3, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 2 }, { from: 0, to: 2, order: 1 },
        { from: 0, to: 3, order: 1 }, { from: 3, to: 4, order: 1 }, { from: 2, to: 5, order: 1 },
      ],
    },
  },
  {
    id: 'fe2o3', name: 'Iron(III) Oxide', iupac: 'Diiron trioxide', formula: 'Fe2O3', smiles: 'O=[Fe]O[Fe]=O', mw: 159.687,
    type: 'inorganic', category: 'Oxide', geometry: 'trigonal', angles: [120], groups: ['oxide'],
    phase: 'solid', color: '#B45309', dh: -824.2, s: 87.4, dg: -742.2, mp: 1838.0, bp: 2260.0,
    density: 5.24, polarity: 'ionic', soluble: false, hazards: [],
    struct: {
      atoms: [
        { id: 0, element: 'O', x: 0, y: 0, z: 0 },
        { id: 1, element: 'Fe', x: -1.65, y: 0.55, z: 0 },
        { id: 2, element: 'Fe', x: 1.65, y: 0.55, z: 0 },
        { id: 3, element: 'O', x: -2.95, y: -0.35, z: 0 },
        { id: 4, element: 'O', x: 2.95, y: -0.35, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1 }, { from: 0, to: 2, order: 1 },
        { from: 1, to: 3, order: 2 }, { from: 2, to: 4, order: 2 },
      ],
    },
  },
  {
    id: 'mgo', name: 'Magnesium Oxide', iupac: 'Oxomagnesium', formula: 'MgO', smiles: '[Mg+2].[O-2]', mw: 40.304,
    type: 'inorganic', category: 'Oxide', geometry: 'cubic', angles: [90], groups: ['oxide'],
    phase: 'solid', color: '#F8FAFC', dh: -601.6, s: 27.0, dg: -569.3, mp: 3125.0, bp: 3873.0,
    density: 3.58, polarity: 'ionic', soluble: false, hazards: [],
    struct: ionicCluster('Mg', 'O', 2.1),
  },
  {
    id: 'cuo', name: 'Copper(II) Oxide', iupac: 'Copper(II) oxide', formula: 'CuO', smiles: 'O=[Cu]', mw: 79.545,
    type: 'inorganic', category: 'Oxide', geometry: 'square_planar', angles: [90], groups: ['oxide'],
    phase: 'solid', color: '#1E293B', dh: -157.3, s: 42.6, dg: -129.7, mp: 1599.0, bp: 2273.0,
    density: 6.31, polarity: 'ionic', soluble: false, hazards: ['Harmful if swallowed'],
    struct: ionicCluster('Cu', 'O', 1.95),
  },
  {
    id: 'cuso4', name: 'Copper(II) Sulfate', iupac: 'Copper(II) sulfate', formula: 'CuSO4', smiles: '[Cu+2].[O-]S(=O)(=O)[O-]', mw: 159.609,
    type: 'inorganic', category: 'Salt', geometry: 'tetrahedral', angles: [109.5], groups: ['salt'],
    phase: 'solid', color: '#0284C7', dh: -771.4, s: 109.2, dg: -662.2, mp: 383.0, bp: 923.0,
    density: 3.60, polarity: 'ionic', soluble: true, hazards: ['Irritant', 'Environmental hazard'],
    struct: {
      atoms: [
        { id: 0, element: 'S', x: 0, y: 0, z: 0 },
        { id: 1, element: 'O', x: 0.9, y: 0.9, z: 0.6 },
        { id: 2, element: 'O', x: -0.9, y: 0.9, z: -0.6 },
        { id: 3, element: 'O', x: 0.9, y: -0.9, z: -0.6 },
        { id: 4, element: 'O', x: -0.9, y: -0.9, z: 0.6 },
        { id: 5, element: 'Cu', x: 0, y: -2.4, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 2 }, { from: 0, to: 2, order: 2 },
        { from: 0, to: 3, order: 1 }, { from: 0, to: 4, order: 1 },
        { from: 3, to: 5, order: 1 }, { from: 4, to: 5, order: 1 },
      ],
    },
  },
  {
    id: 'agno3', name: 'Silver Nitrate', iupac: 'Silver(I) nitrate', formula: 'AgNO3', smiles: '[Ag+].[O-][N+](=O)[O-]', mw: 169.873,
    type: 'inorganic', category: 'Salt', geometry: 'trigonal_planar', angles: [120], groups: ['salt', 'nitro'],
    phase: 'solid', color: '#E2E8F0', dh: -124.4, s: 140.9, dg: -33.4, mp: 485.0, bp: 713.0,
    density: 4.35, polarity: 'ionic', soluble: true, hazards: ['Oxidizer', 'Corrosive', 'Stains skin'],
    struct: {
      atoms: [
        { id: 0, element: 'N', x: 0, y: 0, z: 0 },
        { id: 1, element: 'O', x: 0, y: 1.24, z: 0 },
        { id: 2, element: 'O', x: 1.08, y: -0.62, z: 0 },
        { id: 3, element: 'O', x: -1.08, y: -0.62, z: 0 },
        { id: 4, element: 'Ag', x: 0, y: -2.35, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 2 }, { from: 0, to: 2, order: 1.5 },
        { from: 0, to: 3, order: 1.5 }, { from: 2, to: 4, order: 1 }, { from: 3, to: 4, order: 1 },
      ],
    },
  },
  {
    id: 'agcl', name: 'Silver Chloride', iupac: 'Silver(I) chloride', formula: 'AgCl', smiles: '[Ag+].[Cl-]', mw: 143.321,
    type: 'inorganic', category: 'Salt', geometry: 'cubic', angles: [90], groups: ['halide', 'salt'],
    phase: 'solid', color: '#F8FAFC', dh: -127.0, s: 96.3, dg: -109.8, mp: 728.0, bp: 1820.0,
    density: 5.56, polarity: 'ionic', soluble: false, hazards: ['Light-sensitive'],
    struct: ionicCluster('Ag', 'Cl', 2.45),
  },
  {
    id: 'kmno4', name: 'Potassium Permanganate', iupac: 'Potassium permanganate', formula: 'KMnO4', smiles: '[K+].[O-][Mn](=O)(=O)=O', mw: 158.034,
    type: 'inorganic', category: 'Oxidizer', geometry: 'tetrahedral', angles: [109.5], groups: ['oxide', 'salt'],
    phase: 'solid', color: '#9333EA', dh: -837.2, s: 171.7, dg: -737.6, mp: 513.0, bp: 513.0,
    density: 2.70, polarity: 'ionic', soluble: true, hazards: ['Strong oxidizer', 'Intense purple stain'],
    struct: tetrahedral('Mn', ['O', 'O', 'O', 'O'], 1.63, [2, 2, 2, 1]),
  },
  {
    id: 'cisplatin', name: 'Cisplatin', iupac: 'cis-Diamminedichloroplatinum(II)', formula: 'Pt(NH3)2Cl2', smiles: 'N.[Pt](Cl)(Cl)N', mw: 300.05,
    type: 'coordination', category: 'Coordination', geometry: 'square_planar', angles: [90, 180], groups: ['amine', 'halide'],
    phase: 'solid', color: '#FACC15', dh: -475.0, s: 240.0, dg: -350.0, mp: 543.0, bp: 543.0,
    density: 3.74, polarity: 'polar', soluble: true, dipole: 8.6, hazards: ['Cytotoxic chemotherapy agent'],
    struct: squarePlanar('Pt', ['N', 'N', 'Cl', 'Cl'], 2.15),
  },
  {
    id: 'hexacyanoferrate', name: 'Ferrocyanide Ion', iupac: 'Hexacyanoferrate(II)', formula: '[Fe(CN)6]4-', smiles: '[C-]#N', mw: 211.95,
    type: 'coordination', category: 'Coordination', geometry: 'octahedral', angles: [90, 180], groups: ['nitrile'],
    phase: 'solid', color: '#FDE047', dh: 455.6, s: 95.0, dg: 695.0, mp: 343.0, bp: 673.0,
    density: 1.85, polarity: 'ionic', soluble: true, hazards: ['Releases HCN with strong acids'],
    struct: octahedral('Fe', ['C', 'C', 'C', 'C', 'C', 'C'], 1.92),
  },

  // === HYDROCARBONS: ALKANES, ALKENES, ALKYNES, AROMATICS (37-49) ===
  {
    id: 'methane', name: 'Methane', iupac: 'Methane', formula: 'CH4', smiles: 'C', mw: 16.043,
    type: 'organic', category: 'Hydrocarbon', geometry: 'tetrahedral', angles: [109.5], groups: ['alkane'],
    phase: 'gas', color: '#94A3B8', dh: -74.6, s: 186.3, dg: -50.5, mp: 90.7, bp: 111.7,
    density: 0.00066, polarity: 'nonpolar', soluble: false, dipole: 0, pka: 50, hazards: ['Extremely flammable gas'],
    struct: tetrahedral('C', ['H', 'H', 'H', 'H'], 1.09),
  },
  {
    id: 'ethane', name: 'Ethane', iupac: 'Ethane', formula: 'C2H6', smiles: 'CC', mw: 30.07,
    type: 'organic', category: 'Hydrocarbon', geometry: 'tetrahedral', angles: [109.5], groups: ['alkane'],
    phase: 'gas', color: '#94A3B8', dh: -84.0, s: 229.2, dg: -32.0, mp: 90.4, bp: 184.6,
    density: 0.00126, polarity: 'nonpolar', soluble: false, dipole: 0, hazards: ['Flammable gas'],
    struct: alkaneChain(2),
  },
  {
    id: 'propane', name: 'Propane', iupac: 'Propane', formula: 'C3H8', smiles: 'CCC', mw: 44.097,
    type: 'organic', category: 'Hydrocarbon', geometry: 'tetrahedral', angles: [109.5], groups: ['alkane'],
    phase: 'gas', color: '#94A3B8', dh: -103.8, s: 270.3, dg: -23.4, mp: 85.5, bp: 231.1,
    density: 0.00188, polarity: 'nonpolar', soluble: false, dipole: 0.08, hazards: ['Flammable gas'],
    struct: alkaneChain(3),
  },
  {
    id: 'butane', name: 'Butane', iupac: 'Butane', formula: 'C4H10', smiles: 'CCCC', mw: 58.123,
    type: 'organic', category: 'Hydrocarbon', geometry: 'tetrahedral', angles: [109.5], groups: ['alkane'],
    phase: 'gas', color: '#94A3B8', dh: -125.7, s: 310.1, dg: -17.0, mp: 134.9, bp: 272.7,
    density: 0.00248, polarity: 'nonpolar', soluble: false, dipole: 0.05, hazards: ['Flammable gas'],
    struct: alkaneChain(4),
  },
  {
    id: 'hexane', name: 'Hexane', iupac: 'Hexane', formula: 'C6H14', smiles: 'CCCCCC', mw: 86.178,
    type: 'organic', category: 'Solvent', geometry: 'tetrahedral', angles: [109.5], groups: ['alkane'],
    phase: 'liquid', color: '#E2E8F0', dh: -198.7, s: 296.1, dg: -4.0, mp: 178.0, bp: 341.9,
    density: 0.655, polarity: 'nonpolar', soluble: false, dipole: 0, hazards: ['Flammable', 'Neurotoxin'],
    struct: alkaneChain(6),
  },
  {
    id: 'cyclohexane', name: 'Cyclohexane', iupac: 'Cyclohexane', formula: 'C6H12', smiles: 'C1CCCCC1', mw: 84.162,
    type: 'organic', category: 'Hydrocarbon', geometry: 'chair', angles: [109.5], groups: ['alkane'],
    phase: 'liquid', color: '#E2E8F0', dh: -156.4, s: 204.4, dg: 26.7, mp: 279.6, bp: 353.9,
    density: 0.779, polarity: 'nonpolar', soluble: false, dipole: 0, hazards: ['Flammable'],
    struct: {
      atoms: [
        ...Array.from({ length: 6 }, (_, i) => {
          const a = (i * Math.PI) / 3;
          return { id: i, element: 'C', x: 1.45 * Math.cos(a), y: 1.45 * Math.sin(a), z: i % 2 === 0 ? 0.25 : -0.25 };
        }),
        ...Array.from({ length: 6 }, (_, i) => {
          const a = (i * Math.PI) / 3;
          return { id: i + 6, element: 'H', x: 2.35 * Math.cos(a), y: 2.35 * Math.sin(a), z: i % 2 === 0 ? 0.55 : -0.55 };
        }),
      ],
      bonds: [
        ...Array.from({ length: 6 }, (_, i) => ({ from: i, to: (i + 1) % 6, order: 1 as const, length: 1.54 })),
        ...Array.from({ length: 6 }, (_, i) => ({ from: i, to: i + 6, order: 1 as const, length: 1.09 })),
      ],
    },
  },
  {
    id: 'ethylene', name: 'Ethylene', iupac: 'Ethene', formula: 'C2H4', smiles: 'C=C', mw: 28.054,
    type: 'organic', category: 'Monomer', geometry: 'trigonal_planar', angles: [120], groups: ['alkene'],
    phase: 'gas', color: '#A7F3D0', dh: 52.4, s: 219.3, dg: 68.4, mp: 104.0, bp: 169.4,
    density: 0.00118, polarity: 'nonpolar', soluble: false, dipole: 0, hazards: ['Flammable gas'],
    struct: {
      atoms: [
        { id: 0, element: 'C', x: -0.67, y: 0, z: 0 },
        { id: 1, element: 'C', x: 0.67, y: 0, z: 0 },
        { id: 2, element: 'H', x: -1.23, y: 0.92, z: 0 },
        { id: 3, element: 'H', x: -1.23, y: -0.92, z: 0 },
        { id: 4, element: 'H', x: 1.23, y: 0.92, z: 0 },
        { id: 5, element: 'H', x: 1.23, y: -0.92, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 2, length: 1.34 },
        { from: 0, to: 2, order: 1 }, { from: 0, to: 3, order: 1 },
        { from: 1, to: 4, order: 1 }, { from: 1, to: 5, order: 1 },
      ],
    },
  },
  {
    id: 'propene', name: 'Propene', iupac: 'Prop-1-ene', formula: 'C3H6', smiles: 'CC=C', mw: 42.081,
    type: 'organic', category: 'Monomer', geometry: 'trigonal_planar', angles: [120, 109.5], groups: ['alkene'],
    phase: 'gas', color: '#A7F3D0', dh: 20.0, s: 266.6, dg: 62.2, mp: 87.9, bp: 225.5,
    density: 0.00181, polarity: 'nonpolar', soluble: false, dipole: 0.37, hazards: ['Flammable gas'],
    struct: {
      atoms: [
        { id: 0, element: 'C', x: -1.35, y: -0.2, z: 0 },
        { id: 1, element: 'C', x: -0.05, y: 0.15, z: 0 },
        { id: 2, element: 'C', x: 1.25, y: -0.6, z: 0 },
        { id: 3, element: 'H', x: -2.0, y: 0.65, z: 0 },
        { id: 4, element: 'H', x: -1.65, y: -1.22, z: 0 },
        { id: 5, element: 'H', x: 0.05, y: 1.22, z: 0 },
        { id: 6, element: 'H', x: 2.05, y: 0.1, z: 0 },
        { id: 7, element: 'H', x: 1.35, y: -1.25, z: 0.85 },
        { id: 8, element: 'H', x: 1.35, y: -1.25, z: -0.85 },
      ],
      bonds: [
        { from: 0, to: 1, order: 2, length: 1.34 }, { from: 1, to: 2, order: 1, length: 1.50 },
        { from: 0, to: 3, order: 1 }, { from: 0, to: 4, order: 1 }, { from: 1, to: 5, order: 1 },
        { from: 2, to: 6, order: 1 }, { from: 2, to: 7, order: 1 }, { from: 2, to: 8, order: 1 },
      ],
    },
  },
  {
    id: 'acetylene', name: 'Acetylene', iupac: 'Ethyne', formula: 'C2H2', smiles: 'C#C', mw: 26.038,
    type: 'organic', category: 'Hydrocarbon', geometry: 'linear', angles: [180], groups: ['alkyne'],
    phase: 'gas', color: '#FDE68A', dh: 227.4, s: 200.9, dg: 209.9, mp: 192.4, bp: 189.2,
    density: 0.00110, polarity: 'nonpolar', soluble: true, dipole: 0, pka: 25, hazards: ['Extremely flammable', 'Unstable under pressure'],
    struct: {
      atoms: [
        { id: 0, element: 'H', x: -1.66, y: 0, z: 0 },
        { id: 1, element: 'C', x: -0.60, y: 0, z: 0 },
        { id: 2, element: 'C', x: 0.60, y: 0, z: 0 },
        { id: 3, element: 'H', x: 1.66, y: 0, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1, length: 1.06 },
        { from: 1, to: 2, order: 3, length: 1.20 },
        { from: 2, to: 3, order: 1, length: 1.06 },
      ],
    },
  },
  {
    id: 'benzene', name: 'Benzene', iupac: 'Benzene', formula: 'C6H6', smiles: 'c1ccccc1', mw: 78.114,
    type: 'organic', category: 'Aromatic', geometry: 'planar', angles: [120], groups: ['aromatic'],
    phase: 'liquid', color: '#E0E7FF', dh: 49.0, s: 173.4, dg: 124.5, mp: 278.7, bp: 353.3,
    density: 0.876, polarity: 'nonpolar', soluble: false, dipole: 0, hazards: ['Carcinogen', 'Flammable'],
    struct: benzeneWithSubstituents(),
  },
  {
    id: 'toluene', name: 'Toluene', iupac: 'Methylbenzene', formula: 'C7H8', smiles: 'Cc1ccccc1', mw: 92.141,
    type: 'organic', category: 'Aromatic', geometry: 'planar', angles: [120, 109.5], groups: ['aromatic', 'alkane'],
    phase: 'liquid', color: '#E0E7FF', dh: 12.0, s: 221.0, dg: 113.8, mp: 178.0, bp: 383.8,
    density: 0.867, polarity: 'nonpolar', soluble: false, dipole: 0.36, hazards: ['Flammable', 'Reproductive toxin'],
    struct: benzeneWithSubstituents({
      0: { element: 'C', extra: [{ element: 'H', dx: 0.8, dy: 0.65, dz: 0 }, { element: 'H', dx: 0.4, dy: -0.5, dz: 0.8 }, { element: 'H', dx: 0.4, dy: -0.5, dz: -0.8 }] },
    }),
  },
  {
    id: 'phenol', name: 'Phenol', iupac: 'Phenol', formula: 'C6H6O', smiles: 'Oc1ccccc1', mw: 94.113,
    type: 'organic', category: 'Aromatic', geometry: 'planar', angles: [120], groups: ['aromatic', 'phenol', 'hydroxyl'],
    phase: 'solid', color: '#FCE7F3', dh: -165.1, s: 144.0, dg: -50.4, mp: 313.7, bp: 455.0,
    density: 1.07, polarity: 'polar', soluble: true, dipole: 1.22, pka: 9.95, hazards: ['Toxic', 'Corrosive'],
    struct: benzeneWithSubstituents({ 0: { element: 'O', extra: [{ element: 'H', dx: 0.65, dy: 0.72, dz: 0 }] } }),
  },
  {
    id: 'aniline', name: 'Aniline', iupac: 'Phenylamine', formula: 'C6H7N', smiles: 'Nc1ccccc1', mw: 93.129,
    type: 'organic', category: 'Aromatic', geometry: 'planar', angles: [120], groups: ['aromatic', 'amine'],
    phase: 'liquid', color: '#FEF3C7', dh: 31.3, s: 191.3, dg: 149.1, mp: 267.1, bp: 457.3,
    density: 1.02, polarity: 'polar', soluble: true, dipole: 1.53, pkb: 9.4, hazards: ['Toxic', 'Suspected carcinogen'],
    struct: benzeneWithSubstituents({ 0: { element: 'N', extra: [{ element: 'H', dx: 0.7, dy: 0.55, dz: 0.45 }, { element: 'H', dx: 0.7, dy: -0.55, dz: 0.45 }] } }),
  },
  {
    id: 'nitrobenzene', name: 'Nitrobenzene', iupac: 'Nitrobenzene', formula: 'C6H5NO2', smiles: '[O-][N+](=O)c1ccccc1', mw: 123.111,
    type: 'organic', category: 'Aromatic', geometry: 'planar', angles: [120], groups: ['aromatic', 'nitro'],
    phase: 'liquid', color: '#FEF08A', dh: 12.5, s: 224.3, dg: 146.2, mp: 278.9, bp: 484.0,
    density: 1.20, polarity: 'polar', soluble: false, dipole: 4.22, hazards: ['Toxic', 'Suspected carcinogen'],
    struct: benzeneWithSubstituents({ 0: { element: 'N', extra: [{ element: 'O', dx: 0.85, dy: 0.85, dz: 0, order: 2 }, { element: 'O', dx: 0.85, dy: -0.85, dz: 0, order: 1 }] } }),
  },
  {
    id: 'styrene', name: 'Styrene', iupac: 'Ethenylbenzene', formula: 'C8H8', smiles: 'C=Cc1ccccc1', mw: 104.152,
    type: 'organic', category: 'Monomer', geometry: 'planar', angles: [120], groups: ['aromatic', 'alkene'],
    phase: 'liquid', color: '#E0F2FE', dh: 103.8, s: 237.6, dg: 202.4, mp: 242.5, bp: 418.0,
    density: 0.909, polarity: 'nonpolar', soluble: false, dipole: 0.13, hazards: ['Flammable', 'Irritant'],
    struct: benzeneWithSubstituents({ 0: { element: 'C', extra: [{ element: 'C', dx: 1.15, dy: 0.65, dz: 0, order: 2 }, { element: 'H', dx: 0.15, dy: -0.98, dz: 0 }] } }),
  },

  // === ALCOHOLS, ETHERS, CARBONYL, CARBOXYLIC ACIDS, ESTERS (50-65) ===
  {
    id: 'methanol', name: 'Methanol', iupac: 'Methanol', formula: 'CH3OH', smiles: 'CO', mw: 32.042,
    type: 'organic', category: 'Alcohol', geometry: 'tetrahedral', angles: [109.5, 108.5], groups: ['alcohol', 'hydroxyl'],
    phase: 'liquid', color: '#BAE6FD', dh: -239.2, s: 126.8, dg: -166.6, mp: 175.5, bp: 337.9,
    density: 0.792, polarity: 'polar', soluble: true, dipole: 1.70, pka: 15.5, hazards: ['Flammable', 'Toxic (causes blindness)'],
    struct: alkaneChain(1, 'OH'),
  },
  {
    id: 'ethanol', name: 'Ethanol', iupac: 'Ethanol', formula: 'C2H5OH', smiles: 'CCO', mw: 46.069,
    type: 'organic', category: 'Alcohol', geometry: 'tetrahedral', angles: [109.5], groups: ['alcohol', 'hydroxyl'],
    phase: 'liquid', color: '#BAE6FD', dh: -277.6, s: 160.7, dg: -174.8, mp: 159.1, bp: 351.5,
    density: 0.789, polarity: 'polar', soluble: true, dipole: 1.69, pka: 15.9, hazards: ['Flammable liquid'],
    struct: alkaneChain(2, 'OH'),
  },
  {
    id: 'isopropanol', name: 'Isopropanol', iupac: 'Propan-2-ol', formula: 'C3H8O', smiles: 'CC(O)C', mw: 60.096,
    type: 'organic', category: 'Alcohol', geometry: 'tetrahedral', angles: [109.5], groups: ['alcohol', 'hydroxyl'],
    phase: 'liquid', color: '#BAE6FD', dh: -318.1, s: 180.6, dg: -180.3, mp: 184.0, bp: 355.6,
    density: 0.786, polarity: 'polar', soluble: true, dipole: 1.66, pka: 16.5, hazards: ['Flammable'],
    struct: alkaneChain(3, 'OH'),
  },
  {
    id: 'diethyl-ether', name: 'Diethyl Ether', iupac: 'Ethoxyethane', formula: 'C4H10O', smiles: 'CCOCC', mw: 74.123,
    type: 'organic', category: 'Solvent', geometry: 'bent', angles: [112, 109.5], groups: ['ether'],
    phase: 'liquid', color: '#E0F2FE', dh: -279.3, s: 253.1, dg: -116.7, mp: 156.9, bp: 307.8,
    density: 0.713, polarity: 'polar', soluble: false, dipole: 1.15, hazards: ['Extremely flammable', 'Peroxide former'],
    struct: {
      atoms: [
        { id: 0, element: 'O', x: 0, y: 0.45, z: 0 },
        { id: 1, element: 'C', x: -1.18, y: -0.35, z: 0 },
        { id: 2, element: 'C', x: 1.18, y: -0.35, z: 0 },
        { id: 3, element: 'C', x: -2.42, y: 0.5, z: 0 },
        { id: 4, element: 'C', x: 2.42, y: 0.5, z: 0 },
        { id: 5, element: 'H', x: -1.18, y: -0.95, z: 0.88 },
        { id: 6, element: 'H', x: -1.18, y: -0.95, z: -0.88 },
        { id: 7, element: 'H', x: 1.18, y: -0.95, z: 0.88 },
        { id: 8, element: 'H', x: 1.18, y: -0.95, z: -0.88 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1 }, { from: 0, to: 2, order: 1 },
        { from: 1, to: 3, order: 1 }, { from: 2, to: 4, order: 1 },
        { from: 1, to: 5, order: 1 }, { from: 1, to: 6, order: 1 },
        { from: 2, to: 7, order: 1 }, { from: 2, to: 8, order: 1 },
      ],
    },
  },
  {
    id: 'formaldehyde', name: 'Formaldehyde', iupac: 'Methanal', formula: 'CH2O', smiles: 'C=O', mw: 30.026,
    type: 'organic', category: 'Carbonyl', geometry: 'trigonal_planar', angles: [120], groups: ['aldehyde', 'carbonyl'],
    phase: 'gas', color: '#E2E8F0', dh: -108.6, s: 218.8, dg: -102.5, mp: 181.2, bp: 254.1,
    density: 0.815, polarity: 'polar', soluble: true, dipole: 2.33, hazards: ['Carcinogen', 'Toxic'],
    struct: trigonalPlanar('C', ['O', 'H', 'H'], 1.18, [2, 1, 1]),
  },
  {
    id: 'acetaldehyde', name: 'Acetaldehyde', iupac: 'Ethanal', formula: 'C2H4O', smiles: 'CC=O', mw: 44.053,
    type: 'organic', category: 'Carbonyl', geometry: 'trigonal_planar', angles: [120], groups: ['aldehyde', 'carbonyl'],
    phase: 'liquid', color: '#E2E8F0', dh: -192.3, s: 160.2, dg: -128.1, mp: 149.7, bp: 293.4,
    density: 0.784, polarity: 'polar', soluble: true, dipole: 2.69, hazards: ['Extremely flammable', 'Suspected carcinogen'],
    struct: alkaneChain(2, 'CHO'),
  },
  {
    id: 'acetone', name: 'Acetone', iupac: 'Propan-2-one', formula: 'C3H6O', smiles: 'CC(=O)C', mw: 58.08,
    type: 'organic', category: 'Solvent', geometry: 'trigonal_planar', angles: [120, 109.5], groups: ['ketone', 'carbonyl'],
    phase: 'liquid', color: '#DBEAFE', dh: -248.4, s: 200.4, dg: -155.4, mp: 178.5, bp: 329.2,
    density: 0.784, polarity: 'polar', soluble: true, dipole: 2.88, pka: 19.2, hazards: ['Flammable', 'Eye irritant'],
    struct: {
      atoms: [
        { id: 0, element: 'C', x: 0, y: 0, z: 0 },
        { id: 1, element: 'O', x: 0, y: 1.22, z: 0 },
        { id: 2, element: 'C', x: -1.32, y: -0.75, z: 0 },
        { id: 3, element: 'C', x: 1.32, y: -0.75, z: 0 },
        { id: 4, element: 'H', x: -2.15, y: -0.05, z: 0 },
        { id: 5, element: 'H', x: -1.38, y: -1.38, z: 0.88 },
        { id: 6, element: 'H', x: -1.38, y: -1.38, z: -0.88 },
        { id: 7, element: 'H', x: 2.15, y: -0.05, z: 0 },
        { id: 8, element: 'H', x: 1.38, y: -1.38, z: 0.88 },
        { id: 9, element: 'H', x: 1.38, y: -1.38, z: -0.88 },
      ],
      bonds: [
        { from: 0, to: 1, order: 2, length: 1.22 },
        { from: 0, to: 2, order: 1, length: 1.51 },
        { from: 0, to: 3, order: 1, length: 1.51 },
        { from: 2, to: 4, order: 1 }, { from: 2, to: 5, order: 1 }, { from: 2, to: 6, order: 1 },
        { from: 3, to: 7, order: 1 }, { from: 3, to: 8, order: 1 }, { from: 3, to: 9, order: 1 },
      ],
    },
  },
  {
    id: 'formic-acid', name: 'Formic Acid', iupac: 'Methanoic acid', formula: 'HCOOH', smiles: 'O=CO', mw: 46.025,
    type: 'organic', category: 'Acid', geometry: 'trigonal_planar', angles: [120], groups: ['carboxylic_acid', 'carbonyl'],
    phase: 'liquid', color: '#FEF9C3', dh: -425.0, s: 129.0, dg: -361.4, mp: 281.5, bp: 374.0,
    density: 1.22, polarity: 'polar', soluble: true, dipole: 1.41, pka: 3.75, hazards: ['Corrosive', 'Flammable'],
    struct: alkaneChain(1, 'COOH'),
  },
  {
    id: 'acetic-acid', name: 'Acetic Acid', iupac: 'Ethanoic acid', formula: 'CH3COOH', smiles: 'CC(=O)O', mw: 60.052,
    type: 'organic', category: 'Acid', geometry: 'trigonal_planar', angles: [120, 109.5], groups: ['carboxylic_acid', 'carbonyl'],
    phase: 'liquid', color: '#FEF9C3', dh: -484.3, s: 159.8, dg: -389.9, mp: 289.8, bp: 391.2,
    density: 1.049, polarity: 'polar', soluble: true, dipole: 1.74, pka: 4.76, hazards: ['Corrosive', 'Flammable'],
    struct: alkaneChain(2, 'COOH'),
  },
  {
    id: 'propanoic-acid', name: 'Propanoic Acid', iupac: 'Propanoic acid', formula: 'C3H6O2', smiles: 'CCC(=O)O', mw: 74.079,
    type: 'organic', category: 'Acid', geometry: 'trigonal_planar', angles: [120], groups: ['carboxylic_acid', 'carbonyl'],
    phase: 'liquid', color: '#FEF9C3', dh: -510.7, s: 191.0, dg: -383.5, mp: 252.5, bp: 414.3,
    density: 0.990, polarity: 'polar', soluble: true, pka: 4.87, hazards: ['Corrosive'],
    struct: alkaneChain(3, 'COOH'),
  },
  {
    id: 'benzoic-acid', name: 'Benzoic Acid', iupac: 'Benzoic acid', formula: 'C7H6O2', smiles: 'O=C(O)c1ccccc1', mw: 122.123,
    type: 'organic', category: 'Acid', geometry: 'planar', angles: [120], groups: ['aromatic', 'carboxylic_acid', 'carbonyl'],
    phase: 'solid', color: '#FFFFFF', dh: -385.2, s: 167.6, dg: -245.3, mp: 395.5, bp: 522.4,
    density: 1.27, polarity: 'polar', soluble: false, pka: 4.20, hazards: ['Irritant'],
    struct: benzeneWithSubstituents({
      0: { element: 'C', extra: [{ element: 'O', dx: 0.8, dy: 0.9, dz: 0, order: 2 }, { element: 'O', dx: 0.95, dy: -0.75, dz: 0, order: 1 }] },
    }),
  },
  {
    id: 'ethyl-acetate', name: 'Ethyl Acetate', iupac: 'Ethyl ethanoate', formula: 'C4H8O2', smiles: 'CCOC(=O)C', mw: 88.106,
    type: 'organic', category: 'Ester', geometry: 'trigonal_planar', angles: [120, 109.5], groups: ['ester', 'carbonyl'],
    phase: 'liquid', color: '#FEF3C7', dh: -479.3, s: 259.4, dg: -332.7, mp: 189.6, bp: 350.2,
    density: 0.902, polarity: 'polar', soluble: true, dipole: 1.78, hazards: ['Flammable', 'Eye irritant'],
    struct: {
      atoms: [
        { id: 0, element: 'C', x: -2.0, y: -0.4, z: 0 },
        { id: 1, element: 'C', x: -0.6, y: 0.15, z: 0 },
        { id: 2, element: 'O', x: -0.4, y: 1.38, z: 0 },
        { id: 3, element: 'O', x: 0.45, y: -0.75, z: 0 },
        { id: 4, element: 'C', x: 1.78, y: -0.25, z: 0 },
        { id: 5, element: 'C', x: 2.8, y: -1.35, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1 }, { from: 1, to: 2, order: 2 },
        { from: 1, to: 3, order: 1 }, { from: 3, to: 4, order: 1 }, { from: 4, to: 5, order: 1 },
      ],
    },
  },
  {
    id: 'chloroform', name: 'Chloroform', iupac: 'Trichloromethane', formula: 'CHCl3', smiles: 'ClC(Cl)Cl', mw: 119.37,
    type: 'organic', category: 'Solvent', geometry: 'tetrahedral', angles: [110.9], groups: ['halide'],
    phase: 'liquid', color: '#DCFCE7', dh: -134.5, s: 201.7, dg: -73.7, mp: 209.6, bp: 334.3,
    density: 1.49, polarity: 'polar', soluble: false, dipole: 1.04, hazards: ['Toxic', 'Anesthetic', 'Suspected carcinogen'],
    struct: tetrahedral('C', ['H', 'Cl', 'Cl', 'Cl'], 1.55),
  },
  {
    id: 'bromoethane', name: 'Bromoethane', iupac: 'Bromoethane', formula: 'C2H5Br', smiles: 'CCBr', mw: 108.966,
    type: 'organic', category: 'Halide', geometry: 'tetrahedral', angles: [109.5], groups: ['halide'],
    phase: 'liquid', color: '#FED7AA', dh: -90.5, s: 198.7, dg: -25.8, mp: 154.6, bp: 311.5,
    density: 1.46, polarity: 'polar', soluble: false, dipole: 2.03, hazards: ['Flammable', 'Harmful'],
    struct: alkaneChain(2, 'Br'),
  },
  {
    id: 'acetonitrile', name: 'Acetonitrile', iupac: 'Ethanenitrile', formula: 'CH3CN', smiles: 'CC#N', mw: 41.053,
    type: 'organic', category: 'Solvent', geometry: 'linear', angles: [180, 109.5], groups: ['nitrile'],
    phase: 'liquid', color: '#DBEAFE', dh: 40.6, s: 149.6, dg: 77.2, mp: 228.0, bp: 354.8,
    density: 0.786, polarity: 'polar', soluble: true, dipole: 3.92, hazards: ['Flammable', 'Toxic'],
    struct: alkaneChain(2, 'CN'),
  },
  {
    id: 'methylamine', name: 'Methylamine', iupac: 'Methanamine', formula: 'CH3NH2', smiles: 'CN', mw: 31.057,
    type: 'organic', category: 'Base', geometry: 'trigonal_pyramidal', angles: [107, 109.5], groups: ['amine'],
    phase: 'gas', color: '#BFDBFE', dh: -23.0, s: 243.4, dg: 32.2, mp: 179.7, bp: 266.8,
    density: 0.656, polarity: 'polar', soluble: true, dipole: 1.31, pkb: 3.36, hazards: ['Flammable gas', 'Corrosive'],
    struct: alkaneChain(1, 'NH2'),
  },
  {
    id: 'urea', name: 'Urea', iupac: 'Carbonyl diamide', formula: 'CH4N2O', smiles: 'NC(=O)N', mw: 60.056,
    type: 'organic', category: 'Biomolecule', geometry: 'trigonal_planar', angles: [120], groups: ['amide', 'carbonyl'],
    phase: 'solid', color: '#F8FAFC', dh: -333.1, s: 104.6, dg: -197.4, mp: 406.0, bp: 465.0,
    density: 1.32, polarity: 'polar', soluble: true, dipole: 4.56, hazards: [],
    struct: trigonalPlanar('C', ['O', 'N', 'N'], 1.32, [2, 1, 1]),
  },

  // === BIOMOLECULES, PHARMACEUTICALS & ORGANIC ACIDS (66-74) ===
  {
    id: 'glucose', name: 'D-Glucose', iupac: '(2R,3S,4R,5R)-2,3,4,5,6-Pentahydroxyhexanal', formula: 'C6H12O6', smiles: 'OC[C@H]1OC(O)[C@H](O)[C@@H](O)[C@@H]1O', mw: 180.156,
    type: 'organic', category: 'Biomolecule', geometry: 'chair', angles: [109.5], groups: ['alcohol', 'hydroxyl', 'ether'],
    phase: 'solid', color: '#FFFFFF', dh: -1273.3, s: 209.2, dg: -910.4, mp: 419.2, bp: 623.0,
    density: 1.54, polarity: 'polar', soluble: true, hazards: [],
    struct: {
      atoms: [
        { id: 0, element: 'O', x: 1.2, y: 0.75, z: 0.2 },
        { id: 1, element: 'C', x: 1.35, y: -0.65, z: -0.2 },
        { id: 2, element: 'C', x: 0.1, y: -1.4, z: 0.25 },
        { id: 3, element: 'C', x: -1.15, y: -0.65, z: -0.2 },
        { id: 4, element: 'C', x: -1.15, y: 0.8, z: 0.25 },
        { id: 5, element: 'C', x: 0.1, y: 1.45, z: -0.2 },
        { id: 6, element: 'O', x: 2.55, y: -1.1, z: 0.35 },
        { id: 7, element: 'O', x: 0.1, y: -2.75, z: -0.15 },
        { id: 8, element: 'O', x: -2.35, y: -1.25, z: 0.25 },
        { id: 9, element: 'O', x: -2.35, y: 1.45, z: -0.2 },
        { id: 10, element: 'C', x: 0.25, y: 2.9, z: 0.2 },
        { id: 11, element: 'O', x: 1.45, y: 3.4, z: -0.25 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1 }, { from: 1, to: 2, order: 1 }, { from: 2, to: 3, order: 1 },
        { from: 3, to: 4, order: 1 }, { from: 4, to: 5, order: 1 }, { from: 5, to: 0, order: 1 },
        { from: 1, to: 6, order: 1 }, { from: 2, to: 7, order: 1 }, { from: 3, to: 8, order: 1 },
        { from: 4, to: 9, order: 1 }, { from: 5, to: 10, order: 1 }, { from: 10, to: 11, order: 1 },
      ],
    },
  },
  {
    id: 'glycine', name: 'Glycine', iupac: '2-Aminoacetic acid', formula: 'C2H5NO2', smiles: 'NCC(=O)O', mw: 75.067,
    type: 'organic', category: 'Biomolecule', geometry: 'tetrahedral', angles: [109.5, 120], groups: ['amine', 'carboxylic_acid', 'carbonyl'],
    phase: 'solid', color: '#FFFFFF', dh: -528.5, s: 103.5, dg: -368.6, mp: 506.0, bp: 506.0,
    density: 1.607, polarity: 'polar', soluble: true, pka: 2.34, hazards: [],
    struct: {
      atoms: [
        { id: 0, element: 'N', x: -1.85, y: -0.3, z: 0 },
        { id: 1, element: 'C', x: -0.5, y: 0.25, z: 0 },
        { id: 2, element: 'C', x: 0.65, y: -0.7, z: 0 },
        { id: 3, element: 'O', x: 0.55, y: -1.92, z: 0 },
        { id: 4, element: 'O', x: 1.85, y: -0.05, z: 0 },
        { id: 5, element: 'H', x: 2.55, y: -0.72, z: 0 },
        { id: 6, element: 'H', x: -2.4, y: 0.15, z: 0.72 },
        { id: 7, element: 'H', x: -2.4, y: 0.15, z: -0.72 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1 }, { from: 1, to: 2, order: 1 }, { from: 2, to: 3, order: 2 },
        { from: 2, to: 4, order: 1 }, { from: 4, to: 5, order: 1 }, { from: 0, to: 6, order: 1 }, { from: 0, to: 7, order: 1 },
      ],
    },
  },
  {
    id: 'lactic-acid', name: 'Lactic Acid', iupac: '2-Hydroxypropanoic acid', formula: 'C3H6O3', smiles: 'CC(O)C(=O)O', mw: 90.078,
    type: 'organic', category: 'Biomolecule', geometry: 'tetrahedral', angles: [109.5, 120], groups: ['carboxylic_acid', 'alcohol', 'hydroxyl'],
    phase: 'liquid', color: '#FEF9C3', dh: -694.1, s: 142.3, dg: -522.9, mp: 291.2, bp: 395.0,
    density: 1.21, polarity: 'polar', soluble: true, pka: 3.86, hazards: ['Skin/eye irritant'],
    struct: {
      atoms: [
        { id: 0, element: 'C', x: -1.75, y: -0.45, z: 0 },
        { id: 1, element: 'C', x: -0.4, y: 0.25, z: 0 },
        { id: 2, element: 'O', x: -0.35, y: 1.65, z: 0.25 },
        { id: 3, element: 'C', x: 0.8, y: -0.55, z: 0 },
        { id: 4, element: 'O', x: 0.78, y: -1.78, z: 0 },
        { id: 5, element: 'O', x: 1.98, y: 0.15, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1 }, { from: 1, to: 2, order: 1 },
        { from: 1, to: 3, order: 1 }, { from: 3, to: 4, order: 2 }, { from: 3, to: 5, order: 1 },
      ],
    },
  },
  {
    id: 'citric-acid', name: 'Citric Acid', iupac: '2-Hydroxypropane-1,2,3-tricarboxylic acid', formula: 'C6H8O7', smiles: 'OC(=O)CC(O)(CC(=O)O)C(=O)O', mw: 192.124,
    type: 'organic', category: 'Acid', geometry: 'tetrahedral', angles: [109.5, 120], groups: ['carboxylic_acid', 'alcohol', 'carbonyl'],
    phase: 'solid', color: '#FFFFFF', dh: -1543.8, s: 166.2, dg: -1236.4, mp: 426.0, bp: 583.0,
    density: 1.665, polarity: 'polar', soluble: true, pka: 3.13, hazards: ['Eye irritant'],
    struct: {
      atoms: [
        { id: 0, element: 'C', x: 0, y: 0, z: 0 },
        { id: 1, element: 'O', x: 0, y: 1.38, z: 0.35 },
        { id: 2, element: 'C', x: 0, y: -0.35, z: -1.48 },
        { id: 3, element: 'O', x: 1.05, y: -0.8, z: -1.98 },
        { id: 4, element: 'O', x: -1.1, y: -0.15, z: -2.15 },
        { id: 5, element: 'C', x: -1.35, y: -0.5, z: 0.55 },
        { id: 6, element: 'C', x: -2.55, y: 0.35, z: 0.25 },
        { id: 7, element: 'O', x: -2.5, y: 1.55, z: 0.45 },
        { id: 8, element: 'O', x: -3.65, y: -0.3, z: -0.2 },
        { id: 9, element: 'C', x: 1.35, y: -0.5, z: 0.55 },
        { id: 10, element: 'C', x: 2.55, y: 0.35, z: 0.25 },
        { id: 11, element: 'O', x: 2.5, y: 1.55, z: 0.45 },
        { id: 12, element: 'O', x: 3.65, y: -0.3, z: -0.2 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1 }, { from: 0, to: 2, order: 1 }, { from: 2, to: 3, order: 2 }, { from: 2, to: 4, order: 1 },
        { from: 0, to: 5, order: 1 }, { from: 5, to: 6, order: 1 }, { from: 6, to: 7, order: 2 }, { from: 6, to: 8, order: 1 },
        { from: 0, to: 9, order: 1 }, { from: 9, to: 10, order: 1 }, { from: 10, to: 11, order: 2 }, { from: 10, to: 12, order: 1 },
      ],
    },
  },
  {
    id: 'aspirin', name: 'Aspirin', iupac: '2-Acetoxybenzoic acid', formula: 'C9H8O4', smiles: 'CC(=O)Oc1ccccc1C(=O)O', mw: 180.159,
    type: 'organic', category: 'Pharmaceutical', geometry: 'planar', angles: [120], groups: ['aromatic', 'ester', 'carboxylic_acid', 'carbonyl'],
    phase: 'solid', color: '#FFFFFF', dh: -758.0, s: 215.0, dg: -545.0, mp: 408.0, bp: 413.0,
    density: 1.40, polarity: 'polar', soluble: false, pka: 3.49, hazards: ['Harmful if swallowed in excess'],
    struct: benzeneWithSubstituents({
      0: { element: 'C', extra: [{ element: 'O', dx: 0.85, dy: 0.85, dz: 0, order: 2 }, { element: 'O', dx: 0.95, dy: -0.75, dz: 0, order: 1 }] },
      1: { element: 'O', extra: [{ element: 'C', dx: 0.95, dy: 0.75, dz: 0.25 }, { element: 'O', dx: 1.55, dy: 1.65, dz: 0.25, order: 2 }] },
    }),
  },
  {
    id: 'caffeine', name: 'Caffeine', iupac: '1,3,7-Trimethylpurine-2,6-dione', formula: 'C8H10N4O2', smiles: 'Cn1cnc2c1c(=O)n(C)c(=O)n2C', mw: 194.194,
    type: 'organic', category: 'Pharmaceutical', geometry: 'planar', angles: [120, 108], groups: ['amide', 'amine', 'carbonyl', 'aromatic'],
    phase: 'solid', color: '#F8FAFC', dh: -318.0, s: 230.0, dg: -102.0, mp: 508.0, bp: 451.0,
    density: 1.23, polarity: 'polar', soluble: true, dipole: 3.64, hazards: ['CNS stimulant', 'Harmful if swallowed in excess'],
    struct: {
      atoms: [
        { id: 0, element: 'N', x: -1.8, y: 0.7, z: 0 },
        { id: 1, element: 'C', x: -0.5, y: 1.2, z: 0 },
        { id: 2, element: 'C', x: 0.5, y: 0.2, z: 0 },
        { id: 3, element: 'C', x: 0.1, y: -1.15, z: 0 },
        { id: 4, element: 'N', x: -1.25, y: -1.5, z: 0 },
        { id: 5, element: 'C', x: -2.15, y: -0.55, z: 0 },
        { id: 6, element: 'N', x: 1.85, y: 0.4, z: 0 },
        { id: 7, element: 'C', x: 2.3, y: -0.85, z: 0 },
        { id: 8, element: 'N', x: 1.25, y: -1.8, z: 0 },
        { id: 9, element: 'O', x: -0.25, y: 2.42, z: 0 },
        { id: 10, element: 'O', x: -3.35, y: -0.85, z: 0 },
        { id: 11, element: 'C', x: -2.85, y: 1.7, z: 0 },
        { id: 12, element: 'C', x: -1.65, y: -2.9, z: 0 },
        { id: 13, element: 'C', x: 2.65, y: 1.6, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1 }, { from: 1, to: 2, order: 1 }, { from: 2, to: 3, order: 1.5 },
        { from: 3, to: 4, order: 1 }, { from: 4, to: 5, order: 1 }, { from: 5, to: 0, order: 1 },
        { from: 2, to: 6, order: 1 }, { from: 6, to: 7, order: 1.5 }, { from: 7, to: 8, order: 1.5 },
        { from: 8, to: 3, order: 1 }, { from: 1, to: 9, order: 2 }, { from: 5, to: 10, order: 2 },
        { from: 0, to: 11, order: 1 }, { from: 4, to: 12, order: 1 }, { from: 6, to: 13, order: 1 },
      ],
    },
  },
  {
    id: 'salicylic-acid', name: 'Salicylic Acid', iupac: '2-Hydroxybenzoic acid', formula: 'C7H6O3', smiles: 'O=C(O)c1ccccc1O', mw: 138.122,
    type: 'organic', category: 'Pharmaceutical', geometry: 'planar', angles: [120], groups: ['aromatic', 'carboxylic_acid', 'phenol', 'hydroxyl'],
    phase: 'solid', color: '#FFFFFF', dh: -589.9, s: 178.2, dg: -418.0, mp: 431.8, bp: 484.0,
    density: 1.44, polarity: 'polar', soluble: false, pka: 2.97, hazards: ['Irritant'],
    struct: benzeneWithSubstituents({
      0: { element: 'C', extra: [{ element: 'O', dx: 0.85, dy: 0.85, dz: 0, order: 2 }, { element: 'O', dx: 0.95, dy: -0.75, dz: 0, order: 1 }] },
      1: { element: 'O', extra: [{ element: 'H', dx: 0.55, dy: 0.72, dz: 0 }] },
    }),
  },
  {
    id: 'oxalic-acid', name: 'Oxalic Acid', iupac: 'Ethanedioic acid', formula: 'C2H2O4', smiles: 'OC(=O)C(=O)O', mw: 90.034,
    type: 'organic', category: 'Acid', geometry: 'planar', angles: [120], groups: ['carboxylic_acid', 'carbonyl'],
    phase: 'solid', color: '#FFFFFF', dh: -829.9, s: 120.1, dg: -697.9, mp: 462.7, bp: 638.0,
    density: 1.90, polarity: 'polar', soluble: true, pka: 1.25, hazards: ['Toxic', 'Corrosive'],
    struct: {
      atoms: [
        { id: 0, element: 'C', x: -0.77, y: 0, z: 0 },
        { id: 1, element: 'C', x: 0.77, y: 0, z: 0 },
        { id: 2, element: 'O', x: -1.4, y: 1.05, z: 0 },
        { id: 3, element: 'O', x: -1.4, y: -1.12, z: 0 },
        { id: 4, element: 'O', x: 1.4, y: -1.05, z: 0 },
        { id: 5, element: 'O', x: 1.4, y: 1.12, z: 0 },
        { id: 6, element: 'H', x: -2.35, y: -0.95, z: 0 },
        { id: 7, element: 'H', x: 2.35, y: 0.95, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1 }, { from: 0, to: 2, order: 2 }, { from: 0, to: 3, order: 1 },
        { from: 1, to: 4, order: 2 }, { from: 1, to: 5, order: 1 }, { from: 3, to: 6, order: 1 }, { from: 5, to: 7, order: 1 },
      ],
    },
  },
  // Additional compounds to surpass 64+ total with high scientific variety
  {
    id: 'al2o3', name: 'Aluminum Oxide', iupac: 'Dialuminum trioxide', formula: 'Al2O3', smiles: 'O=[Al]O[Al]=O', mw: 101.961,
    type: 'inorganic', category: 'Oxide', geometry: 'trigonal', angles: [120], groups: ['oxide'],
    phase: 'solid', color: '#F1F5F9', dh: -1675.7, s: 50.9, dg: -1582.3, mp: 2345.0, bp: 3250.0,
    density: 3.95, polarity: 'ionic', soluble: false, hazards: [],
    struct: {
      atoms: [
        { id: 0, element: 'O', x: 0, y: 0, z: 0 },
        { id: 1, element: 'Al', x: -1.6, y: 0.5, z: 0 },
        { id: 2, element: 'Al', x: 1.6, y: 0.5, z: 0 },
        { id: 3, element: 'O', x: -2.9, y: -0.3, z: 0 },
        { id: 4, element: 'O', x: 2.9, y: -0.3, z: 0 },
      ],
      bonds: [{ from: 0, to: 1, order: 1 }, { from: 0, to: 2, order: 1 }, { from: 1, to: 3, order: 2 }, { from: 2, to: 4, order: 2 }],
    },
  },
  {
    id: 'sio2', name: 'Silicon Dioxide', iupac: 'Dioxosilane (Quartz)', formula: 'SiO2', smiles: 'O=[Si]=O', mw: 60.084,
    type: 'inorganic', category: 'Oxide', geometry: 'tetrahedral', angles: [109.5], groups: ['oxide'],
    phase: 'solid', color: '#E2E8F0', dh: -910.7, s: 41.5, dg: -856.3, mp: 1986.0, bp: 3220.0,
    density: 2.65, polarity: 'nonpolar', soluble: false, hazards: ['Respirable crystalline dust'],
    struct: tetrahedral('Si', ['O', 'O', 'O', 'O'], 1.61),
  },
  {
    id: 'cao', name: 'Calcium Oxide', iupac: 'Oxocalcium (Quicklime)', formula: 'CaO', smiles: '[Ca+2].[O-2]', mw: 56.077,
    type: 'inorganic', category: 'Oxide', geometry: 'cubic', angles: [90], groups: ['oxide', 'base'],
    phase: 'solid', color: '#F8FAFC', dh: -634.9, s: 38.1, dg: -603.3, mp: 2845.0, bp: 3123.0,
    density: 3.34, polarity: 'ionic', soluble: true, hazards: ['Exothermic reaction with water', 'Corrosive'],
    struct: ionicCluster('Ca', 'O', 2.4),
  },
  {
    id: 'caoh2', name: 'Calcium Hydroxide', iupac: 'Calcium dihydroxide', formula: 'Ca(OH)2', smiles: '[Ca+2].[OH-].[OH-]', mw: 74.093,
    type: 'inorganic', category: 'Base', geometry: 'linear', angles: [180], groups: ['hydroxyl', 'base'],
    phase: 'solid', color: '#F8FAFC', dh: -985.2, s: 83.4, dg: -897.5, mp: 853.0, bp: 853.0,
    density: 2.21, polarity: 'ionic', soluble: true, pkb: 2.43, hazards: ['Corrosive to eyes'],
    struct: {
      atoms: [
        { id: 0, element: 'Ca', x: 0, y: 0, z: 0 },
        { id: 1, element: 'O', x: -1.9, y: 0, z: 0 },
        { id: 2, element: 'O', x: 1.9, y: 0, z: 0 },
        { id: 3, element: 'H', x: -2.85, y: 0.25, z: 0 },
        { id: 4, element: 'H', x: 2.85, y: -0.25, z: 0 },
      ],
      bonds: [{ from: 0, to: 1, order: 1 }, { from: 0, to: 2, order: 1 }, { from: 1, to: 3, order: 1 }, { from: 2, to: 4, order: 1 }],
    },
  },
  {
    id: 'nh4cl', name: 'Ammonium Chloride', iupac: 'Azanium chloride', formula: 'NH4Cl', smiles: '[NH4+].[Cl-]', mw: 53.491,
    type: 'inorganic', category: 'Salt', geometry: 'tetrahedral', angles: [109.5], groups: ['salt', 'amine'],
    phase: 'solid', color: '#F8FAFC', dh: -314.4, s: 94.6, dg: -202.9, mp: 611.0, bp: 793.0,
    density: 1.53, polarity: 'ionic', soluble: true, pka: 9.25, hazards: ['Irritant'],
    struct: tetrahedral('N', ['H', 'H', 'H', 'H'], 1.03),
  },
  {
    id: 'ki', name: 'Potassium Iodide', iupac: 'Potassium iodide', formula: 'KI', smiles: '[K+].[I-]', mw: 166.003,
    type: 'inorganic', category: 'Salt', geometry: 'cubic', angles: [90], groups: ['halide', 'salt'],
    phase: 'solid', color: '#FFFFFF', dh: -327.9, s: 106.3, dg: -324.9, mp: 954.0, bp: 1603.0,
    density: 3.12, polarity: 'ionic', soluble: true, hazards: [],
    struct: ionicCluster('K', 'I', 2.8),
  },
  {
    id: 'pb-i2', name: 'Lead(II) Iodide', iupac: 'Diiodolead', formula: 'PbI2', smiles: 'I[Pb]I', mw: 461.01,
    type: 'inorganic', category: 'Salt', geometry: 'linear', angles: [180], groups: ['halide', 'salt'],
    phase: 'solid', color: '#FACC15', dh: -175.5, s: 174.8, dg: -173.6, mp: 675.0, bp: 1226.0,
    density: 6.16, polarity: 'ionic', soluble: false, hazards: ['Heavy metal toxicity', 'Golden rain precipitate'],
    struct: linear3('Pb', 'I', 'I', 2.75, 1),
  },
  {
    id: 'zncl2', name: 'Zinc Chloride', iupac: 'Dichlorozinc', formula: 'ZnCl2', smiles: 'Cl[Zn]Cl', mw: 136.286,
    type: 'inorganic', category: 'Salt', geometry: 'linear', angles: [180], groups: ['halide', 'salt'],
    phase: 'solid', color: '#F1F5F9', dh: -415.1, s: 111.5, dg: -369.4, mp: 563.0, bp: 1005.0,
    density: 2.91, polarity: 'ionic', soluble: true, hazards: ['Corrosive'],
    struct: linear3('Zn', 'Cl', 'Cl', 2.05, 1),
  },
  {
    id: 'fecl3', name: 'Iron(III) Chloride', iupac: 'Trichloroiron', formula: 'FeCl3', smiles: 'Cl[Fe](Cl)Cl', mw: 162.204,
    type: 'inorganic', category: 'Salt', geometry: 'trigonal_planar', angles: [120], groups: ['halide', 'salt'],
    phase: 'solid', color: '#D97706', dh: -399.5, s: 142.3, dg: -334.0, mp: 580.7, bp: 588.0,
    density: 2.90, polarity: 'ionic', soluble: true, hazards: ['Corrosive', 'Lewis acid catalyst'],
    struct: trigonalPlanar('Fe', ['Cl', 'Cl', 'Cl'], 2.14),
  },
  {
    id: 'bacl2', name: 'Barium Chloride', iupac: 'Dichlorobarium', formula: 'BaCl2', smiles: '[Ba+2].[Cl-].[Cl-]', mw: 208.233,
    type: 'inorganic', category: 'Salt', geometry: 'bent', angles: [115], groups: ['halide', 'salt'],
    phase: 'solid', color: '#F8FAFC', dh: -855.0, s: 123.7, dg: -806.7, mp: 1235.0, bp: 1833.0,
    density: 3.86, polarity: 'ionic', soluble: true, hazards: ['Toxic if swallowed'],
    struct: bent('Ba', 'Cl', 'Cl', 2.65, 115),
  },
  {
    id: 'baso4', name: 'Barium Sulfate', iupac: 'Barium sulfate', formula: 'BaSO4', smiles: '[Ba+2].[O-]S(=O)(=O)[O-]', mw: 233.39,
    type: 'inorganic', category: 'Salt', geometry: 'tetrahedral', angles: [109.5], groups: ['salt'],
    phase: 'solid', color: '#FFFFFF', dh: -1473.2, s: 132.2, dg: -1362.2, mp: 1853.0, bp: 1873.0,
    density: 4.49, polarity: 'ionic', soluble: false, hazards: ['Insoluble white precipitate'],
    struct: tetrahedral('S', ['O', 'O', 'O', 'O'], 1.49, [2, 2, 1, 1]),
  },
  {
    id: 'chloroethane', name: 'Chloroethane', iupac: 'Chloroethane', formula: 'C2H5Cl', smiles: 'CCCl', mw: 64.514,
    type: 'organic', category: 'Halide', geometry: 'tetrahedral', angles: [109.5], groups: ['halide'],
    phase: 'gas', color: '#BBF7D0', dh: -136.8, s: 190.8, dg: -53.1, mp: 134.5, bp: 285.4,
    density: 0.921, polarity: 'polar', soluble: false, dipole: 2.05, hazards: ['Extremely flammable gas'],
    struct: alkaneChain(2, 'Cl'),
  },
  {
    id: 'vinyl-chloride', name: 'Vinyl Chloride', iupac: 'Chloroethene', formula: 'C2H3Cl', smiles: 'C=CCl', mw: 62.498,
    type: 'organic', category: 'Monomer', geometry: 'trigonal_planar', angles: [120], groups: ['alkene', 'halide'],
    phase: 'gas', color: '#BBF7D0', dh: 28.5, s: 263.9, dg: 41.9, mp: 119.4, bp: 259.8,
    density: 0.911, polarity: 'polar', soluble: false, dipole: 1.45, hazards: ['Carcinogen', 'Flammable gas'],
    struct: {
      atoms: [
        { id: 0, element: 'C', x: -0.7, y: 0, z: 0 },
        { id: 1, element: 'C', x: 0.65, y: 0, z: 0 },
        { id: 2, element: 'Cl', x: 1.65, y: 1.25, z: 0 },
        { id: 3, element: 'H', x: -1.25, y: 0.92, z: 0 },
        { id: 4, element: 'H', x: -1.25, y: -0.92, z: 0 },
        { id: 5, element: 'H', x: 1.2, y: -0.92, z: 0 },
      ],
      bonds: [
        { from: 0, to: 1, order: 2 }, { from: 1, to: 2, order: 1 },
        { from: 0, to: 3, order: 1 }, { from: 0, to: 4, order: 1 }, { from: 1, to: 5, order: 1 },
      ],
    },
  },
  {
    id: 'butanol', name: '1-Butanol', iupac: 'Butan-1-ol', formula: 'C4H9OH', smiles: 'CCCCO', mw: 74.123,
    type: 'organic', category: 'Alcohol', geometry: 'tetrahedral', angles: [109.5], groups: ['alcohol', 'hydroxyl'],
    phase: 'liquid', color: '#E0F2FE', dh: -327.3, s: 225.8, dg: -162.6, mp: 183.4, bp: 390.9,
    density: 0.810, polarity: 'polar', soluble: true, dipole: 1.66, pka: 16.1, hazards: ['Flammable', 'Irritant'],
    struct: alkaneChain(4, 'OH'),
  },
  {
    id: 'pyridine', name: 'Pyridine', iupac: 'Pyridine', formula: 'C5H5N', smiles: 'c1ccncc1', mw: 79.101,
    type: 'organic', category: 'Aromatic', geometry: 'planar', angles: [120], groups: ['aromatic', 'amine'],
    phase: 'liquid', color: '#FEF9C3', dh: 100.2, s: 177.9, dg: 181.3, mp: 231.5, bp: 388.4,
    density: 0.982, polarity: 'polar', soluble: true, dipole: 2.22, pkb: 8.77, hazards: ['Flammable', 'Harmful'],
    struct: {
      atoms: [
        { id: 0, element: 'N', x: 1.38, y: 0, z: 0 },
        ...Array.from({ length: 5 }, (_, idx) => {
          const i = idx + 1;
          const a = (i * Math.PI) / 3;
          return { id: i, element: 'C', x: 1.39 * Math.cos(a), y: 1.39 * Math.sin(a), z: 0 };
        }),
        ...Array.from({ length: 5 }, (_, idx) => {
          const i = idx + 1;
          const a = (i * Math.PI) / 3;
          return { id: i + 5, element: 'H', x: 2.46 * Math.cos(a), y: 2.46 * Math.sin(a), z: 0 };
        }),
      ],
      bonds: [
        ...Array.from({ length: 6 }, (_, i) => ({ from: i, to: (i + 1) % 6, order: 1.5 as const })),
        ...Array.from({ length: 5 }, (_, idx) => ({ from: idx + 1, to: idx + 6, order: 1 as const })),
      ],
    },
  },
  {
    id: 'dmso', name: 'Dimethyl Sulfoxide', iupac: 'Methylsulfinylmethane', formula: 'C2H6OS', smiles: 'CS(=O)C', mw: 78.133,
    type: 'organic', category: 'Solvent', geometry: 'trigonal_pyramidal', angles: [106.7], groups: ['sulfoxide'],
    phase: 'liquid', color: '#FEF9C3', dh: -203.3, s: 188.3, dg: -99.2, mp: 291.7, bp: 462.0,
    density: 1.10, polarity: 'polar', soluble: true, dipole: 3.96, hazards: ['Penetrates skin readily (polar aprotic solvent)'],
    struct: {
      atoms: [
        { id: 0, element: 'S', x: 0, y: 0.2, z: 0 },
        { id: 1, element: 'O', x: 0, y: 1.65, z: 0.35 },
        { id: 2, element: 'C', x: -1.45, y: -0.65, z: -0.35 },
        { id: 3, element: 'C', x: 1.45, y: -0.65, z: -0.35 },
      ],
      bonds: [{ from: 0, to: 1, order: 2 }, { from: 0, to: 2, order: 1 }, { from: 0, to: 3, order: 1 }],
    },
  },
  {
    id: 'alanine', name: 'L-Alanine', iupac: '(2S)-2-Aminopropanoic acid', formula: 'C3H7NO2', smiles: 'C[C@H](N)C(=O)O', mw: 89.094,
    type: 'organic', category: 'Biomolecule', geometry: 'tetrahedral', angles: [109.5, 120], groups: ['amine', 'carboxylic_acid', 'carbonyl'],
    phase: 'solid', color: '#FFFFFF', dh: -561.2, s: 129.2, dg: -372.0, mp: 531.0, bp: 531.0,
    density: 1.43, polarity: 'polar', soluble: true, pka: 2.34, hazards: [],
    struct: {
      atoms: [
        { id: 0, element: 'C', x: -0.3, y: 0.1, z: 0 },
        { id: 1, element: 'C', x: -1.55, y: -0.75, z: 0.25 },
        { id: 2, element: 'N', x: -0.25, y: 1.45, z: -0.55 },
        { id: 3, element: 'C', x: 0.95, y: -0.6, z: -0.3 },
        { id: 4, element: 'O', x: 0.95, y: -1.82, z: -0.35 },
        { id: 5, element: 'O', x: 2.1, y: 0.15, z: -0.5 },
      ],
      bonds: [
        { from: 0, to: 1, order: 1 }, { from: 0, to: 2, order: 1 },
        { from: 0, to: 3, order: 1 }, { from: 3, to: 4, order: 2 }, { from: 3, to: 5, order: 1 },
      ],
    },
  },
  {
    id: 'chlorobenzene', name: 'Chlorobenzene', iupac: 'Chlorobenzene', formula: 'C6H5Cl', smiles: 'Clc1ccccc1', mw: 112.557,
    type: 'organic', category: 'Aromatic', geometry: 'planar', angles: [120], groups: ['aromatic', 'halide'],
    phase: 'liquid', color: '#DCFCE7', dh: 11.1, s: 209.2, dg: 89.2, mp: 227.9, bp: 404.9,
    density: 1.11, polarity: 'polar', soluble: false, dipole: 1.69, hazards: ['Flammable', 'Harmful'],
    struct: benzeneWithSubstituents({ 0: { element: 'Cl' } }),
  },
  {
    id: 'benzaldehyde', name: 'Benzaldehyde', iupac: 'Benzaldehyde', formula: 'C7H6O', smiles: 'O=Cc1ccccc1', mw: 106.124,
    type: 'organic', category: 'Aromatic', geometry: 'planar', angles: [120], groups: ['aromatic', 'aldehyde', 'carbonyl'],
    phase: 'liquid', color: '#FEF3C7', dh: -87.0, s: 221.2, dg: 9.4, mp: 247.2, bp: 451.9,
    density: 1.04, polarity: 'polar', soluble: false, dipole: 2.80, hazards: ['Irritant (almond aroma)'],
    struct: benzeneWithSubstituents({ 0: { element: 'C', extra: [{ element: 'O', dx: 0.85, dy: 0.85, dz: 0, order: 2 }, { element: 'H', dx: 0.85, dy: -0.65, dz: 0 }] } }),
  },
  {
    id: 'methyl-salicylate', name: 'Methyl Salicylate', iupac: 'Methyl 2-hydroxybenzoate', formula: 'C8H8O3', smiles: 'COC(=O)c1ccccc1O', mw: 152.149,
    type: 'organic', category: 'Ester', geometry: 'planar', angles: [120], groups: ['aromatic', 'ester', 'phenol', 'carbonyl'],
    phase: 'liquid', color: '#FEF9C3', dh: -532.0, s: 255.0, dg: -355.0, mp: 264.6, bp: 495.2,
    density: 1.174, polarity: 'polar', soluble: false, hazards: ['Wintergreen oil — toxic if ingested'],
    struct: benzeneWithSubstituents({
      0: { element: 'C', extra: [{ element: 'O', dx: 0.8, dy: 0.85, dz: 0, order: 2 }, { element: 'O', dx: 0.95, dy: -0.7, dz: 0 }] },
      1: { element: 'O', extra: [{ element: 'H', dx: 0.55, dy: 0.72, dz: 0 }] },
    }),
  },
  {
    id: 'h2', name: 'Molecular Hydrogen', iupac: 'Dihydrogen', formula: 'H2', smiles: '[H][H]', mw: 2.016,
    type: 'inorganic', category: 'Elemental Gas', geometry: 'linear', angles: [180], groups: ['hydride'],
    phase: 'gas', color: '#E0F2FE', dh: 0, s: 130.7, dg: 0, mp: 14.0, bp: 20.3,
    density: 0.00009, polarity: 'nonpolar', soluble: false, dipole: 0, hazards: ['Extremely flammable gas'],
    struct: linear2('H', 'H', 0.74, 1),
  },
  {
    id: 'o2', name: 'Molecular Oxygen', iupac: 'Dioxygen', formula: 'O2', smiles: 'O=O', mw: 31.999,
    type: 'inorganic', category: 'Elemental Gas', geometry: 'linear', angles: [180], groups: ['oxide'],
    phase: 'gas', color: '#93C5FD', dh: 0, s: 205.2, dg: 0, mp: 54.4, bp: 90.2,
    density: 0.00143, polarity: 'nonpolar', soluble: true, dipole: 0, hazards: ['Oxidizer — supports vigorous combustion'],
    struct: linear2('O', 'O', 1.21, 2),
  },
  {
    id: 'n2', name: 'Molecular Nitrogen', iupac: 'Dinitrogen', formula: 'N2', smiles: 'N#N', mw: 28.014,
    type: 'inorganic', category: 'Elemental Gas', geometry: 'linear', angles: [180], groups: ['inert'],
    phase: 'gas', color: '#CBD5E1', dh: 0, s: 191.6, dg: 0, mp: 63.2, bp: 77.4,
    density: 0.00125, polarity: 'nonpolar', soluble: false, dipole: 0, hazards: [],
    struct: linear2('N', 'N', 1.10, 3),
  },
  {
    id: 'cl2', name: 'Molecular Chlorine', iupac: 'Dichlorine', formula: 'Cl2', smiles: 'ClCl', mw: 70.906,
    type: 'inorganic', category: 'Halide', geometry: 'linear', angles: [180], groups: ['halide'],
    phase: 'gas', color: '#BEF264', dh: 0, s: 223.1, dg: 0, mp: 171.6, bp: 239.1,
    density: 0.00321, polarity: 'nonpolar', soluble: true, dipole: 0, hazards: ['Toxic oxidizing gas'],
    struct: linear2('Cl', 'Cl', 1.99, 1),
  },
];

export const COMPOUNDS_DATA: Compound3D[] = SEEDS.map((s) => ({
  id: s.id,
  name: s.name,
  iupac_name: s.iupac,
  formula: s.formula,
  smiles: s.smiles,
  molecular_weight: s.mw,
  structure_type: s.type,
  category: s.category,
  geometry: s.geometry,
  bond_angles: s.angles,
  functional_groups: s.groups,
  phase_at_stp: s.phase,
  color: s.color,
  enthalpy_formation: s.dh,
  entropy: s.s,
  gibbs_energy: s.dg,
  pka: s.pka,
  pkb: s.pkb,
  properties: {
    melting_point: s.mp,
    boiling_point: s.bp,
    density: s.density,
    polarity: s.polarity,
    soluble_in_water: s.soluble,
    pka: s.pka,
    pkb: s.pkb,
    dipole_moment: s.dipole,
  },
  safety_info: {
    hazards: s.hazards,
  },
  atoms: s.struct.atoms,
  bonds: s.struct.bonds,
}));

export const COMPOUNDS_BY_ID: Record<string, Compound3D> = Object.fromEntries(
  COMPOUNDS_DATA.map((c) => [c.id, c])
);

export const COMPOUNDS_BY_FORMULA: Record<string, Compound3D> = Object.fromEntries(
  COMPOUNDS_DATA.map((c) => [c.formula, c])
);
