import { Compound3D, Element, Spectrum, SpectrumPeak, SpectrumType } from '../types/chemistry';

function wavelengthToComplementaryHex(lambdaMaxNm: number): string {
  if (lambdaMaxNm < 380) return '#E2E8F0'; // UV absorber -> colorless
  if (lambdaMaxNm < 435) return '#FEF08A'; // absorbs violet -> yellow
  if (lambdaMaxNm < 480) return '#FDBA74'; // absorbs blue -> orange
  if (lambdaMaxNm < 500) return '#FCA5A5'; // absorbs blue-green -> red
  if (lambdaMaxNm < 560) return '#E879F9'; // absorbs green -> purple/magenta
  if (lambdaMaxNm < 595) return '#60A5FA'; // absorbs yellow -> blue
  if (lambdaMaxNm < 650) return '#38BDF8'; // absorbs orange -> cyan-blue
  return '#4ADE80';                        // absorbs red -> green
}

export class SpectroscopyEngine {
  predictSpectrum(
    type: SpectrumType,
    compound: Compound3D | null,
    elements: Element[]
  ): Spectrum {
    switch (type) {
      case 'ir':
        return this.predictIRSpectrum(compound);
      case 'uv_vis':
        return this.predictUVVisSpectrum(compound);
      case 'nmr_1h':
        return this.predict1HNMRSpectrum(compound);
      case 'nmr_13c':
        return this.predict13CNMRSpectrum(compound);
      case 'mass_spec':
        return this.predictMassSpectrum(compound);
      case 'emission':
        return this.predictAtomicEmissionSpectrum(elements);
    }
  }

