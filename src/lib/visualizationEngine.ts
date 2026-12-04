import {
  MixtureComponentState,
  PhaseType,
  ExtendedPhaseType,
  ReactionResult,
  VisualEffect,
  VisualEffectType,
} from '../types/chemistry';
import { getElementColorRGB, getCPKColor } from './elementColors';
import { soundEngine } from './soundEngine';

export interface Particle {
  x: number; // Normalized vessel coords: x in [-1, 1]
  y: number; // Normalized vessel coords: y in [-1, 1] (-1 top, +1 bottom)
  z: number; // Depth in [-1, 1]
  vx: number;
  vy: number;
  vz: number;
  color: string;
  size: number;
  type: 'atom' | 'molecule' | 'gas' | 'liquid' | 'solid';
  phase: PhaseType;
  mass: number;
  element?: string;
  label?: string;
  angle: number;
  angularVel: number;
  settled: boolean;
  trail: Array<{ x: number; y: number; z: number }>;
}

export interface Bond {
  particle1: number;
  particle2: number;
  strength: number;
}

export interface ActiveEffect extends VisualEffect {
  startTime: number;
}

export interface VisualizationState {
  particles: Particle[];
  bonds: Bond[];
  effects: ActiveEffect[];
  temperature: number;
  pressure: number;
  volume: number;
  atmosphere: string;
  phase: ExtendedPhaseType;
  liquidColor: string;
  targetLiquidColor: string;
  liquidLevel: number; // 0..1 fraction of vessel height
  stirEnergy: number;
  lastReactionLabel: string | null;
  isReacting: boolean;
}

interface LegacyComponentInput {
  element?: {
    symbol: string;
    color: string;
    atomic_mass: number;
    phase_at_stp?: PhaseType;
    melting_point?: number | null;
    boiling_point?: number | null;
    cpk_color?: string;
    flame_color?: string;
  };
  compound?: {
    formula: string;
    name: string;
    color: string;
    molecular_weight: number;
    phase_at_stp?: PhaseType;
    properties?: {
      melting_point?: number;
      boiling_point?: number;
    };
  };
  mass: number;
  moles: number;
}

interface BubbleParticle {
  x: number; // normalized [-0.88, 0.88]
  y: number; // normalized [liquidTopY..0.95]
  vy: number;
  radius: number;
  wobblePhase: number;
  color: string;
  alpha: number;
}

interface VaporPuff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface PrecipitateShard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  color: string;
  settled: boolean;
}

interface FlameTongue {
  x: number;
  baseY: number;
  height: number;
  width: number;
  phase: number;
  speed: number;
  color: string;
  life: number;
  maxLife: number;
}

interface EmberSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

interface VortexTrailPoint {
  x: number; // canvas CSS px
  y: number;
  life: number;
  maxLife: number;
  intensity: number;
}

interface VesselGeometry {
  cx: number;
  cy: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
  neckLeft: number;
  neckRight: number;
  neckTop: number;
  cornerRadius: number;
}

interface RGB {
  r: number;
  g: number;
  b: number;
}

const ELEMENT_FLAME_COLORS: Record<string, string> = {
  Na: '#FF9E1B',
  K: '#C084FC',
  Li: '#F43F5E',
  Sr: '#EF4444',
  Ca: '#FB923C',
  Ba: '#84CC16',
  Cu: '#10B981',
  B: '#4ADE80',
  Mg: '#F8FAFC',
  Fe: '#FBBF24',
  Cs: '#818CF8',
  Rb: '#A855F7',
  Pb: '#93C5FD',
  Sb: '#BAE6FD',
  Zn: '#67E8F9',
};

const NAMED_EFFECT_COLORS: Record<string, string> = {
  white: '#F8FAFC',
  yellow: '#FACC15',
  orange: '#FB923C',
  red: '#EF4444',
  crimson: '#DC2626',
  blue: '#38BDF8',
  cyan: '#22D3EE',
  green: '#22C55E',
  emerald: '#10B981',
  purple: '#A855F7',
  violet: '#8B5CF6',
  lilac: '#C084FC',
  brown: '#B45309',
  amber: '#F59E0B',
  pink: '#EC4899',
  magenta: '#E879F9',
  gold: '#FBBF24',
  silver: '#CBD5E1',
  gray: '#94A3B8',
  black: '#334155',
  clear: '#38BDF8',
  colorless: '#38BDF8',
};

function parseColorToRGB(color?: string): RGB {
  if (!color) return { r: 56, g: 189, b: 248 };
  const trimmed = color.trim().toLowerCase();
  const mapped = NAMED_EFFECT_COLORS[trimmed] ?? getElementColorRGB(color);
  const hexMatch = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(mapped);
  if (hexMatch) {
    return {
      r: parseInt(hexMatch[1], 16),
      g: parseInt(hexMatch[2], 16),
      b: parseInt(hexMatch[3], 16),
    };
  }
  const shortHex = /^#?([a-f\d])([a-f\d])([a-f\d])$/i.exec(mapped);
  if (shortHex) {
    return {
      r: parseInt(shortHex[1] + shortHex[1], 16),
      g: parseInt(shortHex[2] + shortHex[2], 16),
      b: parseInt(shortHex[3] + shortHex[3], 16),
    };
  }
  const rgbMatch = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(trimmed);
  if (rgbMatch) {
    return {
      r: Number(rgbMatch[1]),
      g: Number(rgbMatch[2]),
      b: Number(rgbMatch[3]),
    };
  }
  return { r: 56, g: 189, b: 248 };
}

function rgbToHex({ r, g, b }: RGB): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    clamp(r).toString(16).padStart(2, '0') +
    clamp(g).toString(16).padStart(2, '0') +
    clamp(b).toString(16).padStart(2, '0')
  );
}

function rgba(rgb: RGB, alpha: number): string {
  return `rgba(${Math.round(rgb.r)}, ${Math.round(rgb.g)}, ${Math.round(rgb.b)}, ${Math.max(
    0,
    Math.min(1, alpha)
  ).toFixed(3)})`;
}

function lerpRGB(a: RGB, b: RGB, t: number): RGB {
  return {
    r: a.r + (b.r - a.r) * t,
    g: a.g + (b.g - a.g) * t,
    b: a.b + (b.b - a.b) * t,
  };
}

export class VisualizationEngine {
  private canvas: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private state: VisualizationState;
  private animationId: number | null = null;
  private listeners = new Set<(state: VisualizationState) => void>();
  private soundEnabled = false;

  // Dynamic simulation accumulators
  private simTime = 0;
  private liquidRGB: RGB = { r: 30, g: 144, b: 220 };
  private targetLiquidRGB: RGB = { r: 30, g: 144, b: 220 };
  private sloshAmplitude = 0;
  private sloshPhase = 0;
  private shakeIntensity = 0;
  private diffusionProgress = 0;
  private sedimentDepth = 0; // 0..0.28 normalized height
  private sedimentColor: RGB = { r: 226, g: 232, b: 240 };
  private activeFlameColor = '#FF9E1B';
  private activeVaporColor = '#CBD5E1';
  private lastCanvasWidth = 800;
  private lastCanvasHeight = 520;

  // Effect particle pools
  private bubbles: BubbleParticle[] = [];
  private vapors: VaporPuff[] = [];
  private precipitates: PrecipitateShard[] = [];
  private flames: FlameTongue[] = [];
  private embers: EmberSpark[] = [];
  private shockwaves: ShockwaveRing[] = [];
  private vortexTrails: VortexTrailPoint[] = [];

  constructor() {
    this.state = {
      particles: [],
      bonds: [],
      effects: [],
      temperature: 298.15,
      pressure: 1.0,
      volume: 1.0,
      atmosphere: 'air',
      phase: 'liquid',
      liquidColor: '#1E90DC',
      targetLiquidColor: '#1E90DC',
      liquidLevel: 0.42,
      stirEnergy: 0,
      lastReactionLabel: null,
      isReacting: false,
    };
  }

