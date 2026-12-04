import {
  Compound3D,
  Element,
  MolecularOrbitalLevel,
  OrbitalSamplePoint,
  QuantumAnalysis,
  SubshellFilling,
} from '../types/chemistry';

const PLANCK_H = 6.62607015e-34;
const SPEED_OF_LIGHT = 2.99792458e8;
const EV_TO_JOULES = 1.602176634e-19;

interface SubshellDef {
  name: string;
  n: number;
  l: number;
  maxElectrons: number;
}

// Complete Madelung (n + l) Aufbau order covering all 118 elements
const AUFBAU_ORDER: SubshellDef[] = [
  { name: '1s', n: 1, l: 0, maxElectrons: 2 },
  { name: '2s', n: 2, l: 0, maxElectrons: 2 },
  { name: '2p', n: 2, l: 1, maxElectrons: 6 },
  { name: '3s', n: 3, l: 0, maxElectrons: 2 },
  { name: '3p', n: 3, l: 1, maxElectrons: 6 },
  { name: '4s', n: 4, l: 0, maxElectrons: 2 },
  { name: '3d', n: 3, l: 2, maxElectrons: 10 },
  { name: '4p', n: 4, l: 1, maxElectrons: 6 },
  { name: '5s', n: 5, l: 0, maxElectrons: 2 },
  { name: '4d', n: 4, l: 2, maxElectrons: 10 },
  { name: '5p', n: 5, l: 1, maxElectrons: 6 },
  { name: '6s', n: 6, l: 0, maxElectrons: 2 },
  { name: '4f', n: 4, l: 3, maxElectrons: 14 },
  { name: '5d', n: 5, l: 2, maxElectrons: 10 },
  { name: '6p', n: 6, l: 1, maxElectrons: 6 },
  { name: '7s', n: 7, l: 0, maxElectrons: 2 },
  { name: '5f', n: 5, l: 3, maxElectrons: 14 },
  { name: '6d', n: 6, l: 2, maxElectrons: 10 },
  { name: '7p', n: 7, l: 1, maxElectrons: 6 },
];

// Ground-state Aufbau exceptions (s -> d promotion for half/full d-shell stability)
const AUFBAU_EXCEPTIONS: Record<number, Record<string, number>> = {
  24: { '4s': 1, '3d': 5 },  // Cr
  29: { '4s': 1, '3d': 10 }, // Cu
  41: { '5s': 1, '4d': 4 },  // Nb
  42: { '5s': 1, '4d': 5 },  // Mo
  44: { '5s': 1, '4d': 7 },  // Ru
  45: { '5s': 1, '4d': 8 },  // Rh
  46: { '5s': 0, '4d': 10 }, // Pd
  47: { '5s': 1, '4d': 10 }, // Ag
  78: { '6s': 1, '5d': 9 },  // Pt
  79: { '6s': 1, '5d': 10 }, // Au
};

function buildHundSpins(electrons: number, maxElectrons: number): Array<'up' | 'down'> {
  const boxes = maxElectrons / 2;
  const spins: Array<'up' | 'down'> = [];
  for (let i = 0; i < Math.min(electrons, boxes); i++) {
    spins.push('up');
  }
  for (let i = boxes; i < electrons; i++) {
    spins.push('down');
  }
  return spins;
}