  predictIRSpectrum(compound: Compound3D | null): Spectrum {
    const peaks: SpectrumPeak[] = [];
    if (!compound) {
      return {
        type: 'ir',
        title: 'Infrared (FT-IR) Spectroscopy',
        peaks: [],
        xAxis: { label: 'Wavenumber', unit: 'cm⁻¹', inverted: true },
        yAxis: { label: 'Transmittance', unit: '%' },
        range: { min: 400, max: 4000 },
        summary: 'Select a compound to compute its infrared vibrational spectrum.',
      };
    }

    const fg = compound.functional_groups;
    const f = compound.formula;

    if (fg.includes('carboxylic_acid')) {
      peaks.push(
        { position: 3020, intensity: 0.85, width: 220, assignment: 'O–H stretch (H-bonded acid, very broad)' },
        { position: 1712, intensity: 0.94, width: 28, assignment: 'C=O stretch (carboxylic acid)' },
        { position: 1280, intensity: 0.72, width: 35, assignment: 'C–O stretch' }
      );
    } else if (fg.includes('alcohol') || fg.includes('phenol') || fg.includes('hydroxyl')) {
      peaks.push(
        { position: f === 'H2O' ? 3650 : 3350, intensity: 0.88, width: 150, assignment: 'O–H stretch (H-bonded, broad)' },
        { position: f === 'H2O' ? 1595 : 1060, intensity: 0.76, width: 40, assignment: f === 'H2O' ? 'H–O–H scissor bend' : 'C–O stretch' }
      );
    }

    if ((fg.includes('carbonyl') || fg.includes('ketone') || fg.includes('aldehyde') || fg.includes('ester') || fg.includes('amide')) && !fg.includes('carboxylic_acid')) {
      const pos = fg.includes('ester') ? 1742 : fg.includes('amide') ? 1665 : fg.includes('aldehyde') ? 1728 : 1715;
      peaks.push({ position: pos, intensity: 0.95, width: 24, assignment: `C=O stretch (${fg.includes('ester') ? 'ester' : fg.includes('amide') ? 'amide I' : 'carbonyl'})` });
      if (fg.includes('aldehyde')) {
        peaks.push({ position: 2730, intensity: 0.55, width: 35, assignment: 'Aldehyde C–H Fermi doublet' });
      }
      if (fg.includes('ester')) {
        peaks.push({ position: 1240, intensity: 0.80, width: 38, assignment: 'C–O–C asymmetric stretch' });
      }
    }

    if (fg.includes('amine') || fg.includes('amide')) {
      peaks.push(
        { position: 3340, intensity: 0.68, width: 65, assignment: 'N–H stretch' },
        { position: 1610, intensity: 0.62, width: 35, assignment: 'N–H bend' }
      );
    }

    if (fg.includes('nitrile')) {
      peaks.push({ position: 2252, intensity: 0.78, width: 18, assignment: 'C≡N triple-bond stretch' });
    }

    if (fg.includes('alkyne')) {
      peaks.push(
        { position: 3305, intensity: 0.80, width: 22, assignment: '≡C–H stretch (sharp)' },
        { position: 2125, intensity: 0.52, width: 20, assignment: 'C≡C stretch' }
      );
    }

    if (fg.includes('alkene')) {
      peaks.push(
        { position: 3085, intensity: 0.58, width: 30, assignment: '=C–H stretch' },
        { position: 1648, intensity: 0.72, width: 25, assignment: 'C=C stretch' },
        { position: 910, intensity: 0.64, width: 28, assignment: '=C–H out-of-plane bend' }
      );
    }

    if (fg.includes('aromatic')) {
      peaks.push(
        { position: 3040, intensity: 0.54, width: 32, assignment: 'Aromatic C–H stretch' },
        { position: 1600, intensity: 0.68, width: 24, assignment: 'Aromatic ring C=C stretch' },
        { position: 1495, intensity: 0.74, width: 24, assignment: 'Aromatic skeletal stretch' },
        { position: 735, intensity: 0.82, width: 30, assignment: 'Aromatic C–H wag (fingerprint)' }
      );
    }

    if (fg.includes('nitro')) {
      peaks.push(
        { position: 1525, intensity: 0.90, width: 26, assignment: 'NO₂ asymmetric stretch' },
        { position: 1348, intensity: 0.84, width: 26, assignment: 'NO₂ symmetric stretch' }
      );
    }

    if (fg.includes('halide') && f.includes('Cl')) {
      peaks.push({ position: 740, intensity: 0.78, width: 32, assignment: 'C–Cl / M–Cl stretch' });
    }
    if (fg.includes('halide') && f.includes('Br')) {
      peaks.push({ position: 615, intensity: 0.76, width: 30, assignment: 'C–Br stretch' });
    }

    if (f === 'CO2') {
      peaks.push(
        { position: 2349, intensity: 0.96, width: 25, assignment: 'O=C=O asymmetric stretch' },
        { position: 667, intensity: 0.82, width: 24, assignment: 'CO₂ degenerate bend' }
      );
    } else if (f === 'SO2') {
      peaks.push(
        { position: 1362, intensity: 0.92, width: 28, assignment: 'S=O asymmetric stretch' },
        { position: 1151, intensity: 0.82, width: 28, assignment: 'S=O symmetric stretch' }
      );
    } else if (f.includes('C') && f.includes('H')) {
      peaks.push(
        { position: 2962, intensity: 0.74, width: 42, assignment: 'sp³ C–H stretch' },
        { position: 1455, intensity: 0.56, width: 32, assignment: 'CH₂/CH₃ scissor bend' }
      );
    }

    if (peaks.length === 0) {
      peaks.push({ position: 620, intensity: 0.65, width: 45, assignment: 'Lattice / inorganic framework mode' });
    }

    return {
      type: 'ir',
      title: `FT-IR Transmittance — ${compound.name} (${compound.formula})`,
      peaks,
      xAxis: { label: 'Wavenumber', unit: 'cm⁻¹', inverted: true },
      yAxis: { label: 'Transmittance', unit: '%' },
      range: { min: 400, max: 4000 },
      summary: `Standard IUPAC inverted wavenumber scale (4000 → 400 cm⁻¹). Functional group region >1500 cm⁻¹; fingerprint region <1500 cm⁻¹.`,
    };
  }