  initialize(canvas: HTMLCanvasElement): boolean {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', {
      alpha: true,
      desynchronized: true,
      willReadFrequently: false,
    });
    if (!this.ctx) {
      return false;
    }
    this.lastCanvasWidth = canvas.clientWidth || canvas.width || 800;
    this.lastCanvasHeight = canvas.clientHeight || canvas.height || 520;
    return true;
  }

  subscribe(listener: (state: VisualizationState) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener(this.state);
    }
  }

  setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
    soundEngine.setEnabled(enabled);
  }

  isSoundEnabled(): boolean {
    return this.soundEnabled;
  }

  setEnvironmentalParams(
    temperature: number,
    pressure: number,
    volume?: number,
    atmosphere?: string
  ): void {
    this.state.temperature = Math.max(1, temperature);
    this.state.pressure = Math.max(0.01, pressure);
    if (volume !== undefined && Number.isFinite(volume)) {
      this.state.volume = Math.max(0.05, volume);
      this.state.liquidLevel = Math.max(0.22, Math.min(0.76, 0.28 + Math.log10(1 + volume) * 0.42));
    }
    if (atmosphere !== undefined) {
      this.state.atmosphere = atmosphere;
    }
    this.recomputePhases();
    this.emit();
  }

  private resolveComponentPhase(
    comp: LegacyComponentInput,
    temperature: number,
    pressure: number
  ): PhaseType {
    // Pressure subtly raises boiling point (Clausius-Clapeyron approximation)
    const pressureShift = Math.log(Math.max(0.05, pressure)) * 24;
    if (comp.element) {
      const mp = comp.element.melting_point;
      const bp = comp.element.boiling_point;
      if (bp != null && temperature >= bp + pressureShift) return 'gas';
      if (mp != null && temperature >= mp) return 'liquid';
      if (mp != null) return 'solid';
      return comp.element.phase_at_stp ?? (temperature > 420 ? 'gas' : 'solid');
    }
    if (comp.compound) {
      const mp = comp.compound.properties?.melting_point;
      const bp = comp.compound.properties?.boiling_point;
      if (bp != null && temperature >= bp + pressureShift) return 'gas';
      if (mp != null && temperature >= mp) return 'liquid';
      if (comp.compound.phase_at_stp) return comp.compound.phase_at_stp;
      return temperature > 373 + pressureShift ? 'gas' : 'liquid';
    }
    return temperature > 373 ? 'gas' : 'liquid';
  }

  initializeParticles(
    components: Array<MixtureComponentState | LegacyComponentInput>,
    temperature: number,
    pressure = 1.0
  ): Particle[] {
    this.state.temperature = Math.max(1, temperature);
    this.state.pressure = Math.max(0.01, pressure);

    if (!components || components.length === 0) {
      this.state.particles = [];
      this.state.bonds = [];
      this.state.phase = 'liquid';
      this.targetLiquidRGB = { r: 30, g: 144, b: 220 };
      this.emit();
      return [];
    }

    const particles: Particle[] = [];
    const maxTotalParticles = 180;
    const totalMoles = components.reduce((sum, c) => sum + Math.max(0.01, c.moles || 0.1), 0);
    const liquidTopY = 1 - this.state.liquidLevel * 1.75;

    let colorAccumR = 0;
    let colorAccumG = 0;
    let colorAccumB = 0;
    let colorWeight = 0;

    // Detect authentic flame color if alkali/alkaline-earth/transition metal present
    for (const c of components) {
      const sym = c.element?.symbol;
      if (sym && ELEMENT_FLAME_COLORS[sym]) {
        this.activeFlameColor = c.element?.flame_color ?? ELEMENT_FLAME_COLORS[sym];
        break;
      }
    }

    for (const comp of components) {
      const share = Math.max(0.01, comp.moles || 0.1) / totalMoles;
      const count = Math.max(12, Math.min(90, Math.round(share * maxTotalParticles)));
      const phase = this.resolveComponentPhase(comp, temperature, pressure);

      const rawColor = comp.element
        ? comp.element.cpk_color || getElementColorRGB(comp.element.color) || getCPKColor(comp.element.symbol)
        : comp.compound
          ? getElementColorRGB(comp.compound.color)
          : '#38BDF8';

      const parsed = parseColorToRGB(rawColor);
      if (phase === 'liquid') {
        colorAccumR += parsed.r * count;
        colorAccumG += parsed.g * count;
        colorAccumB += parsed.b * count;
        colorWeight += count;
      }

      const molarMass = Math.max(
        1,
        comp.element?.atomic_mass ?? comp.compound?.molecular_weight ?? 28
      );
      const label = comp.element?.symbol ?? comp.compound?.formula;
      const baseSize = Math.max(3.2, Math.min(8.5, Math.cbrt(molarMass) * 1.35));
      // Maxwell-Boltzmann speed scaling sqrt(T / M)
      const mbSpeed = Math.min(2.6, Math.sqrt(temperature / molarMass) * 0.22);

      for (let i = 0; i < count; i++) {
        let x = (Math.random() - 0.5) * 1.65;
        let y: number;
        if (phase === 'solid') {
          // Layered crystalline granules near bottom of vessel
          const cols = Math.max(4, Math.ceil(Math.sqrt(count * 1.6)));
          const col = i % cols;
          const row = Math.floor(i / cols);
          x = -0.72 + (col / Math.max(1, cols - 1)) * 1.44 + (Math.random() - 0.5) * 0.08;
          y = 0.88 - row * 0.075 - Math.random() * 0.04;
        } else if (phase === 'liquid') {
          y = liquidTopY + 0.06 + Math.random() * Math.max(0.15, 0.88 - liquidTopY);
        } else {
          // Gas fills entire chamber including head-space
          y = -0.82 + Math.random() * 1.55;
        }

        const speedScale = phase === 'gas' ? mbSpeed * 1.4 : phase === 'liquid' ? mbSpeed * 0.45 : mbSpeed * 0.08;
        particles.push({
          x: Math.max(-0.88, Math.min(0.88, x)),
          y: Math.max(-0.88, Math.min(0.92, y)),
          z: (Math.random() - 0.5) * 1.4,
          vx: (Math.random() - 0.5) * speedScale,
          vy: (Math.random() - 0.5) * speedScale,
          vz: (Math.random() - 0.5) * speedScale * 0.4,
          color: rgbToHex(parsed),
          size: baseSize,
          type: phase,
          phase,
          mass: molarMass,
          element: comp.element?.symbol,
          label,
          angle: Math.random() * Math.PI * 2,
          angularVel: (Math.random() - 0.5) * (phase === 'solid' ? 0.5 : 2.2),
          settled: phase === 'solid',
          trail: [],
        });
      }
    }

    if (colorWeight > 0) {
      this.targetLiquidRGB = {
        r: colorAccumR / colorWeight,
        g: colorAccumG / colorWeight,
        b: colorAccumB / colorWeight,
      };
    } else {
      // Subtle translucent aqueous solvent tint when solids/gases are present
      this.targetLiquidRGB = { r: 28, g: 138, b: 214 };
    }
    this.state.targetLiquidColor = rgbToHex(this.targetLiquidRGB);
    this.state.particles = particles;
    this.recomputePhases();
    this.emit();
    return particles;
  }

  // Backwards-compatible alias for legacy Laboratory callers
  createParticles(
    components: LegacyComponentInput[],
    volume: number,
    temperature: number
  ): Particle[] {
    this.setEnvironmentalParams(temperature, this.state.pressure, volume);
    return this.initializeParticles(components, temperature, this.state.pressure);
  }

  private recomputePhases(): void {
    const counts: Record<PhaseType, number> = { solid: 0, liquid: 0, gas: 0 };
    for (const p of this.state.particles) {
      counts[p.phase]++;
    }
    const present = (['solid', 'liquid', 'gas'] as PhaseType[]).filter((k) => counts[k] > 0);
    if (present.length === 0) {
      this.state.phase = this.state.temperature > 373 ? 'gas' : 'liquid';
    } else if (present.length === 1) {
      this.state.phase = present[0];
    } else {
      this.state.phase = 'mixed';
    }
  }

  triggerReaction(result: ReactionResult): void {
    const now = performance.now();
    this.state.lastReactionLabel = result.balancedEquation || result.reactionType;
    this.state.isReacting = true;

    // Update target solution color from liquid product if available
    const liquidProduct = result.products.find((p) => p.phase === 'liquid');
    if (liquidProduct?.color) {
      this.targetLiquidRGB = parseColorToRGB(liquidProduct.color);
      this.state.targetLiquidColor = rgbToHex(this.targetLiquidRGB);
      this.diffusionProgress = 1.0;
    }

    // Detect flame color from products or equation
    for (const sym of Object.keys(ELEMENT_FLAME_COLORS)) {
      if (result.balancedEquation.includes(sym)) {
        this.activeFlameColor = ELEMENT_FLAME_COLORS[sym];
        break;
      }
    }

    // Queue all visual effects and spawn immediate burst emitters
    const effects = result.visual_effects ?? [];
    let playedSound = false;

    for (const effect of effects) {
      this.addEffect(effect, now);
      this.spawnEffectBurst(effect);

      if (this.soundEnabled && !playedSound) {
        if (effect.type === 'explosion') {
          soundEngine.play('explosion', Math.min(1, effect.intensity));
          playedSound = true;
        } else if (effect.type === 'flame' || effect.type === 'heat') {
          soundEngine.play('sizzle', Math.min(1, effect.intensity * 0.85));
          playedSound = true;
        } else if (effect.type === 'gas_evolution' || effect.type === 'bubbles') {
          soundEngine.play('bubble', Math.min(1, effect.intensity * 0.8));
          playedSound = true;
        } else if (effect.type === 'precipitate' || effect.type === 'crystallization') {
          soundEngine.play('crystal', Math.min(1, effect.intensity * 0.8));
          playedSound = true;
        }
      }
    }

    if (this.soundEnabled && !playedSound) {
      soundEngine.play('clink', 0.55);
    }

    // Apply kinetic energy impulse proportional to reaction exothermicity
    const energyImpulse = Math.min(2.4, 0.45 + Math.abs(result.energy_change) / 400);
    this.sloshAmplitude = Math.min(1.0, this.sloshAmplitude + energyImpulse * 0.38);

    for (const p of this.state.particles) {
      p.vx += (Math.random() - 0.5) * energyImpulse * 1.4;
      p.vy -= Math.random() * energyImpulse * 1.2;
      p.settled = false;
    }

    // Re-color a subset of particles toward dominant product color for clear visual synthesis
    if (result.products.length > 0 && this.state.particles.length > 0) {
      const primaryProduct = result.products[0];
      const prodColor = rgbToHex(parseColorToRGB(primaryProduct.color));
      for (let i = 0; i < this.state.particles.length; i++) {
        if (i % 2 === 0) {
          this.state.particles[i].color = prodColor;
          this.state.particles[i].phase = primaryProduct.phase;
          this.state.particles[i].type = primaryProduct.phase;
          this.state.particles[i].label = primaryProduct.formula;
        }
      }
      this.recomputePhases();
    }

    this.emit();
  }

  addEffect(effect: VisualEffect, now = performance.now()): void {
    this.state.effects.push({
      ...effect,
      duration: Math.max(800, effect.duration || 3500),
      startTime: now,
    });
    this.spawnEffectBurst(effect);
  }

  private spawnEffectBurst(effect: VisualEffect): void {
    const intensity = Math.max(0.25, Math.min(2.0, effect.intensity || 1));
    const effectColor = effect.color
      ? rgbToHex(parseColorToRGB(effect.color))
      : undefined;

    switch (effect.type) {
      case 'explosion': {
        this.shakeIntensity = Math.min(18, this.shakeIntensity + 11 * intensity);
        this.sloshAmplitude = Math.min(1.2, this.sloshAmplitude + 0.85 * intensity);
        this.shockwaves.push(
          {
            x: 0,
            y: 0.12,
            radius: 0.05,
            maxRadius: 1.45,
            life: 0,
            maxLife: 0.85,
            color: effectColor ?? '#FEF08A',
          },
          {
            x: 0,
            y: 0.12,
            radius: 0.02,
            maxRadius: 1.1,
            life: -0.1,
            maxLife: 0.72,
            color: '#FB923C',
          }
        );
        const emberCount = Math.round(45 * intensity);
        for (let i = 0; i < emberCount; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 0.8 + Math.random() * 2.4 * intensity;
          this.embers.push({
            x: (Math.random() - 0.5) * 0.25,
            y: 0.1 + (Math.random() - 0.5) * 0.25,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 0.65,
            size: 2.2 + Math.random() * 3.8,
            color: i % 3 === 0 ? '#FEF9C3' : i % 3 === 1 ? '#FB923C' : effectColor ?? '#EF4444',
            life: 0,
            maxLife: 0.75 + Math.random() * 0.95,
          });
        }
        // Billowing explosion smoke plumes
        for (let i = 0; i < 18; i++) {
          this.vapors.push({
            x: (Math.random() - 0.5) * 0.7,
            y: -0.05 + (Math.random() - 0.5) * 0.3,
            vx: (Math.random() - 0.5) * 0.35,
            vy: -(0.35 + Math.random() * 0.55),
            radius: 0.08 + Math.random() * 0.07,
            maxRadius: 0.28 + Math.random() * 0.16,
            life: 0,
            maxLife: 1.6 + Math.random() * 1.4,
            color: i % 2 === 0 ? '#94A3B8' : '#FDBA74',
          });
        }
        break;
      }
      case 'flame': {
        const flameCol = effectColor ?? this.activeFlameColor;
        this.activeFlameColor = flameCol;
        const count = Math.round(14 * intensity);
        for (let i = 0; i < count; i++) {
          this.flames.push({
            x: (Math.random() - 0.5) * 0.9,
            baseY: 0.28 + (Math.random() - 0.5) * 0.18,
            height: 0.35 + Math.random() * 0.55 * intensity,
            width: 0.12 + Math.random() * 0.16,
            phase: Math.random() * Math.PI * 2,
            speed: 7 + Math.random() * 6,
            color: flameCol,
            life: 0,
            maxLife: (effect.duration || 3200) / 1000,
          });
        }
        break;
      }
      case 'gas_evolution':
      case 'bubbles': {
        const gasCol = effectColor ?? '#E2E8F0';
        this.activeVaporColor = gasCol;
        const bubbleCount = Math.round(28 * intensity);
        for (let i = 0; i < bubbleCount; i++) {
          this.bubbles.push({
            x: (Math.random() - 0.5) * 1.4,
            y: 0.3 + Math.random() * 0.62,
            vy: -(0.35 + Math.random() * 0.65 * intensity),
            radius: 3 + Math.random() * 6.5,
            wobblePhase: Math.random() * Math.PI * 2,
            color: gasCol,
            alpha: 0.55 + Math.random() * 0.35,
          });
        }
        break;
      }
      case 'precipitate':
      case 'crystallization': {
        const shardCol = effectColor ?? '#F8FAFC';
        this.sedimentColor = parseColorToRGB(shardCol);
        const shardCount = Math.round(42 * intensity);
        for (let i = 0; i < shardCount; i++) {
          this.precipitates.push({
            x: (Math.random() - 0.5) * 1.48,
            y: -0.05 + Math.random() * 0.65,
            vx: (Math.random() - 0.5) * 0.18,
            vy: 0.14 + Math.random() * 0.32,
            size: 3.2 + Math.random() * 4.8,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() - 0.5) * 3.5,
            color: shardCol,
            settled: false,
          });
        }
        break;
      }
      case 'color_change': {
        if (effectColor) {
          this.targetLiquidRGB = parseColorToRGB(effectColor);
          this.state.targetLiquidColor = effectColor;
          this.diffusionProgress = 1.0;
        }
        break;
      }
      case 'heat':
      case 'light':
        break;
    }
  }

  stir(intensity = 1.0, screenX?: number, screenY?: number): void {
    const clamped = Math.max(0.2, Math.min(2.5, intensity));
    this.state.stirEnergy = Math.min(3.0, this.state.stirEnergy + clamped * 0.75);
    this.sloshAmplitude = Math.min(1.0, this.sloshAmplitude + clamped * 0.32);

    const geom = this.computeVesselGeometry(this.lastCanvasWidth, this.lastCanvasHeight);
    const hasCoords = screenX !== undefined && screenY !== undefined;
    const normX = hasCoords
      ? ((screenX - geom.cx) / (geom.width * 0.5))
      : 0;
    const normY = hasCoords
      ? ((screenY - geom.cy) / (geom.height * 0.5))
      : 0.3;

    if (hasCoords) {
      this.vortexTrails.push({
        x: screenX,
        y: screenY,
        life: 0,
        maxLife: 0.85,
        intensity: clamped,
      });
      if (this.vortexTrails.length > 48) {
        this.vortexTrails.shift();
      }
    }

    for (const p of this.state.particles) {
      const dx = p.x - normX;
      const dy = p.y - normY;
      const dist = Math.max(0.08, Math.hypot(dx, dy));
      const falloff = hasCoords ? Math.max(0.15, 1 - dist * 0.55) : 1.0;
      // Tangential swirl + gentle upward lift
      const tangentX = -dy / dist;
      const tangentY = dx / dist;
      p.vx += tangentX * clamped * 0.9 * falloff + (Math.random() - 0.5) * 0.15;
      p.vy += tangentY * clamped * 0.7 * falloff - 0.18 * clamped * falloff;
      p.angularVel += (Math.random() - 0.5) * 4 * clamped;
      p.settled = false;
    }

    // Disturb settled precipitate shards slightly when stirred hard
    for (const shard of this.precipitates) {
      if (shard.settled && Math.random() < 0.35 * clamped) {
        shard.settled = false;
        shard.vy = -(0.25 + Math.random() * 0.4 * clamped);
        shard.vx = (Math.random() - 0.5) * 0.7 * clamped;
      }
    }

    if (this.soundEnabled && Math.random() < 0.35) {
      soundEngine.play('drop', Math.min(0.65, clamped * 0.35));
    }
  }

  agitate(screenX: number, screenY: number, intensity = 1.0): void {
    this.stir(intensity, screenX, screenY);
  }

  applyHeatPulse(deltaK = 65): void {
    this.addEffect({
      type: 'heat',
      intensity: Math.min(1.6, 0.75 + deltaK / 120),
      color: '#FB923C',
      duration: 2800,
      label: `Thermal Pulse (+${Math.round(deltaK)} K)`,
    });
    this.sloshAmplitude = Math.min(1.0, this.sloshAmplitude + 0.35);
    for (const p of this.state.particles) {
      p.vy -= 0.45 + Math.random() * 0.45;
      p.vx += (Math.random() - 0.5) * 0.5;
      p.settled = false;
    }
    for (let i = 0; i < 12; i++) {
      this.bubbles.push({
        x: (Math.random() - 0.5) * 1.3,
        y: 0.75 + Math.random() * 0.18,
        vy: -(0.45 + Math.random() * 0.5),
        radius: 2.5 + Math.random() * 4.5,
        wobblePhase: Math.random() * Math.PI * 2,
        color: '#FDE68A',
        alpha: 0.65,
      });
    }
    if (this.soundEnabled) {
      soundEngine.play('sizzle', 0.65);
    }
    this.emit();
  }

  resetView(): void {
    this.shakeIntensity = 0;
    this.sloshAmplitude = 0;
    this.state.stirEnergy = 0;
    this.vortexTrails = [];
    this.sedimentDepth = 0;
    this.precipitates = [];
    this.flames = [];
    this.embers = [];
    this.shockwaves = [];
    this.vapors = [];
    this.state.effects = [];
    this.state.isReacting = false;
    this.emit();
  }

  clear(): void {
    this.state.particles = [];
    this.state.bonds = [];
    this.state.effects = [];
    this.state.lastReactionLabel = null;
    this.state.isReacting = false;
    this.state.stirEnergy = 0;
    this.sedimentDepth = 0;
    this.bubbles = [];
    this.vapors = [];
    this.precipitates = [];
    this.flames = [];
    this.embers = [];
    this.shockwaves = [];
    this.vortexTrails = [];
    this.shakeIntensity = 0;
    this.sloshAmplitude = 0;
    this.targetLiquidRGB = { r: 30, g: 144, b: 220 };
    this.state.targetLiquidColor = '#1E90DC';
    this.emit();
  }

  setState(newState: Partial<VisualizationState>): void {
    this.state = { ...this.state, ...newState };
    if (newState.targetLiquidColor) {
      this.targetLiquidRGB = parseColorToRGB(newState.targetLiquidColor);
    }
    this.emit();
  }

  getState(): VisualizationState {
    return this.state;
  }

  update(deltaTime: number): void {
    // Clamp dt strictly so tab switches never explode simulation
    const dt = Math.min(Math.max(deltaTime, 0), 0.05);
    if (dt <= 0) return;

    this.simTime += dt;
    const now = performance.now();

    // Smooth solution tint interpolation
    const colorBlend = 1 - Math.exp(-dt * 2.2);
    this.liquidRGB = lerpRGB(this.liquidRGB, this.targetLiquidRGB, colorBlend);
    this.state.liquidColor = rgbToHex(this.liquidRGB);
    this.diffusionProgress = Math.max(0, this.diffusionProgress - dt * 0.35);

    // Decay stir, slosh, and camera shake
    this.state.stirEnergy = Math.max(0, this.state.stirEnergy * Math.exp(-dt * 1.4));
    this.shakeIntensity = Math.max(0, this.shakeIntensity * Math.exp(-dt * 5.2));
    if (this.shakeIntensity < 0.05) this.shakeIntensity = 0;

    // Boiling turbulence when T >= 370K
    const boilingFactor = Math.max(0, Math.min(1, (this.state.temperature - 365) / 80));
    const minSlosh = boilingFactor * 0.36;
    this.sloshAmplitude = Math.max(minSlosh, this.sloshAmplitude * Math.exp(-dt * 1.25));
    this.sloshPhase += dt * (3.2 + boilingFactor * 5.5 + this.state.stirEnergy * 2.4);

    // Filter active reaction effects
    this.state.effects = this.state.effects.filter((eff) => now - eff.startTime < eff.duration);
    this.state.isReacting = this.state.effects.length > 0;

    // Continuous emission while effects are active
    const liquidTopY = 1 - this.state.liquidLevel * 1.75;
    for (const eff of this.state.effects) {
      const progress = (now - eff.startTime) / eff.duration;
      const remain = 1 - progress;
      if ((eff.type === 'gas_evolution' || eff.type === 'bubbles') && Math.random() < dt * 22 * eff.intensity * remain) {
        this.bubbles.push({
          x: (Math.random() - 0.5) * 1.42,
          y: 0.72 + Math.random() * 0.2,
          vy: -(0.38 + Math.random() * 0.55),
          radius: 2.6 + Math.random() * 5.5,
          wobblePhase: Math.random() * Math.PI * 2,
          color: eff.color ? rgbToHex(parseColorToRGB(eff.color)) : this.activeVaporColor,
          alpha: 0.65,
        });
      }
      if (eff.type === 'flame' && Math.random() < dt * 10 * eff.intensity * remain) {
        this.embers.push({
          x: (Math.random() - 0.5) * 0.75,
          y: liquidTopY - 0.05,
          vx: (Math.random() - 0.5) * 0.45,
          vy: -(0.7 + Math.random() * 0.9),
          size: 1.8 + Math.random() * 2.5,
          color: eff.color ? rgbToHex(parseColorToRGB(eff.color)) : this.activeFlameColor,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.55,
        });
      }
    }

    // Continuous boiling bubbles when hot (> 368 K) and vessel has contents
    if (boilingFactor > 0.05 && this.state.particles.length > 0 && Math.random() < dt * 26 * boilingFactor) {
      this.bubbles.push({
        x: (Math.random() - 0.5) * 1.38,
        y: 0.88,
        vy: -(0.45 + Math.random() * 0.55 * boilingFactor),
        radius: 2.4 + Math.random() * 4.2,
        wobblePhase: Math.random() * Math.PI * 2,
        color: '#E0F2FE',
        alpha: 0.55,
      });
    }

    // Cryogenic frost mist when T < 250 K
    if (this.state.temperature < 250 && Math.random() < dt * 7) {
      this.vapors.push({
        x: (Math.random() - 0.5) * 1.4,
        y: liquidTopY - 0.08,
        vx: (Math.random() - 0.5) * 0.16,
        vy: 0.08 + Math.random() * 0.12, // Cold dense mist sinks slightly
        radius: 0.07,
        maxRadius: 0.24,
        life: 0,
        maxLife: 2.2,
        color: '#BAE6FD',
      });
    }

    // Update main phase-aware particles
    const tempRatio = Math.sqrt(this.state.temperature / 298.15);
    const vesselFloorY = 0.93 - this.sedimentDepth * 0.5;
    const stir = this.state.stirEnergy;

    for (const p of this.state.particles) {
      if (p.phase !== 'solid') {
        p.trail.push({ x: p.x, y: p.y, z: p.z });
        if (p.trail.length > 6) p.trail.shift();
      } else if (p.trail.length > 0) {
        p.trail.length = 0;
      }

      const mbFactor = Math.min(2.4, Math.sqrt(this.state.temperature / Math.max(1, p.mass)) * 0.22);

      if (p.phase === 'solid') {
        // Gravity + granular settling at vessel bottom
        p.vy += 1.65 * dt;
        // Subtle vibrational lattice jitter scaling with temperature
        p.vx += (Math.random() - 0.5) * 0.22 * tempRatio * dt;
        if (stir > 0.15) {
          p.vx += Math.sin(this.simTime * 5 + p.y * 4) * stir * 0.7 * dt;
          p.vy -= stir * 0.55 * dt;
          p.settled = false;
        }
        p.vx *= Math.exp(-dt * 4.5);
        p.vy *= Math.exp(-dt * 2.8);
      } else if (p.phase === 'liquid') {
        // Cohesive Brownian + convection roll (warm rises center, cools down edges)
        const convectionForce = Math.max(0.1, (this.state.temperature - 260) / 140);
        const centerFactor = 1 - Math.min(1, Math.abs(p.x) * 1.25);
        p.vy += (-centerFactor * 0.35 + (1 - centerFactor) * 0.25) * convectionForce * dt;
        p.vx += (Math.random() - 0.5) * 1.3 * tempRatio * dt;
        p.vy += (Math.random() - 0.5) * 1.3 * tempRatio * dt;
        if (stir > 0.05) {
          p.vx += -p.y * stir * 0.9 * dt;
          p.vy += p.x * stir * 0.5 * dt;
        }
        p.vx *= Math.exp(-dt * 1.8);
        p.vy *= Math.exp(-dt * 1.8);
        p.vz *= Math.exp(-dt * 1.8);
      } else {
        // Energetic gas molecules: Maxwell-Boltzmann kinetic speed
        p.vx += (Math.random() - 0.5) * 1.8 * mbFactor * dt;
        p.vy += (Math.random() - 0.5) * 1.8 * mbFactor * dt;
        p.vz += (Math.random() - 0.5) * 1.0 * mbFactor * dt;
        const speed = Math.hypot(p.vx, p.vy);
        const targetSpeed = Math.max(0.45, mbFactor * 1.6);
        if (speed > targetSpeed * 1.8) {
          const scale = (targetSpeed * 1.8) / speed;
          p.vx *= scale;
          p.vy *= scale;
        }
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.angle += p.angularVel * dt;

      // Wall constraints inside borosilicate vessel
      const wallLimit = p.y < -0.58 ? 0.52 : 0.88;
      if (p.x > wallLimit) {
        p.x = wallLimit;
        p.vx = -Math.abs(p.vx) * (p.phase === 'gas' ? 0.94 : 0.55);
      } else if (p.x < -wallLimit) {
        p.x = -wallLimit;
        p.vx = Math.abs(p.vx) * (p.phase === 'gas' ? 0.94 : 0.55);
      }

      if (p.z > 0.85) {
        p.z = 0.85;
        p.vz = -Math.abs(p.vz) * 0.8;
      } else if (p.z < -0.85) {
        p.z = -0.85;
        p.vz = Math.abs(p.vz) * 0.8;
      }

      if (p.phase === 'liquid') {
        const minY = liquidTopY + 0.05;
        if (p.y < minY) {
          p.y = minY;
          p.vy = Math.abs(p.vy) * 0.45;
        }
        if (p.y > vesselFloorY) {
          p.y = vesselFloorY;
          p.vy = -Math.abs(p.vy) * 0.45;
        }
      } else if (p.phase === 'solid') {
        if (p.y > vesselFloorY) {
          p.y = vesselFloorY - Math.random() * 0.02;
          p.vy = -Math.abs(p.vy) * 0.12;
          p.vx *= 0.6;
          p.settled = Math.abs(p.vy) < 0.08;
        }
        if (p.y < liquidTopY) {
          p.y = liquidTopY;
          p.vy = Math.abs(p.vy) * 0.25;
        }
      } else {
        // Gas moves freely between top neck and bottom
        if (p.y < -0.92) {
          p.y = -0.92;
          p.vy = Math.abs(p.vy) * 0.92;
        } else if (p.y > vesselFloorY) {
          p.y = vesselFloorY;
          p.vy = -Math.abs(p.vy) * 0.92;
        }
      }
    }

    // Lightweight intermolecular proximity bonds (capped for 60fps smoothness)
    this.state.bonds = [];
    const maxBondChecks = Math.min(this.state.particles.length, 64);
    for (let i = 0; i < maxBondChecks; i++) {
      const p1 = this.state.particles[i];
      if (p1.phase === 'gas') continue;
      for (let j = i + 1; j < maxBondChecks; j++) {
        const p2 = this.state.particles[j];
        if (p2.phase === 'gas') continue;
        const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
        if (d < 0.16) {
          this.state.bonds.push({
            particle1: i,
            particle2: j,
            strength: 1 - d / 0.16,
          });
        }
      }
    }

    // Update rising bubbles -> pop at meniscus into vapor plumes
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.y += b.vy * dt;
      b.x += Math.sin(this.simTime * 6 + b.wobblePhase) * 0.09 * dt;
      if (b.y <= liquidTopY + 0.02) {
        // Pop into subtle vapor puff
        if (this.vapors.length < 70) {
          this.vapors.push({
            x: b.x,
            y: liquidTopY - 0.03,
            vx: (Math.random() - 0.5) * 0.22,
            vy: -(0.28 + Math.random() * 0.32),
            radius: 0.04,
            maxRadius: 0.22 + Math.random() * 0.1,
            life: 0,
            maxLife: 1.4 + Math.random() * 0.9,
            color: b.color,
          });
        }
        this.bubbles.splice(i, 1);
      }
    }
    if (this.bubbles.length > 120) {
      this.bubbles.splice(0, this.bubbles.length - 120);
    }

    // Update rising vapor plumes
    for (let i = this.vapors.length - 1; i >= 0; i--) {
      const v = this.vapors[i];
      v.life += dt;
      if (v.life >= v.maxLife) {
        this.vapors.splice(i, 1);
        continue;
      }
      const p = v.life / v.maxLife;
      v.x += (v.vx + Math.sin(this.simTime * 2 + i) * 0.08) * dt;
      v.y += v.vy * dt;
      v.radius = v.radius + (v.maxRadius - v.radius) * Math.min(1, dt * 2.5);
      if (p > 0.85) v.vy *= 0.96;
    }

    // Update precipitate crystalline shards -> accumulate sediment bed
    let settledCount = 0;
    for (const shard of this.precipitates) {
      if (shard.settled) {
        settledCount++;
        continue;
      }
      shard.vy += 0.35 * dt;
      shard.x += (shard.vx + Math.sin(this.simTime * 3 + shard.angle) * 0.05) * dt;
      shard.y += shard.vy * dt;
      shard.angle += shard.spin * dt;
      if (shard.x > 0.85) shard.x = 0.85;
      if (shard.x < -0.85) shard.x = -0.85;
      if (shard.y >= 0.93 - this.sedimentDepth * 0.35) {
        shard.y = 0.93 - Math.random() * Math.max(0.03, this.sedimentDepth * 0.5);
        shard.settled = true;
        settledCount++;
      }
    }
    const targetSediment = Math.min(0.24, settledCount * 0.0045);
    this.sedimentDepth += (targetSediment - this.sedimentDepth) * Math.min(1, dt * 2.5);
    if (this.precipitates.length > 160) {
      this.precipitates.splice(0, this.precipitates.length - 160);
    }

    // Update flame tongues
    for (let i = this.flames.length - 1; i >= 0; i--) {
      const f = this.flames[i];
      f.life += dt;
      if (f.life >= f.maxLife) {
        this.flames.splice(i, 1);
      }
    }

    // Update ember sparks
    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.life += dt;
      if (e.life >= e.maxLife) {
        this.embers.splice(i, 1);
        continue;
      }
      e.vy += 1.4 * dt; // Gravity
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vx *= Math.exp(-dt * 1.4);
    }

    // Update shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.shockwaves.splice(i, 1);
        continue;
      }
      if (s.life > 0) {
        const progress = s.life / s.maxLife;
        s.radius = s.maxRadius * (1 - Math.pow(1 - progress, 2.4));
      }
    }

    // Update stir vortex trails
    for (let i = this.vortexTrails.length - 1; i >= 0; i--) {
      const vt = this.vortexTrails[i];
      vt.life += dt;
      if (vt.life >= vt.maxLife) {
        this.vortexTrails.splice(i, 1);
      }
    }
  }

  private computeVesselGeometry(width: number, height: number): VesselGeometry {
    const vesselWidth = Math.min(width * 0.52, height * 0.64, 340);
    const vesselHeight = Math.min(height * 0.64, 360);
    const cx = width * 0.5;
    const cy = height * 0.5 + 10;
    const left = cx - vesselWidth * 0.5;
    const right = cx + vesselWidth * 0.5;
    const top = cy - vesselHeight * 0.5;
    const bottom = cy + vesselHeight * 0.5;
    const neckWidth = vesselWidth * 0.54;

    return {
      cx,
      cy,
      left,
      right,
      top,
      bottom,
      width: vesselWidth,
      height: vesselHeight,
      neckLeft: cx - neckWidth * 0.5,
      neckRight: cx + neckWidth * 0.5,
      neckTop: top - Math.min(34, height * 0.075),
      cornerRadius: Math.min(46, vesselWidth * 0.16),
    };
  }

  private traceVesselPath(ctx: CanvasRenderingContext2D, g: VesselGeometry): void {
    const shoulderY = g.top + g.height * 0.12;
    ctx.beginPath();
    ctx.moveTo(g.neckLeft, g.neckTop);
    ctx.lineTo(g.neckLeft, g.top);
    ctx.quadraticCurveTo(g.neckLeft, shoulderY, g.left, shoulderY + 14);
    ctx.lineTo(g.left, g.bottom - g.cornerRadius);
    ctx.quadraticCurveTo(g.left, g.bottom, g.left + g.cornerRadius, g.bottom);
    ctx.lineTo(g.right - g.cornerRadius, g.bottom);
    ctx.quadraticCurveTo(g.right, g.bottom, g.right, g.bottom - g.cornerRadius);
    ctx.lineTo(g.right, shoulderY + 14);
    ctx.quadraticCurveTo(g.neckRight, shoulderY, g.neckRight, g.top);
    ctx.lineTo(g.neckRight, g.neckTop);
    ctx.closePath();
  }

  render(ctxOrTime: CanvasRenderingContext2D | number, width?: number, height?: number): void {
    let ctx: CanvasRenderingContext2D;
    let w: number;
    let h: number;

    if (typeof ctxOrTime === 'number') {
      if (!this.ctx || !this.canvas) return;
      ctx = this.ctx;
      w = this.canvas.width;
      h = this.canvas.height;
    } else {
      ctx = ctxOrTime;
      w = width ?? ctx.canvas.width;
      h = height ?? ctx.canvas.height;
    }

    if (w <= 0 || h <= 0) return;
    this.lastCanvasWidth = w;
    this.lastCanvasHeight = h;

    const geom = this.computeVesselGeometry(w, h);
    const now = performance.now();

    ctx.save();

    // 1. Deep scientific laboratory background + subtle telemetry grid
    this.renderLabBackdrop(ctx, w, h, geom);

    // Apply vessel camera shake impulse for explosions
    if (this.shakeIntensity > 0.1) {
      const sx = (Math.random() - 0.5) * this.shakeIntensity;
      const sy = (Math.random() - 0.5) * this.shakeIntensity;
      ctx.translate(sx, sy);
    }

    // 2. Thermal induction hotplate / cryo Peltier base beneath vessel
    this.renderThermalPlate(ctx, geom);

    // 3. Back borosilicate glass wall tint
    ctx.save();
    this.traceVesselPath(ctx, geom);
    const glassBackGrad = ctx.createLinearGradient(geom.left, geom.top, geom.right, geom.bottom);
    glassBackGrad.addColorStop(0, 'rgba(148, 197, 255, 0.08)');
    glassBackGrad.addColorStop(0.5, 'rgba(15, 23, 42, 0.42)');
    glassBackGrad.addColorStop(1, 'rgba(148, 197, 255, 0.1)');
    ctx.fillStyle = glassBackGrad;
    ctx.fill();
    ctx.restore();

    // 4. Clipped vessel interior: liquid volume, sediment, particles, bubbles, flames
    ctx.save();
    this.traceVesselPath(ctx, geom);
    ctx.clip();

    const liquidTopScreenY = geom.bottom - geom.height * this.state.liquidLevel;

    // 4a. Liquid medium & animated sloshing meniscus
    this.renderLiquidVolume(ctx, geom, liquidTopScreenY);

    // 4b. Layered crystalline precipitate sediment bed at floor
    if (this.sedimentDepth > 0.005) {
      this.renderSedimentBed(ctx, geom);
    }

    // 4c. Thermal refraction shimmer inside vessel
    this.renderThermalShimmer(ctx, geom, now);

    // 4d. Intermolecular bonds & phase-aware particles
    this.renderParticlesAndBonds(ctx, geom);

    // 4e. Precipitate shards drifting down
    this.renderPrecipitateShards(ctx, geom);

    // 4f. Buoyant gas bubbles with specular highlights
    this.renderBubbles(ctx, geom);

    // 4g. Rising colored vapor plumes inside neck/chamber
    this.renderVapors(ctx, geom);

    // 4h. Volumetric additive flame tongues
    this.renderFlames(ctx, geom);

    // 4i. Stir vortex ribbons inside vessel
    this.renderVortexTrails(ctx);

    ctx.restore(); // End vessel clip

    // 5. Rising vapors escaping into fume hood above neck
    this.renderEscapingVapors(ctx, geom);

    // 6. Front borosilicate glassware specular reflections, graduations, and neck lip
    this.renderGlasswareForeground(ctx, geom);

    // 7. Full-frame volumetric reaction overlays (light bloom, explosion shockwaves & embers)
    this.renderVolumetricOverlays(ctx, geom, w, h, now);

    ctx.restore();
  }

  private renderLabBackdrop(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    geom: VesselGeometry
  ): void {
    const bgGrad = ctx.createRadialGradient(
      geom.cx,
      geom.cy - 20,
      20,
      geom.cx,
      geom.cy,
      Math.max(w, h) * 0.78
    );
    bgGrad.addColorStop(0, '#0F1B33');
    bgGrad.addColorStop(0.55, '#091020');
    bgGrad.addColorStop(1, '#050811');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle scientific grid
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.045)';
    ctx.lineWidth = 1;
    const step = 36;
    for (let x = geom.cx % step; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = geom.cy % step; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    ctx.restore();

    // Overhead fume hood extraction canopy glow
    const hoodWidth = geom.width * 1.15;
    const hoodX = geom.cx - hoodWidth * 0.5;
    const hoodGrad = ctx.createLinearGradient(0, 0, 0, Math.max(42, geom.neckTop));
    hoodGrad.addColorStop(0, 'rgba(34, 211, 238, 0.16)');
    hoodGrad.addColorStop(0.5, 'rgba(34, 211, 238, 0.04)');
    hoodGrad.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = hoodGrad;
    ctx.fillRect(hoodX, 0, hoodWidth, Math.max(42, geom.neckTop));

    // Fume hood extractor bar
    ctx.fillStyle = 'rgba(30, 41, 59, 0.9)';
    ctx.fillRect(hoodX + 18, 0, hoodWidth - 36, 6);
    ctx.fillStyle = 'rgba(34, 211, 238, 0.65)';
    ctx.fillRect(geom.cx - 48, 5, 96, 2);

    // Lab bench horizon shelf
    const benchY = geom.bottom + 26;
    const benchGrad = ctx.createLinearGradient(0, benchY, 0, h);
    benchGrad.addColorStop(0, '#131D31');
    benchGrad.addColorStop(0.18, '#0C1322');
    benchGrad.addColorStop(1, '#060A14');
    ctx.fillStyle = benchGrad;
    ctx.fillRect(0, benchY, w, Math.max(0, h - benchY));

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, benchY);
    ctx.lineTo(w, benchY);
    ctx.stroke();
  }

  private renderThermalPlate(ctx: CanvasRenderingContext2D, geom: VesselGeometry): void {
    const plateW = geom.width * 1.06;
    const plateH = 26;
    const plateX = geom.cx - plateW * 0.5;
    const plateY = geom.bottom + 2;

    const heatLevel = Math.max(0, Math.min(1, (this.state.temperature - 330) / 420));
    const cryoLevel = Math.max(0, Math.min(1, (250 - this.state.temperature) / 140));

    // Ambient radiant glow under vessel
    if (heatLevel > 0.02) {
      const pulse = 0.88 + Math.sin(this.simTime * 5.2) * 0.12;
      const glow = ctx.createRadialGradient(
        geom.cx,
        plateY + 4,
        8,
        geom.cx,
        plateY - 12,
        plateW * 0.72
      );
      glow.addColorStop(0, `rgba(255, 130, 35, ${(0.62 * heatLevel * pulse).toFixed(3)})`);
      glow.addColorStop(0.45, `rgba(239, 68, 68, ${(0.28 * heatLevel * pulse).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(plateX - 40, plateY - 90, plateW + 80, 125);
    } else if (cryoLevel > 0.02) {
      const glow = ctx.createRadialGradient(
        geom.cx,
        plateY + 4,
        10,
        geom.cx,
        plateY - 10,
        plateW * 0.7
      );
      glow.addColorStop(0, `rgba(125, 211, 252, ${(0.5 * cryoLevel).toFixed(3)})`);
      glow.addColorStop(0.5, `rgba(56, 189, 248, ${(0.2 * cryoLevel).toFixed(3)})`);
      glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(plateX - 40, plateY - 85, plateW + 80, 120);
    }

    // Machined induction plate chassis
    const chassisGrad = ctx.createLinearGradient(plateX, plateY, plateX + plateW, plateY + plateH);
    chassisGrad.addColorStop(0, '#1E293B');
    chassisGrad.addColorStop(0.5, '#334155');
    chassisGrad.addColorStop(1, '#1E293B');
    ctx.fillStyle = chassisGrad;
    ctx.beginPath();
    ctx.roundRect(plateX, plateY, plateW, plateH, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Glowing induction coil strip across top ceramic surface
    const coilColor =
      heatLevel > 0.02
        ? `rgba(255, ${Math.round(145 - heatLevel * 75)}, 30, ${(0.35 + heatLevel * 0.65).toFixed(3)})`
        : cryoLevel > 0.02
          ? `rgba(125, 211, 252, ${(0.35 + cryoLevel * 0.6).toFixed(3)})`
          : 'rgba(34, 211, 238, 0.25)';

    ctx.fillStyle = coilColor;
    ctx.beginPath();
    ctx.roundRect(plateX + 18, plateY + 3, plateW - 36, 4, 2);
    ctx.fill();

    // Magnetic stirrer LED indicator
    const stirGlow = this.state.stirEnergy > 0.1;
    ctx.fillStyle = stirGlow ? '#22D3EE' : '#475569';
    ctx.beginPath();
    ctx.arc(plateX + 16, plateY + plateH * 0.58, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = heatLevel > 0.02 ? '#F97316' : cryoLevel > 0.02 ? '#38BDF8' : '#10B981';
    ctx.beginPath();
    ctx.arc(plateX + plateW - 16, plateY + plateH * 0.58, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  private renderLiquidVolume(
    ctx: CanvasRenderingContext2D,
    geom: VesselGeometry,
    liquidTopY: number
  ): void {
    const hasParticles = this.state.particles.length > 0;
    const baseAlpha = hasParticles ? 0.44 : 0.18;
    const waveAmp = 3.5 + this.sloshAmplitude * 15;
    const segments = 32;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(geom.left - 4, geom.bottom + 4);
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const x = geom.left + t * geom.width;
      const meniscusCurve = Math.pow((t - 0.5) * 2, 4) * -5; // Concave capillary edge
      const wave =
        Math.sin(t * Math.PI * 2.2 + this.sloshPhase) * waveAmp * 0.65 +
        Math.sin(t * Math.PI * 4.5 - this.sloshPhase * 1.4) * waveAmp * 0.35;
      ctx.lineTo(x, liquidTopY + meniscusCurve + wave);
    }
    ctx.lineTo(geom.right + 4, geom.bottom + 4);
    ctx.closePath();

    const bodyGrad = ctx.createLinearGradient(0, liquidTopY - 12, 0, geom.bottom);
    bodyGrad.addColorStop(0, rgba(this.liquidRGB, baseAlpha * 0.85));
    bodyGrad.addColorStop(0.5, rgba(this.liquidRGB, baseAlpha));
    bodyGrad.addColorStop(1, rgba(lerpRGB(this.liquidRGB, { r: 8, g: 16, b: 32 }, 0.35), baseAlpha * 1.25));
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    // Swirling diffusion ribbons during color change or stirring
    if (this.diffusionProgress > 0.02 || this.state.stirEnergy > 0.1) {
      const ribbonStrength = Math.max(this.diffusionProgress, Math.min(0.65, this.state.stirEnergy * 0.35));
      for (let r = 0; r < 3; r++) {
        ctx.strokeStyle = rgba(this.targetLiquidRGB, ribbonStrength * 0.55);
        ctx.lineWidth = 8 - r * 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let s = 0; s <= 18; s++) {
          const u = s / 18;
          const rx = geom.left + geom.width * (0.12 + u * 0.76);
          const ry =
            liquidTopY +
            (geom.bottom - liquidTopY) * (0.25 + r * 0.24) +
            Math.sin(u * Math.PI * 3 + this.simTime * (3 + r) + r) * 14;
          if (s === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.stroke();
      }
    }

    // Specular meniscus surface highlight
    ctx.strokeStyle = rgba(lerpRGB(this.liquidRGB, { r: 255, g: 255, b: 255 }, 0.7), 0.72);
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const x = geom.left + t * geom.width;
      const meniscusCurve = Math.pow((t - 0.5) * 2, 4) * -5;
      const wave =
        Math.sin(t * Math.PI * 2.2 + this.sloshPhase) * waveAmp * 0.65 +
        Math.sin(t * Math.PI * 4.5 - this.sloshPhase * 1.4) * waveAmp * 0.35;
      if (i === 0) ctx.moveTo(x, liquidTopY + meniscusCurve + wave);
      else ctx.lineTo(x, liquidTopY + meniscusCurve + wave);
    }
    ctx.stroke();

    ctx.restore();
  }

  private renderSedimentBed(ctx: CanvasRenderingContext2D, geom: VesselGeometry): void {
    const bedHeight = this.sedimentDepth * geom.height * 0.45;
    const topY = geom.bottom - bedHeight;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(geom.left, geom.bottom + 2);
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const x = geom.left + t * geom.width;
      const mound = Math.sin(t * Math.PI) * bedHeight * 0.42 + Math.sin(t * 17) * 2.5;
      ctx.lineTo(x, topY - mound);
    }
    ctx.lineTo(geom.right, geom.bottom + 2);
    ctx.closePath();

    const sedGrad = ctx.createLinearGradient(0, topY - bedHeight * 0.5, 0, geom.bottom);
    sedGrad.addColorStop(0, rgba(this.sedimentColor, 0.88));
    sedGrad.addColorStop(1, rgba(lerpRGB(this.sedimentColor, { r: 30, g: 41, b: 59 }, 0.45), 0.96));
    ctx.fillStyle = sedGrad;
    ctx.fill();
    ctx.restore();
  }

  private renderThermalShimmer(
    ctx: CanvasRenderingContext2D,
    geom: VesselGeometry,
    now: number
  ): void {
    const heatEffect = this.state.effects.find((e) => e.type === 'heat');
    const heatRatio = Math.max(
      Math.max(0, Math.min(1, (this.state.temperature - 355) / 300)),
      heatEffect ? Math.max(0, 1 - (now - heatEffect.startTime) / heatEffect.duration) * heatEffect.intensity : 0
    );
    if (heatRatio < 0.04) return;

    ctx.save();
    const aura = ctx.createLinearGradient(0, geom.bottom, 0, geom.top);
    aura.addColorStop(0, `rgba(251, 146, 60, ${(0.34 * heatRatio).toFixed(3)})`);
    aura.addColorStop(0.55, `rgba(249, 115, 22, ${(0.12 * heatRatio).toFixed(3)})`);
    aura.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = aura;
    ctx.fillRect(geom.left, geom.top, geom.width, geom.height);

    // Rising refraction wave lines
    ctx.strokeStyle = `rgba(253, 186, 116, ${(0.28 * heatRatio).toFixed(3)})`;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 6; i++) {
      const baseX = geom.left + ((i + 0.5) / 6) * geom.width;
      ctx.beginPath();
      for (let y = geom.bottom - 12; y > geom.top + 16; y -= 12) {
        const wobble = Math.sin(y * 0.065 + this.simTime * 7 + i * 1.4) * 7 * heatRatio;
        if (y === geom.bottom - 12) ctx.moveTo(baseX + wobble, y);
        else ctx.lineTo(baseX + wobble, y);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderParticlesAndBonds(ctx: CanvasRenderingContext2D, geom: VesselGeometry): void {
    const toScreen = (p: { x: number; y: number }) => ({
      x: geom.cx + p.x * geom.width * 0.48,
      y: geom.cy + p.y * geom.height * 0.48,
    });

    // Intermolecular proximity lines
    if (this.state.bonds.length > 0) {
      ctx.save();
      ctx.lineWidth = 1;
      for (const bond of this.state.bonds) {
        const p1 = this.state.particles[bond.particle1];
        const p2 = this.state.particles[bond.particle2];
        if (!p1 || !p2) continue;
        const s1 = toScreen(p1);
        const s2 = toScreen(p2);
        ctx.strokeStyle = `rgba(148, 210, 255, ${(bond.strength * 0.24).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(s1.x, s1.y);
        ctx.lineTo(s2.x, s2.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Sort back-to-front by z depth
    const sorted = [...this.state.particles].sort((a, b) => a.z - b.z);

    for (const p of sorted) {
      const pos = toScreen(p);
      const depthScale = 0.8 + (p.z + 1) * 0.22;
      const radius = p.size * depthScale;
      const rgb = parseColorToRGB(p.color);

      // Motion trails for gas and excited liquid molecules
      if (p.trail.length > 1) {
        ctx.strokeStyle = rgba(rgb, p.phase === 'gas' ? 0.32 : 0.16);
        ctx.lineWidth = Math.max(1.2, radius * 0.42);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let i = 0; i < p.trail.length; i++) {
          const tp = toScreen(p.trail[i]);
          if (i === 0) ctx.moveTo(tp.x, tp.y);
          else ctx.lineTo(tp.x, tp.y);
        }
        ctx.lineTo(pos.x, pos.y);
        ctx.stroke();
      }

      if (p.phase === 'solid') {
        // Faceted crystalline granule polygon
        ctx.save();
        ctx.translate(pos.x, pos.y);
        ctx.rotate(p.angle);
        ctx.beginPath();
        const sides = 6;
        for (let s = 0; s < sides; s++) {
          const a = (s / sides) * Math.PI * 2;
          const r = radius * (s % 2 === 0 ? 1.08 : 0.84);
          if (s === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        const crystGrad = ctx.createLinearGradient(-radius, -radius, radius, radius);
        crystGrad.addColorStop(0, rgba(lerpRGB(rgb, { r: 255, g: 255, b: 255 }, 0.55), 0.96));
        crystGrad.addColorStop(0.5, rgba(rgb, 0.94));
        crystGrad.addColorStop(1, rgba(lerpRGB(rgb, { r: 15, g: 23, b: 42 }, 0.5), 0.95));
        ctx.fillStyle = crystGrad;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.restore();
      } else {
        // Soft ambient halo for gases
        if (p.phase === 'gas') {
          const halo = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, radius * 2.3);
          halo.addColorStop(0, rgba(rgb, 0.42));
          halo.addColorStop(1, rgba(rgb, 0));
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(pos.x, pos.y, radius * 2.3, 0, Math.PI * 2);
          ctx.fill();
        }

        // Specular 3D-shaded sphere
        const sphereGrad = ctx.createRadialGradient(
          pos.x - radius * 0.32,
          pos.y - radius * 0.32,
          radius * 0.08,
          pos.x,
          pos.y,
          radius
        );
        sphereGrad.addColorStop(0, rgba(lerpRGB(rgb, { r: 255, g: 255, b: 255 }, 0.72), 0.96));
        sphereGrad.addColorStop(0.48, rgba(rgb, 0.92));
        sphereGrad.addColorStop(1, rgba(lerpRGB(rgb, { r: 12, g: 18, b: 36 }, 0.55), 0.9));
        ctx.fillStyle = sphereGrad;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (radius >= 6.8 && p.element) {
        ctx.fillStyle = '#0F172A';
        ctx.font = `700 ${Math.round(radius * 0.9)}px Inter, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.element, pos.x, pos.y + 0.5);
      }
    }
  }

  private renderPrecipitateShards(ctx: CanvasRenderingContext2D, geom: VesselGeometry): void {
    for (const s of this.precipitates) {
      const x = geom.cx + s.x * geom.width * 0.47;
      const y = geom.cy + s.y * geom.height * 0.48;
      const rgb = parseColorToRGB(s.color);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(s.angle);
      ctx.fillStyle = rgba(rgb, s.settled ? 0.95 : 0.85);
      ctx.beginPath();
      ctx.moveTo(0, -s.size);
      ctx.lineTo(s.size * 0.65, 0);
      ctx.lineTo(0, s.size);
      ctx.lineTo(-s.size * 0.65, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 0.75;
      ctx.stroke();
      ctx.restore();
    }
  }

  private renderBubbles(ctx: CanvasRenderingContext2D, geom: VesselGeometry): void {
    for (const b of this.bubbles) {
      const x = geom.cx + b.x * geom.width * 0.47;
      const y = geom.cy + b.y * geom.height * 0.48;
      const rgb = parseColorToRGB(b.color);

      const grad = ctx.createRadialGradient(
        x - b.radius * 0.3,
        y - b.radius * 0.3,
        b.radius * 0.1,
        x,
        y,
        b.radius
      );
      grad.addColorStop(0, `rgba(255, 255, 255, ${(b.alpha * 0.9).toFixed(3)})`);
      grad.addColorStop(0.45, rgba(rgb, b.alpha * 0.32));
      grad.addColorStop(1, rgba(rgb, b.alpha * 0.7));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, b.radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = rgba(lerpRGB(rgb, { r: 255, g: 255, b: 255 }, 0.6), b.alpha * 0.75);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }

  private renderVapors(ctx: CanvasRenderingContext2D, geom: VesselGeometry): void {
    for (const v of this.vapors) {
      const x = geom.cx + v.x * geom.width * 0.46;
      const y = geom.cy + v.y * geom.height * 0.48;
      const r = v.radius * geom.width * 0.5;
      const lifeProgress = v.life / v.maxLife;
      const alpha = Math.sin(lifeProgress * Math.PI) * 0.42;
      const rgb = parseColorToRGB(v.color);

      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, rgba(rgb, alpha));
      grad.addColorStop(0.55, rgba(rgb, alpha * 0.45));
      grad.addColorStop(1, rgba(rgb, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderEscapingVapors(ctx: CanvasRenderingContext2D, geom: VesselGeometry): void {
    for (const v of this.vapors) {
      if (v.y > -0.7) continue;
      const x = geom.cx + v.x * geom.width * 0.35;
      const y = geom.cy + v.y * geom.height * 0.55;
      const r = v.radius * geom.width * 0.58;
      const lifeProgress = v.life / v.maxLife;
      const alpha = Math.sin(lifeProgress * Math.PI) * 0.34;
      const rgb = parseColorToRGB(v.color);
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, rgba(rgb, alpha));
      grad.addColorStop(1, rgba(rgb, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private renderFlames(ctx: CanvasRenderingContext2D, geom: VesselGeometry): void {
    if (this.flames.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const f of this.flames) {
      const progress = f.life / f.maxLife;
      const fade = progress < 0.12 ? progress / 0.12 : Math.max(0, 1 - (progress - 0.12) / 0.88);
      const flicker = 0.85 + Math.sin(this.simTime * f.speed + f.phase) * 0.22;
      const sway = Math.sin(this.simTime * (f.speed * 0.7) + f.phase) * 14;

      const bx = geom.cx + f.x * geom.width * 0.42;
      const by = geom.cy + f.baseY * geom.height * 0.48;
      const fh = f.height * geom.height * 0.58 * flicker;
      const fw = f.width * geom.width * 0.48;
      const rgb = parseColorToRGB(f.color);

      const grad = ctx.createLinearGradient(bx, by, bx + sway, by - fh);
      grad.addColorStop(0, `rgba(255, 255, 245, ${(0.9 * fade).toFixed(3)})`);
      grad.addColorStop(0.32, rgba(lerpRGB(rgb, { r: 255, g: 245, b: 180 }, 0.35), 0.78 * fade));
      grad.addColorStop(0.75, rgba(rgb, 0.48 * fade));
      grad.addColorStop(1, rgba(rgb, 0));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx - fw * 0.5, by);
      ctx.quadraticCurveTo(bx - fw * 0.65, by - fh * 0.45, bx + sway, by - fh);
      ctx.quadraticCurveTo(bx + fw * 0.65, by - fh * 0.45, bx + fw * 0.5, by);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  private renderVortexTrails(ctx: CanvasRenderingContext2D): void {
    if (this.vortexTrails.length === 0) return;

    ctx.save();
    for (const vt of this.vortexTrails) {
      const p = vt.life / vt.maxLife;
      const alpha = (1 - p) * 0.55;
      const r = 8 + p * 44 * Math.min(1.4, vt.intensity);

      ctx.strokeStyle = `rgba(103, 232, 249, ${alpha.toFixed(3)})`;
      ctx.lineWidth = Math.max(1, (1 - p) * 2.5);
      ctx.beginPath();
      ctx.arc(vt.x, vt.y, r, this.simTime * 4, this.simTime * 4 + Math.PI * 1.45);
      ctx.stroke();
    }
    ctx.restore();
  }

  private renderGlasswareForeground(ctx: CanvasRenderingContext2D, geom: VesselGeometry): void {
    ctx.save();

    // Volumetric graduated markings along right side
    const tickCount = 5;
    const maxML = Math.round(this.state.volume * 1000);
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.38)';
    ctx.fillStyle = 'rgba(203, 213, 225, 0.46)';
    ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (let i = 1; i <= tickCount; i++) {
      const frac = i / (tickCount + 1);
      const y = geom.bottom - frac * geom.height * 0.8;
      const tickLen = i % 2 === 0 ? 15 : 9;
      ctx.beginPath();
      ctx.moveTo(geom.right - 6, y);
      ctx.lineTo(geom.right - 6 - tickLen, y);
      ctx.stroke();
      if (i % 2 === 0 || i === tickCount) {
        const ml = Math.round(frac * maxML);
        ctx.fillText(`${ml} mL`, geom.right - 25, y);
      }
    }

    // Crisp left vertical specular reflection ribbon
    const leftHighlight = ctx.createLinearGradient(geom.left + 8, 0, geom.left + 30, 0);
    leftHighlight.addColorStop(0, 'rgba(255, 255, 255, 0.24)');
    leftHighlight.addColorStop(0.5, 'rgba(224, 242, 254, 0.08)');
    leftHighlight.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = leftHighlight;
    ctx.beginPath();
    ctx.roundRect(
      geom.left + 10,
      geom.top + geom.height * 0.2,
      18,
      geom.height * 0.64,
      8
    );
    ctx.fill();

    // Thin right Fresnel rim sheen
    const rightHighlight = ctx.createLinearGradient(geom.right - 16, 0, geom.right - 4, 0);
    rightHighlight.addColorStop(0, 'rgba(255, 255, 255, 0)');
    rightHighlight.addColorStop(1, 'rgba(186, 230, 253, 0.22)');
    ctx.fillStyle = rightHighlight;
    ctx.beginPath();
    ctx.roundRect(
      geom.right - 16,
      geom.top + geom.height * 0.22,
      10,
      geom.height * 0.62,
      5
    );
    ctx.fill();

    // Borosilicate vessel outline
    this.traceVesselPath(ctx, geom);
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.48)';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Beveled glass neck lip ellipse
    const lipWidth = geom.neckRight - geom.neckLeft + 12;
    ctx.fillStyle = 'rgba(186, 230, 253, 0.16)';
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.62)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(geom.cx, geom.neckTop, lipWidth * 0.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  private renderVolumetricOverlays(
    ctx: CanvasRenderingContext2D,
    geom: VesselGeometry,
    w: number,
    h: number,
    now: number
  ): void {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Chemiluminescence / Light bloom effects
    for (const eff of this.state.effects) {
      if (eff.type !== 'light' && eff.type !== 'explosion') continue;
      const elapsed = now - eff.startTime;
      const progress = Math.min(1, elapsed / eff.duration);
      const fade = eff.type === 'explosion' ? Math.pow(1 - progress, 2) : Math.sin(progress * Math.PI);
      const rgb = parseColorToRGB(eff.color ?? (eff.type === 'explosion' ? '#FDE047' : '#38BDF8'));
      const maxR = Math.max(w, h) * (eff.type === 'explosion' ? 0.62 : 0.48);

      const bloom = ctx.createRadialGradient(geom.cx, geom.cy, 4, geom.cx, geom.cy, maxR);
      bloom.addColorStop(0, `rgba(255, 255, 255, ${(0.75 * fade * Math.min(1.3, eff.intensity)).toFixed(3)})`);
      bloom.addColorStop(0.28, rgba(rgb, 0.48 * fade * Math.min(1.2, eff.intensity)));
      bloom.addColorStop(1, rgba(rgb, 0));
      ctx.fillStyle = bloom;
      ctx.fillRect(0, 0, w, h);

      // Volumetric rays for chemiluminescence/light
      if (eff.type === 'light') {
        for (let r = 0; r < 10; r++) {
          const angle = (r / 10) * Math.PI * 2 + this.simTime * 0.45;
          const rayLen = geom.width * (0.95 + Math.sin(this.simTime * 3 + r) * 0.18);
          ctx.fillStyle = rgba(rgb, 0.16 * fade);
          ctx.beginPath();
          ctx.moveTo(geom.cx, geom.cy);
          ctx.arc(geom.cx, geom.cy, rayLen, angle - 0.08, angle + 0.08);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Shockwave rings
    for (const s of this.shockwaves) {
      if (s.life < 0) continue;
      const p = s.life / s.maxLife;
      const alpha = Math.max(0, 1 - p) * 0.85;
      const r = s.radius * geom.width * 0.9;
      const sx = geom.cx + s.x * geom.width * 0.4;
      const sy = geom.cy + s.y * geom.height * 0.4;
      ctx.strokeStyle = rgba(parseColorToRGB(s.color), alpha);
      ctx.lineWidth = Math.max(1.5, (1 - p) * 7);
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Glowing ember sparks
    for (const e of this.embers) {
      const p = e.life / e.maxLife;
      const alpha = Math.max(0, 1 - p);
      const ex = geom.cx + e.x * geom.width * 0.48;
      const ey = geom.cy + e.y * geom.height * 0.48;
      const rgb = parseColorToRGB(e.color);

      ctx.strokeStyle = rgba(rgb, alpha * 0.8);
      ctx.lineWidth = Math.max(1.2, e.size * (1 - p * 0.5));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(ex, ey);
      ctx.lineTo(ex - e.vx * 11, ey - e.vy * 11);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.9).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(ex, ey, Math.max(1, e.size * 0.5 * (1 - p * 0.4)), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Legacy animation loop helpers kept for backwards compatibility
  startAnimation(updateCallback?: () => void): void {
    this.stopAnimation();
    let lastTime = performance.now();

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      this.update(dt);
      if (this.ctx && this.canvas) {
        this.render(this.ctx, this.canvas.width, this.canvas.height);
      }
      if (updateCallback) updateCallback();

      this.animationId = requestAnimationFrame(animate);
    };

    this.animationId = requestAnimationFrame(animate);
  }

  stopAnimation(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }
}

export type { VisualEffectType };