// Deterministic pseudo-random generator for reproducible 3D orbital clouds
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class QuantumEngine {
  calculateZeff(atomicNumber: number): number {
    // Simplified Slater's rules effective nuclear charge for outermost valence electron
    if (atomicNumber <= 1) return 1.0;
    if (atomicNumber === 2) return 1.7;
    const subshells = this.calculateSubshells(atomicNumber);
    const outer = subshells[subshells.length - 1];
    if (!outer) return 1.0;

    let shielding = 0;
    for (const s of subshells) {
      if (s.n === outer.n) {
        const sameCount = s.name === outer.name ? Math.max(0, s.electrons - 1) : s.electrons;
        shielding += sameCount * 0.35;
      } else if (s.n === outer.n - 1) {
        shielding += s.electrons * (outer.l <= 1 ? 0.85 : 1.0);
      } else if (s.n < outer.n - 1) {
        shielding += s.electrons * 1.0;
      }
    }
    return Number(Math.max(1.0, atomicNumber - shielding).toFixed(2));
  }

  calculateSubshells(atomicNumber: number): SubshellFilling[] {
    const z = Math.max(1, Math.min(118, Math.round(atomicNumber)));
    const counts = new Map<string, number>();
    let remaining = z;

    for (const def of AUFBAU_ORDER) {
      if (remaining <= 0) break;
      const take = Math.min(remaining, def.maxElectrons);
      counts.set(def.name, take);
      remaining -= take;
    }

    const exception = AUFBAU_EXCEPTIONS[z];
    if (exception) {
      for (const [subName, val] of Object.entries(exception)) {
        counts.set(subName, val);
      }
    }

    const result: SubshellFilling[] = [];
    for (const def of AUFBAU_ORDER) {
      const electrons = counts.get(def.name);
      if (electrons === undefined || electrons === 0) continue;
      // Screened hydrogenic orbital energy approximation in eV
      const effectiveN = def.n + def.l * 0.28;
      const localZeff = Math.max(1, z - (def.n - 1) * 4.5);
      const energyEV = Number(((-13.6 * Math.min(z, localZeff) * 0.35) / (effectiveN * effectiveN) - (13.6 / (effectiveN * effectiveN))).toFixed(2));
      result.push({
        name: def.name,
        n: def.n,
        l: def.l,
        electrons,
        maxElectrons: def.maxElectrons,
        energyEV,
        spins: buildHundSpins(electrons, def.maxElectrons),
      });
    }

    return result;
  }

  countUnpairedElectrons(subshells: SubshellFilling[]): number {
    let unpaired = 0;
    for (const s of subshells) {
      const boxes = s.maxElectrons / 2;
      if (s.electrons <= boxes) {
        unpaired += s.electrons;
      } else {
        unpaired += s.maxElectrons - s.electrons;
      }
    }
    return unpaired;
  }

  // Real spherical harmonic * radial wavefunction evaluation ψ_{n,l,m}(x, y, z)
  evaluateWavefunction(n: number, l: number, m: number, x: number, y: number, z: number): number {
    const r = Math.sqrt(x * x + y * y + z * z) + 1e-6;
    const rho = (2 * r) / n;

    // Radial part R_{nl}(r)
    let R = 0;
    if (n === 1 && l === 0) {
      R = 2 * Math.exp(-rho / 2);
    } else if (n === 2 && l === 0) {
      R = (2 - rho) * Math.exp(-rho / 2);
    } else if (n === 2 && l === 1) {
      R = rho * Math.exp(-rho / 2);
    } else if (n === 3 && l === 0) {
      R = (6 - 6 * rho + rho * rho) * Math.exp(-rho / 2) * 0.35;
    } else if (n === 3 && l === 1) {
      R = rho * (4 - rho) * Math.exp(-rho / 2) * 0.5;
    } else if (n === 3 && l === 2) {
      R = rho * rho * Math.exp(-rho / 2) * 0.45;
    } else if (n === 4 && l === 3) {
      R = rho * rho * rho * Math.exp(-rho / 2) * 0.25;
    } else {
      // General hydrogenic envelope for higher n/l
      R = Math.pow(rho, l) * Math.exp(-rho / 2) * Math.cos(Math.max(0, n - l - 1) * rho * 0.35);
    }

    // Real angular spherical harmonic Y_{lm}(θ, φ) in Cartesian form
    const nx = x / r;
    const ny = y / r;
    const nz = z / r;
    let Y = 1;

    if (l === 0) {
      Y = 0.564; // s
    } else if (l === 1) {
      if (m === 0) Y = nz;         // pz
      else if (m === 1) Y = nx;    // px
      else Y = ny;                 // py
    } else if (l === 2) {
      if (m === 0) Y = 0.5 * (3 * nz * nz - 1);          // dz²
      else if (m === 1) Y = 1.732 * nx * nz;             // dxz
      else if (m === -1) Y = 1.732 * ny * nz;            // dyz
      else if (m === 2) Y = 0.866 * (nx * nx - ny * ny); // dx²-y²
      else Y = 1.732 * nx * ny;                          // dxy
    } else if (l === 3) {
      if (m === 0) Y = 0.5 * nz * (5 * nz * nz - 3);                       // fz³
      else if (m === 1) Y = 0.612 * nx * (5 * nz * nz - 1);                // fxz²
      else if (m === -1) Y = 0.612 * ny * (5 * nz * nz - 1);               // fyz²
      else if (m === 2) Y = 1.936 * nz * (nx * nx - ny * ny);              // fz(x²-y²)
      else if (m === -2) Y = 3.873 * nx * ny * nz;                         // fxyz
      else if (m === 3) Y = 0.79 * nx * (nx * nx - 3 * ny * ny);           // fx(x²-3y²)
      else Y = 0.79 * ny * (3 * nx * nx - ny * ny);                        // fy(3x²-y²)
    }

    return R * Y;
  }

  // Rejection-sampled 3D probability density cloud |ψ(x,y,z)|² with +/- phase sign
  sampleOrbital3D(n: number, l: number, m: number, sampleCount = 1800): OrbitalSamplePoint[] {
    const safeN = Math.max(1, Math.min(4, n));
    const safeL = Math.max(0, Math.min(safeN - 1, l));
    const safeM = Math.max(-safeL, Math.min(safeL, m));
    const rng = mulberry32(safeN * 997 + safeL * 131 + (safeM + 5) * 37);
    const extent = safeN * 3.4 + 1.8;

    // Estimate max |ψ|² on a quick probe pass
    let maxDensity = 1e-6;
    for (let i = 0; i < 1200; i++) {
      const px = (rng() * 2 - 1) * extent;
      const py = (rng() * 2 - 1) * extent;
      const pz = (rng() * 2 - 1) * extent;
      const psi = this.evaluateWavefunction(safeN, safeL, safeM, px, py, pz);
      const d = psi * psi;
      if (d > maxDensity) maxDensity = d;
    }

    const points: OrbitalSamplePoint[] = [];
    const maxAttempts = sampleCount * 45;
    let attempts = 0;

    while (points.length < sampleCount && attempts < maxAttempts) {
      attempts++;
      const px = (rng() * 2 - 1) * extent;
      const py = (rng() * 2 - 1) * extent;
      const pz = (rng() * 2 - 1) * extent;
      const psi = this.evaluateWavefunction(safeN, safeL, safeM, px, py, pz);
      const density = (psi * psi) / maxDensity;
      if (density > 0.015 && rng() < Math.pow(density, 0.72)) {
        // Normalize coordinates into [-2.8, 2.8] Angstrom display space
        const scale = 2.6 / extent;
        points.push({
          x: px * scale,
          y: py * scale,
          z: pz * scale,
          phase: psi >= 0 ? 1 : -1,
          density: Math.min(1, density),
        });
      }
    }

    return points;
  }

  getOrbitalLabel(n: number, l: number, m: number): string {
    const lNames = ['s', 'p', 'd', 'f'];
    const base = `${n}${lNames[l] ?? 'g'}`;
    if (l === 0) return base;
    if (l === 1) {
      const map: Record<number, string> = { [-1]: 'py', 0: 'pz', 1: 'px' };
      return `${n}${map[m] ?? 'p'}`;
    }
    if (l === 2) {
      const map: Record<number, string> = {
        [-2]: 'dxy', [-1]: 'dyz', 0: 'dz²', 1: 'dxz', 2: 'dx²-y²',
      };
      return `${n}${map[m] ?? 'd'}`;
    }
    if (l === 3) {
      const map: Record<number, string> = {
        [-3]: 'fy(3x²-y²)', [-2]: 'fxyz', [-1]: 'fyz²', 0: 'fz³',
        1: 'fxz²', 2: 'fz(x²-y²)', 3: 'fx(x²-3y²)',
      };
      return `${n}${map[m] ?? 'f'}`;
    }
    return base;
  }

  calculateWavelengthFromEnergy(energyEV: number): number {
    if (energyEV <= 0.01) return 1200;
    const joules = energyEV * EV_TO_JOULES;
    return Number((((PLANCK_H * SPEED_OF_LIGHT) / joules) * 1e9).toFixed(1));
  }

  analyzeElementOrCompound(element: Element | null, compound: Compound3D | null): QuantumAnalysis {
    const atomicNumber = element?.id ?? 6;
    const subshells = this.calculateSubshells(atomicNumber);
    const unpaired = this.countUnpairedElectrons(subshells);
    const zeff = this.calculateZeff(atomicNumber);
    const valenceElectrons = element?.valence_electrons ?? 4;

    // Build MO diagram & HOMO-LUMO gap from compound if selected, else homonuclear diatomic X2
    let moLevels: MolecularOrbitalLevel[];
    let bondOrder = 1;
    let hybridization = 'sp³';
    let geometry = compound?.geometry ?? 'linear';
    let bondAngles = compound?.bond_angles?.length ? compound.bond_angles : [180];
    let dipole = compound?.properties.dipole_moment ?? 0;

    if (compound) {
      const groups = compound.functional_groups;
      const isAromatic = groups.includes('aromatic');
      const isConjugated = isAromatic || groups.includes('alkene') || groups.includes('carbonyl');
      const hasTriple = groups.includes('alkyne') || groups.includes('nitrile') || compound.formula === 'N2' || compound.formula === 'CO';
      const hasDouble = groups.includes('alkene') || groups.includes('carbonyl') || compound.formula === 'O2' || compound.formula === 'CO2';

      bondOrder = hasTriple ? 3 : isAromatic ? 1.5 : hasDouble ? 2 : 1;
      if (geometry === 'linear') hybridization = 'sp';
      else if (geometry === 'trigonal_planar' || geometry === 'planar') hybridization = 'sp²';
      else if (geometry === 'tetrahedral' || geometry === 'bent' || geometry === 'trigonal_pyramidal' || geometry === 'chair') hybridization = 'sp³';
      else if (geometry === 'trigonal_bipyramidal') hybridization = 'sp³d';
      else if (geometry === 'octahedral') hybridization = 'sp³d²';
      else if (geometry === 'square_planar') hybridization = 'dsp²';

      const homoEV = isAromatic ? -9.2 : isConjugated ? -10.1 : -12.4;
      const lumoEV = isAromatic ? -4.3 : isConjugated ? -4.8 : -2.6;

      moLevels = [
        { name: 'σ₁ (core bonding)', type: 'bonding', energyEV: Number((homoEV - 6.8).toFixed(2)), electrons: 2 },
        { name: 'σ₂ (framework)', type: 'bonding', energyEV: Number((homoEV - 3.6).toFixed(2)), electrons: 2 },
        { name: isConjugated ? 'π₁ (HOMO-1)' : 'σ₃ (HOMO-1)', type: 'bonding', energyEV: Number((homoEV - 1.5).toFixed(2)), electrons: 2 },
        { name: isConjugated ? 'π₂ (HOMO)' : 'n / σ (HOMO)', type: groups.includes('carbonyl') ? 'nonbonding' : 'bonding', energyEV: homoEV, electrons: 2, isHOMO: true },
        { name: isConjugated ? 'π*₁ (LUMO)' : 'σ*₁ (LUMO)', type: 'antibonding', energyEV: lumoEV, electrons: 0, isLUMO: true },
        { name: 'σ*₂ (LUMO+1)', type: 'antibonding', energyEV: Number((lumoEV + 3.4).toFixed(2)), electrons: 0 },
      ];
    } else {
      // Homonuclear diatomic MO model for the selected element (X2)
      const totalValence = Math.min(16, valenceElectrons * 2);
      const template: Array<{ name: string; type: 'bonding' | 'antibonding'; energyEV: number }> = [
        { name: 'σ2s', type: 'bonding', energyEV: -18.5 },
        { name: 'σ*2s', type: 'antibonding', energyEV: -14.2 },
        { name: 'π2p_x', type: 'bonding', energyEV: -12.1 },
        { name: 'π2p_y', type: 'bonding', energyEV: -12.1 },
        { name: 'σ2p_z', type: 'bonding', energyEV: -10.8 },
        { name: 'π*2p_x', type: 'antibonding', energyEV: -6.4 },
        { name: 'π*2p_y', type: 'antibonding', energyEV: -6.4 },
        { name: 'σ*2p_z', type: 'antibonding', energyEV: -1.8 },
      ];
      let rem = totalValence;
      let bondingE = 0;
      let antibondingE = 0;
      moLevels = template.map((lvl) => {
        const fill = Math.min(2, rem);
        rem -= fill;
        if (lvl.type === 'bonding') bondingE += fill;
        else antibondingE += fill;
        return { ...lvl, electrons: fill };
      });
      const homoIdx = moLevels.map((m) => m.electrons > 0).lastIndexOf(true);
      if (homoIdx >= 0) moLevels[homoIdx].isHOMO = true;
      const lumoIdx = moLevels.findIndex((m, idx) => idx > homoIdx && m.electrons < 2);
      if (lumoIdx >= 0) moLevels[lumoIdx].isLUMO = true;
      bondOrder = Math.max(0, (bondingE - antibondingE) / 2);
      hybridization = element?.group_block === 'd' ? 'd²sp³' : 'sp';
      geometry = 'linear';
      bondAngles = [180];
      dipole = 0;
    }

    const homo = moLevels.find((m) => m.isHOMO);
    const lumo = moLevels.find((m) => m.isLUMO);
    const gapEV = homo && lumo ? Number(Math.abs(lumo.energyEV - homo.energyEV).toFixed(2)) : 5.0;
    const excitationNm = this.calculateWavelengthFromEnergy(gapEV);

    return {
      subshells,
      valenceElectrons,
      unpairedElectrons: unpaired,
      magneticProperty: unpaired > 0 ? 'paramagnetic' : 'diamagnetic',
      zeff,
      molecularOrbitals: moLevels,
      homoLumoGapEV: gapEV,
      excitationWavelengthNm: excitationNm,
      bondOrder,
      hybridization,
      geometry,
      bondAngles,
      dipoleMomentDebye: dipole,
    };
  }
}

export const quantumEngine = new QuantumEngine();