  predictUVVisSpectrum(compound: Compound3D | null): Spectrum {
    const peaks: SpectrumPeak[] = [];
    if (!compound) {
      return {
        type: 'uv_vis',
        title: 'UV-Visible Absorption Spectroscopy',
        peaks: [],
        xAxis: { label: 'Wavelength (λ)', unit: 'nm' },
        yAxis: { label: 'Absorbance', unit: 'A.U.' },
        range: { min: 190, max: 780 },
        summary: 'Select a compound to compute electronic transitions (σ→σ*, π→π*, n→π*, d–d).',
      };
    }

    const fg = compound.functional_groups;
    let maxLambda = 195;

    if (compound.formula === 'KMnO4') {
      peaks.push(
        { position: 525, intensity: 0.98, width: 24, assignment: 'LMCT O(2p)→Mn(3d) (intense purple)' },
        { position: 545, intensity: 0.92, width: 22, assignment: 'Vibronic progression band' },
        { position: 310, intensity: 0.75, width: 28, assignment: 'Charge-transfer UV band' }
      );
      maxLambda = 525;
    } else if (compound.formula === 'CuSO4') {
      peaks.push({ position: 740, intensity: 0.86, width: 65, assignment: 'Cu²⁺ d–d transition (²Eg → ²T₂g, sky blue)' });
      maxLambda = 740;
    } else if (fg.includes('aromatic')) {
      peaks.push(
        { position: 204, intensity: 0.92, width: 14, assignment: 'E₂ band π→π* (aromatic)' },
        { position: 254, intensity: 0.68, width: 18, assignment: 'B band π→π* (benzenoid)' }
      );
      maxLambda = 254;
      if (fg.includes('nitro') || fg.includes('carbonyl') || fg.includes('amine')) {
        peaks.push({ position: 285, intensity: 0.78, width: 24, assignment: 'Bathochromic auxochrome shift (n→π*)' });
        maxLambda = 285;
      }
    } else if (fg.includes('carbonyl') || fg.includes('ketone') || fg.includes('aldehyde')) {
      peaks.push(
        { position: 196, intensity: 0.82, width: 14, assignment: 'π→π* (C=O)' },
        { position: 278, intensity: 0.55, width: 26, assignment: 'n→π* (carbonyl lone pair)' }
      );
      maxLambda = 278;
    } else if (fg.includes('alkene')) {
      peaks.push({ position: 198, intensity: 0.88, width: 16, assignment: 'π→π* (C=C)' });
      maxLambda = 198;
    } else {
      peaks.push({ position: 195, intensity: 0.48, width: 14, assignment: 'σ→σ* / n→σ* (deep UV)' });
      maxLambda = 195;
    }

    const perceivedColor = wavelengthToComplementaryHex(maxLambda);

    return {
      type: 'uv_vis',
      title: `UV-Vis Electronic Spectrum — ${compound.name}`,
      peaks,
      xAxis: { label: 'Wavelength (λ)', unit: 'nm' },
      yAxis: { label: 'Absorbance', unit: 'A.U.' },
      range: { min: 190, max: 780 },
      perceivedColor,
      summary: `λmax ≈ ${maxLambda} nm (${maxLambda < 380 ? 'UV region — colorless solution' : 'Visible region — complementary solution color shown'}).`,
    };
  }

  predict1HNMRSpectrum(compound: Compound3D | null): Spectrum {
    const peaks: SpectrumPeak[] = [];
    if (!compound || !compound.formula.includes('H')) {
      return {
        type: 'nmr_1h',
        title: `¹H NMR (400 MHz, CDCl₃) — ${compound?.name ?? 'None'}`,
        peaks: [],
        xAxis: { label: 'Chemical Shift (δ)', unit: 'ppm', inverted: true },
        yAxis: { label: 'Relative Intensity', unit: 'A.U.' },
        range: { min: 0, max: 13 },
        summary: 'No observable ¹H nuclei in this compound.',
      };
    }

    const fg = compound.functional_groups;

    if (compound.id === 'ethanol') {
      peaks.push(
        { position: 1.22, intensity: 0.95, width: 0.12, assignment: '–CH₃ (triplet, J=7 Hz)', multiplicity: 'triplet', integration: 3 },
        { position: 3.69, intensity: 0.68, width: 0.14, assignment: '–CH₂–O (quartet, J=7 Hz)', multiplicity: 'quartet', integration: 2 },
        { position: 4.82, intensity: 0.38, width: 0.22, assignment: '–OH (broad singlet)', multiplicity: 'singlet', integration: 1 }
      );
    } else if (compound.id === 'acetone') {
      peaks.push({ position: 2.15, intensity: 1.0, width: 0.08, assignment: '–CH₃ (6H singlet)', multiplicity: 'singlet', integration: 6 });
    } else if (compound.id === 'acetic-acid') {
      peaks.push(
        { position: 2.10, intensity: 0.92, width: 0.09, assignment: '–CH₃ (3H singlet)', multiplicity: 'singlet', integration: 3 },
        { position: 11.42, intensity: 0.45, width: 0.28, assignment: '–COOH (1H broad singlet)', multiplicity: 'singlet', integration: 1 }
      );
    } else if (compound.id === 'ethyl-acetate') {
      peaks.push(
        { position: 1.26, intensity: 0.88, width: 0.11, assignment: '–CH₂CH₃ (3H triplet)', multiplicity: 'triplet', integration: 3 },
        { position: 2.05, intensity: 1.0, width: 0.08, assignment: 'CH₃C=O (3H singlet)', multiplicity: 'singlet', integration: 3 },
        { position: 4.12, intensity: 0.65, width: 0.13, assignment: '–OCH₂– (2H quartet)', multiplicity: 'quartet', integration: 2 }
      );
    } else if (compound.id === 'benzene') {
      peaks.push({ position: 7.36, intensity: 1.0, width: 0.08, assignment: 'Ar–H (6H singlet)', multiplicity: 'singlet', integration: 6 });
    } else {
      if (fg.includes('carboxylic_acid')) peaks.push({ position: 11.5, intensity: 0.45, width: 0.28, assignment: '–COOH (broad s)', multiplicity: 'singlet', integration: 1 });
      if (fg.includes('aldehyde')) peaks.push({ position: 9.8, intensity: 0.55, width: 0.10, assignment: '–CHO (s)', multiplicity: 'singlet', integration: 1 });
      if (fg.includes('aromatic')) peaks.push({ position: 7.32, intensity: 0.90, width: 0.22, assignment: 'Aromatic C–H (m)', multiplicity: 'multiplet', integration: 5 });
      if (fg.includes('alkene')) peaks.push({ position: 5.45, intensity: 0.72, width: 0.18, assignment: '=C–H vinylic (m)', multiplicity: 'multiplet', integration: 2 });
      if (fg.includes('alcohol') || fg.includes('hydroxyl')) peaks.push({ position: 3.65, intensity: 0.75, width: 0.15, assignment: 'H–C–O / O–H', multiplicity: 'multiplet', integration: 2 });
      if (fg.includes('ketone') || fg.includes('ester') || fg.includes('carbonyl')) peaks.push({ position: 2.15, intensity: 0.85, width: 0.10, assignment: 'α-CH to C=O', multiplicity: 'singlet', integration: 3 });
      if (fg.includes('alkyne')) peaks.push({ position: 2.45, intensity: 0.70, width: 0.10, assignment: '≡C–H', multiplicity: 'singlet', integration: 1 });
      if (fg.includes('alkane') || peaks.length === 0) peaks.push({ position: 1.05, intensity: 0.95, width: 0.14, assignment: 'Alkyl C–H', multiplicity: 'multiplet', integration: 3 });
    }

    return {
      type: 'nmr_1h',
      title: `¹H NMR (400 MHz) — ${compound.name}`,
      peaks,
      xAxis: { label: 'Chemical Shift (δ)', unit: 'ppm', inverted: true },
      yAxis: { label: 'Intensity', unit: 'A.U.' },
      range: { min: 0, max: 13 },
      summary: 'Inverted δ scale (13 → 0 ppm, TMS = 0 ppm). Downfield shifts indicate deshielding by electronegative atoms or π ring currents.',
    };
  }

  predict13CNMRSpectrum(compound: Compound3D | null): Spectrum {
    const peaks: SpectrumPeak[] = [];
    if (!compound || !compound.formula.includes('C')) {
      return {
        type: 'nmr_13c',
        title: `¹³C NMR (100 MHz) — ${compound?.name ?? 'None'}`,
        peaks: [],
        xAxis: { label: 'Chemical Shift (δ)', unit: 'ppm', inverted: true },
        yAxis: { label: 'Intensity', unit: 'A.U.' },
        range: { min: 0, max: 220 },
        summary: 'No carbon atoms present for ¹³C NMR.',
      };
    }

    const fg = compound.functional_groups;
    if (fg.includes('ketone')) peaks.push({ position: 206.5, intensity: 0.65, width: 1.2, assignment: 'C=O (ketone)' });
    if (fg.includes('aldehyde')) peaks.push({ position: 198.0, intensity: 0.72, width: 1.2, assignment: 'C=O (aldehyde)' });
    if (fg.includes('carboxylic_acid')) peaks.push({ position: 177.2, intensity: 0.68, width: 1.2, assignment: '–COOH carbonyl' });
    if (fg.includes('ester')) peaks.push({ position: 171.1, intensity: 0.70, width: 1.2, assignment: '–COOR ester carbonyl' });
    if (fg.includes('amide')) peaks.push({ position: 168.4, intensity: 0.66, width: 1.2, assignment: '–CONH₂ amide carbonyl' });
    if (fg.includes('aromatic')) {
      peaks.push(
        { position: 128.5, intensity: 1.0, width: 1.3, assignment: 'Aromatic CH carbons' },
        { position: 137.2, intensity: 0.62, width: 1.3, assignment: 'Aromatic ipso carbon' }
      );
    }
    if (fg.includes('alkene')) peaks.push({ position: 123.4, intensity: 0.90, width: 1.2, assignment: 'sp² C=C' });
    if (fg.includes('nitrile')) peaks.push({ position: 117.6, intensity: 0.68, width: 1.2, assignment: '–C≡N' });
    if (fg.includes('alkyne')) peaks.push({ position: 72.0, intensity: 0.85, width: 1.2, assignment: 'sp C≡C' });
    if (fg.includes('alcohol') || fg.includes('ether')) peaks.push({ position: 60.8, intensity: 0.88, width: 1.2, assignment: 'C–O carbon' });
    if (fg.includes('halide')) peaks.push({ position: 42.5, intensity: 0.82, width: 1.2, assignment: 'C–X carbon' });
    if (fg.includes('alkane') || peaks.length === 0 || compound.formula.includes('C2') || compound.formula.includes('C3')) {
      peaks.push({ position: 19.5, intensity: 0.95, width: 1.2, assignment: 'sp³ CH₃ / CH₂ carbon' });
    }

    return {
      type: 'nmr_13c',
      title: `¹³C NMR (Proton-Decoupled) — ${compound.name}`,
      peaks,
      xAxis: { label: 'Chemical Shift (δ)', unit: 'ppm', inverted: true },
      yAxis: { label: 'Intensity', unit: 'A.U.' },
      range: { min: 0, max: 220 },
      summary: 'Each chemically distinct carbon produces a sharp singlet across 0–220 ppm.',
    };
  }

  predictMassSpectrum(compound: Compound3D | null): Spectrum {
    const peaks: SpectrumPeak[] = [];
    if (!compound) {
      return {
        type: 'mass_spec',
        title: 'Electron-Impact Mass Spectrometry (EI-MS)',
        peaks: [],
        xAxis: { label: 'Mass-to-Charge (m/z)', unit: 'Da' },
        yAxis: { label: 'Relative Abundance', unit: '%' },
        range: { min: 0, max: 150 },
        summary: 'Select a compound to simulate EI-MS fragmentation and isotope peaks.',
      };
    }

    const mw = Math.round(compound.molecular_weight);
    peaks.push({ position: mw, intensity: 0.85, width: 0.6, assignment: `M⁺• molecular ion (${mw})` });

    // M+1 (13C isotope peak)
    const cMatch = compound.formula.match(/C(\d*)/);
    if (cMatch) {
      const cCount = cMatch[1] ? parseInt(cMatch[1], 10) : 1;
      peaks.push({ position: mw + 1, intensity: Math.min(0.45, cCount * 0.011 * 0.85 + 0.04), width: 0.5, assignment: `M+1 (¹³C isotope)` });
    }
    // M+2 (Cl / Br isotope signatures)
    if (compound.formula.includes('Cl')) {
      peaks.push({ position: mw + 2, intensity: 0.28, width: 0.5, assignment: 'M+2 (³⁷Cl 3:1 pattern)' });
    }
    if (compound.formula.includes('Br')) {
      peaks.push({ position: mw + 2, intensity: 0.82, width: 0.5, assignment: 'M+2 (⁸¹Br 1:1 doublet)' });
    }

    const fg = compound.functional_groups;
    if (fg.includes('alcohol') && mw > 30) {
      peaks.push(
        { position: 31, intensity: 1.0, width: 0.6, assignment: 'CH₂=OH⁺ (α-cleavage base peak)' },
        { position: mw - 18, intensity: 0.42, width: 0.6, assignment: '[M − H₂O]⁺ dehydration' }
      );
    }
    if ((fg.includes('ketone') || fg.includes('ester') || fg.includes('carboxylic_acid')) && mw > 45) {
      peaks.push(
        { position: 43, intensity: 1.0, width: 0.6, assignment: 'CH₃C≡O⁺ acylium base peak' },
        { position: mw - 15, intensity: 0.55, width: 0.6, assignment: '[M − CH₃]⁺' }
      );
    }
    if (fg.includes('aromatic')) {
      peaks.push(
        { position: 77, intensity: 0.92, width: 0.6, assignment: 'C₆H₅⁺ phenyl cation' },
        { position: 51, intensity: 0.48, width: 0.6, assignment: 'C₄H₃⁺ ring fragment' }
      );
      if (mw >= 91) {
        peaks.push({ position: 91, intensity: 1.0, width: 0.6, assignment: 'C₇H₇⁺ tropylium ion' });
      }
    }
    if (peaks.length <= 2 && mw > 20) {
      peaks.push(
        { position: Math.max(12, Math.round(mw * 0.62)), intensity: 1.0, width: 0.6, assignment: 'Base fragment ion' },
        { position: Math.max(1, mw - 16), intensity: 0.52, width: 0.6, assignment: 'Neutral loss fragment' }
      );
    }

    return {
      type: 'mass_spec',
      title: `EI-MS (70 eV) — ${compound.name} (MW ${compound.molecular_weight.toFixed(2)})`,
      peaks,
      xAxis: { label: 'm/z', unit: 'Da' },
      yAxis: { label: 'Relative Intensity', unit: '%' },
      range: { min: 0, max: Math.max(60, mw + 15) },
      summary: `Molecular ion M⁺• at m/z ${mw} with characteristic cleavage fragments and natural isotope envelope.`,
    };
  }

  predictAtomicEmissionSpectrum(elements: Element[]): Spectrum {
    const peaks: SpectrumPeak[] = [];
    const active = elements.filter((e) => e.emission_lines && e.emission_lines.length > 0);
    const sourceNames = active.map((e) => e.symbol).join(', ');

    if (active.length > 0) {
      for (const el of active) {
        for (const line of el.emission_lines ?? []) {
          peaks.push({
            position: line.wavelength,
            intensity: line.intensity,
            width: 2.2,
            assignment: `${el.symbol}: ${line.transition ?? `${line.wavelength} nm`}`,
            color: line.color,
          });
        }
      }
    } else if (elements.length > 0) {
      // Synthetic quantized Balmer-scaled lines for elements without custom lookup
      for (const el of elements) {
        const base = 410 + ((el.id * 47) % 240);
        peaks.push(
          { position: base, intensity: 0.95, width: 2.5, assignment: `${el.symbol} I resonance (${base} nm)`, color: el.flame_color ?? '#38BDF8' },
          { position: Math.min(740, base + 78), intensity: 0.68, width: 2.5, assignment: `${el.symbol} I secondary`, color: '#A78BFA' }
        );
      }
    } else {
      // Default showcase: Hydrogen Balmer series
      peaks.push(
        { position: 410.2, intensity: 0.38, width: 2.2, assignment: 'H Balmer δ (6→2)', color: '#7C3AED' },
        { position: 434.0, intensity: 0.58, width: 2.2, assignment: 'H Balmer γ (5→2)', color: '#3B82F6' },
        { position: 486.1, intensity: 0.82, width: 2.2, assignment: 'H Balmer β (4→2)', color: '#06B6D4' },
        { position: 656.3, intensity: 1.0, width: 2.2, assignment: 'H Balmer α (3→2)', color: '#EF4444' }
      );
    }

    return {
      type: 'emission',
      title: `Atomic Emission / Flame Spectrum (${sourceNames || elements.map((e) => e.symbol).join(', ') || 'H Balmer Reference'})`,
      peaks,
      xAxis: { label: 'Emission Wavelength (λ)', unit: 'nm' },
      yAxis: { label: 'Line Intensity', unit: 'A.U.' },
      range: { min: 380, max: 780 },
      summary: 'Discrete quantized electronic relaxation lines across the visible spectrum (380–780 nm). Select Na, K, Li, Cu, Sr, Ba, H, He, or Ne in the Periodic Table to compare flame tests.',
    };
  }

  generateSpectrumCurve(spectrum: Spectrum, resolution = 520): { x: number[]; y: number[] } {
    const x: number[] = [];
    const y: number[] = [];
    const span = spectrum.range.max - spectrum.range.min;
    const step = span / resolution;

    for (let i = 0; i <= resolution; i++) {
      const xVal = spectrum.range.min + i * step;
      let yVal = 0;

      for (const peak of spectrum.peaks) {
        if (spectrum.type === 'mass_spec') {
          const dist = Math.abs(xVal - peak.position);
          if (dist < Math.max(step * 1.1, peak.width)) {
            yVal = Math.max(yVal, peak.intensity * 100);
          }
        } else {
          // Lorentzian-Gaussian Voigt-like line shape
          const dx = (xVal - peak.position) / Math.max(0.02, peak.width);
          const g = Math.exp(-0.5 * dx * dx);
          const l = 1 / (1 + dx * dx);
          yVal += peak.intensity * (0.65 * g + 0.35 * l);
        }
      }

      if (spectrum.type === 'ir') {
        // Beer-Lambert transmittance T = 100 * 10^(-A), cleanly clamped to [4%, 100%]
        const transmittance = Math.max(4, Math.min(100, 100 * Math.pow(10, -yVal * 1.15)));
        x.push(xVal);
        y.push(transmittance);
      } else if (spectrum.type === 'mass_spec') {
        x.push(xVal);
        y.push(Math.min(100, yVal));
      } else {
        x.push(xVal);
        y.push(Math.min(1.25, yVal));
      }
    }

    return { x, y };
  }
}

export const spectroscopyEngine = new SpectroscopyEngine();
