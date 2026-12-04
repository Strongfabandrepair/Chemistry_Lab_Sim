import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  Glasses,
  Eye,
  LogOut,
  RotateCcw,
  Sparkles,
  Flame,
  ChevronLeft,
  ChevronRight,
  Cpu,
  CheckCircle2,
  XCircle,
  Activity,
  AlertCircle,
} from 'lucide-react';
import { Compound3D, ReactionResult } from '../types/chemistry';
import { getCPKColor } from '../lib/elementColors';

export interface WebXRLabProps {
  compounds: Compound3D[];
  selectedCompound: Compound3D | null;
  onSelectCompound: (compound: Compound3D) => void;
  lastReaction: ReactionResult | null;
  onTriggerReaction: () => void;
  temperature: number;
}

type XRMode = 'desktop' | 'immersive-vr' | 'immersive-ar';
type HudButtonId = 'prev' | 'next' | 'react' | 'orbital' | 'reset';

type ThreeXRSession = NonNullable<Parameters<THREE.WebXRManager['setSession']>[0]>;

interface NavigatorXRCompat {
  xr?: {
    isSessionSupported(mode: 'immersive-vr' | 'immersive-ar'): Promise<boolean>;
    requestSession(
      mode: 'immersive-vr' | 'immersive-ar',
      init?: { optionalFeatures?: string[]; requiredFeatures?: string[] }
    ): Promise<ThreeXRSession>;
  };
}

interface ChamberParticle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  kind: 'idle' | 'flame' | 'bubble' | 'spark' | 'precipitate';
  life: number;
  maxLife: number;
  color: THREE.Color;
}

interface HudButtonEntry {
  id: HudButtonId;
  mesh: THREE.Mesh;
  baseColor: THREE.Color;
  hoverColor: THREE.Color;
}

function disposeHierarchy(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
      obj.geometry.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if ('map' in m && m.map instanceof THREE.Texture) {
          m.map.dispose();
        }
        m.dispose();
      }
    }
  });
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.4, 'rgba(255,255,255,0.75)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createButtonTexture(label: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0B1325';
    ctx.fillRect(0, 0, 512, 128);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 116);

    ctx.fillStyle = accentHex;
    ctx.fillRect(14, 18, 10, 92);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = '700 40px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 264, 66);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawTelemetryCanvas(
  canvas: HTMLCanvasElement,
  compound: Compound3D | null,
  temperature: number,
  lastReaction: ReactionResult | null,
  mode: XRMode,
  orbitalOn: boolean
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Panel background
  ctx.fillStyle = 'rgba(7, 13, 28, 0.94)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#22D3EE';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

  // Header bar
  ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
  ctx.fillRect(8, 8, canvas.width - 16, 56);
  ctx.fillStyle = '#22D3EE';
  ctx.font = '700 24px ui-monospace, SFMono-Regular, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('QUANTUM XR BENCH TELEMETRY', 24, 36);

  ctx.fillStyle = mode === 'immersive-ar' ? '#34D399' : mode === 'immersive-vr' ? '#A78BFA' : '#38BDF8';
  ctx.textAlign = 'right';
  ctx.fillText(mode.toUpperCase(), canvas.width - 24, 36);

  // Molecule info
  ctx.textAlign = 'left';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px Inter, system-ui, sans-serif';
  ctx.fillText('ACTIVE HOLOGRAM', 24, 96);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '700 32px Inter, system-ui, sans-serif';
  const molTitle = compound ? `${compound.name} (${compound.formula})` : 'No Molecule Selected';
  ctx.fillText(molTitle.slice(0, 34), 24, 132);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '500 20px ui-monospace, SFMono-Regular, monospace';
  const geomText = compound
    ? `${compound.geometry ?? '3D'} • ${compound.molecular_weight.toFixed(1)} g/mol • Orbital: ${orbitalOn ? 'ON' : 'OFF'}`
    : `Orbital Shell: ${orbitalOn ? 'ON' : 'OFF'}`;
  ctx.fillText(geomText.slice(0, 52), 24, 168);

  // Thermal & Reaction Status
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px Inter, system-ui, sans-serif';
  ctx.fillText('CHAMBER TEMPERATURE', 24, 216);
  ctx.fillStyle = temperature > 373 ? '#FB923C' : temperature < 250 ? '#7DD3FC' : '#34D399';
  ctx.font = '700 28px ui-monospace, SFMono-Regular, monospace';
  ctx.fillText(`${temperature.toFixed(1)} K (${(temperature - 273.15).toFixed(1)} °C)`, 24, 248);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 18px Inter, system-ui, sans-serif';
  ctx.fillText('LAST REACTION', 24, 294);
  ctx.fillStyle = '#FDE68A';
  ctx.font = '600 21px ui-monospace, SFMono-Regular, monospace';
  const rxnText = lastReaction
    ? `${lastReaction.balancedEquation} (ΔH ${lastReaction.energy_change.toFixed(0)} kJ)`
    : 'Trigger Reaction button or tap glass chamber';
  ctx.fillText(rxnText.slice(0, 52), 24, 326);
}

function buildHologramMolecule(compound: Compound3D | null): THREE.Group {
  const group = new THREE.Group();
  if (!compound || !compound.atoms || compound.atoms.length === 0) {
    // Fallback crystalline quantum polyhedron when no compound selected
    const mesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.14, 1),
      new THREE.MeshPhysicalMaterial({
        color: '#22D3EE',
        emissive: '#0EA5E9',
        emissiveIntensity: 0.35,
        wireframe: true,
      })
    );
    group.add(mesh);
    return group;
  }

  const centroid = new THREE.Vector3();
  for (const a of compound.atoms) {
    centroid.x += a.x;
    centroid.y += a.y;
    centroid.z += a.z;
  }
  centroid.divideScalar(compound.atoms.length);

  let maxExtent = 0.8;
  const posMap = new Map<number, { pos: THREE.Vector3; color: string }>();

  for (const a of compound.atoms) {
    const p = new THREE.Vector3(a.x - centroid.x, a.y - centroid.y, a.z - centroid.z);
    maxExtent = Math.max(maxExtent, p.length());
    posMap.set(a.id, { pos: p, color: getCPKColor(a.element) });
  }

  const scale = 0.22 / maxExtent;

  // Batched InstancedMesh for all atoms (1 draw call total for Quest 3 90 Hz performance)
  const atomGeom = new THREE.SphereGeometry(1, 20, 16);
  const atomMat = new THREE.MeshPhysicalMaterial({
    color: '#FFFFFF',
    roughness: 0.22,
    metalness: 0.14,
    clearcoat: 0.8,
  });
  const atomInst = new THREE.InstancedMesh(atomGeom, atomMat, compound.atoms.length);
  const dummyMat = new THREE.Matrix4();
  const dummyPos = new THREE.Vector3();
  const dummyQuat = new THREE.Quaternion();
  const dummyScale = new THREE.Vector3();
  const tmpColor = new THREE.Color();

  compound.atoms.forEach((a, idx) => {
    const entry = posMap.get(a.id);
    if (!entry) return;
    const r = a.element === 'H' ? 0.024 : 0.038;
    dummyPos.copy(entry.pos).multiplyScalar(scale);
    dummyScale.setScalar(r);
    dummyMat.compose(dummyPos, dummyQuat, dummyScale);
    atomInst.setMatrixAt(idx, dummyMat);
    tmpColor.set(entry.color);
    atomInst.setColorAt(idx, tmpColor);
  });
  atomInst.instanceMatrix.needsUpdate = true;
  if (atomInst.instanceColor) atomInst.instanceColor.needsUpdate = true;
  group.add(atomInst);

  // Batched InstancedMesh for all bond cylinders (1 draw call total)
  const bondTransforms: THREE.Matrix4[] = [];
  const yAxis = new THREE.Vector3(0, 1, 0);

  for (const b of compound.bonds) {
    const a1 = posMap.get(b.from);
    const a2 = posMap.get(b.to);
    if (!a1 || !a2) continue;
    const p1 = a1.pos.clone().multiplyScalar(scale);
    const p2 = a2.pos.clone().multiplyScalar(scale);
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    if (len < 1e-4) continue;
    const dirNorm = dir.clone().normalize();
    const up = Math.abs(dirNorm.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const perp = new THREE.Vector3().crossVectors(dirNorm, up).normalize();

    const offsets =
      b.order === 2
        ? [perp.clone().multiplyScalar(0.011), perp.clone().multiplyScalar(-0.011)]
        : b.order === 3
          ? [new THREE.Vector3(), perp.clone().multiplyScalar(0.014), perp.clone().multiplyScalar(-0.014)]
          : [new THREE.Vector3()];

    for (const off of offsets) {
      const m = new THREE.Matrix4();
      const mid = p1.clone().add(p2).multiplyScalar(0.5).add(off);
      const q = new THREE.Quaternion().setFromUnitVectors(yAxis, dirNorm);
      m.compose(mid, q, new THREE.Vector3(0.0085, len, 0.0085));
      bondTransforms.push(m);
    }
  }

  if (bondTransforms.length > 0) {
    const bondGeom = new THREE.CylinderGeometry(1, 1, 1, 10);
    const bondMat = new THREE.MeshPhysicalMaterial({
      color: '#CBD5E1',
      roughness: 0.3,
      metalness: 0.2,
    });
    const bondInst = new THREE.InstancedMesh(bondGeom, bondMat, bondTransforms.length);
    bondTransforms.forEach((m, i) => bondInst.setMatrixAt(i, m));
    bondInst.instanceMatrix.needsUpdate = true;
    group.add(bondInst);
  }

  // Invisible bounding sphere hit target for effortless VR grab / raycast
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 12, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.name = 'hologram-hit';
  group.add(hitMesh);

  return group;
}

function buildOrbitalShellMesh(): THREE.Group {
  const g = new THREE.Group();
  const lobeGeom = new THREE.SphereGeometry(0.14, 24, 18);
  lobeGeom.scale(0.82, 1.35, 0.82);

  const posMat = new THREE.MeshPhysicalMaterial({
    color: '#22D3EE',
    emissive: '#06B6D4',
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.24,
    roughness: 0.15,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const negMat = new THREE.MeshPhysicalMaterial({
    color: '#E879F9',
    emissive: '#C026D3',
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.24,
    roughness: 0.15,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const topLobe = new THREE.Mesh(lobeGeom, posMat);
  topLobe.position.y = 0.14;
  const botLobe = new THREE.Mesh(lobeGeom.clone(), negMat);
  botLobe.position.y = -0.14;

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.004, 10, 48),
    new THREE.MeshBasicMaterial({ color: '#38BDF8', transparent: true, opacity: 0.45 })
  );
  ring.rotation.x = Math.PI / 2;

  g.add(topLobe, botLobe, ring);
  return g;
}

export function WebXRLab({
  compounds,
  selectedCompound,
  onSelectCompound,
  lastReaction,
  onTriggerReaction,
  temperature,
}: WebXRLabProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const webglMountRef = useRef<HTMLDivElement | null>(null);

  const [xrAvailable, setXrAvailable] = useState(false);
  const [vrSupported, setVrSupported] = useState(false);
  const [arSupported, setArSupported] = useState(false);
  const [sessionMode, setSessionMode] = useState<XRMode>('desktop');
  const [fps, setFps] = useState(60);
  const [orbitalShellVisible, setOrbitalShellVisible] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  // Fresh prop refs so active XR session never restarts when props update
  const propsRef = useRef({
    compounds,
    selectedCompound,
    onSelectCompound,
    lastReaction,
    onTriggerReaction,
    temperature,
  });
  propsRef.current = {
    compounds,
    selectedCompound,
    onSelectCompound,
    lastReaction,
    onTriggerReaction,
    temperature,
  };

  const sessionModeRef = useRef<XRMode>(sessionMode);
  sessionModeRef.current = sessionMode;
  const orbitalRef = useRef(orbitalShellVisible);
  orbitalRef.current = orbitalShellVisible;

  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const activeSessionRef = useRef<ThreeXRSession | null>(null);
  const vrEnvironmentRef = useRef<THREE.Group | null>(null);
  const hologramRootRef = useRef<THREE.Group | null>(null);
  const hologramContentRef = useRef<THREE.Group | null>(null);
  const orbitalShellRef = useRef<THREE.Group | null>(null);
  const telemetryCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const telemetryTextureRef = useRef<THREE.CanvasTexture | null>(null);
  const thermalRingMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const chamberLightRef = useRef<THREE.PointLight | null>(null);
  const shockwaveRef = useRef<{ mesh: THREE.Mesh; progress: number; active: boolean } | null>(null);
  const triggerChamberBurstRef = useRef<((reaction: ReactionResult | null) => void) | null>(null);
  const resetBenchRef = useRef<(() => void) | null>(null);

  // Desktop camera orbit state
  const desktopOrbitRef = useRef({
    theta: 0.08,
    phi: 1.24,
    radius: 1.55,
    isDragging: false,
    lastX: 0,
    lastY: 0,
    dragMoved: false,
  });

  // Detect WebXR capabilities (VR + Quest 3 AR Passthrough)
  useEffect(() => {
    let cancelled = false;
    const nav = navigator as unknown as NavigatorXRCompat;
    if (!nav.xr) {
      setXrAvailable(false);
      setVrSupported(false);
      setArSupported(false);
      return;
    }
    setXrAvailable(true);

    Promise.all([
      nav.xr.isSessionSupported('immersive-vr').catch(() => false),
      nav.xr.isSessionSupported('immersive-ar').catch(() => false),
    ]).then(([vr, ar]) => {
      if (cancelled) return;
      setVrSupported(vr);
      setArSupported(ar);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const cycleCompound = useCallback((delta: number) => {
    const { compounds: list, selectedCompound: current, onSelectCompound: select } = propsRef.current;
    if (!list || list.length === 0) return;
    const idx = current ? list.findIndex((c) => c.id === current.id) : -1;
    const nextIdx = (idx + delta + list.length) % list.length;
    select(list[nextIdx]);
  }, []);

  const handleHudAction = useCallback(
    (id: HudButtonId) => {
      switch (id) {
        case 'prev':
          cycleCompound(-1);
          break;
        case 'next':
          cycleCompound(1);
          break;
        case 'react':
          propsRef.current.onTriggerReaction();
          triggerChamberBurstRef.current?.(propsRef.current.lastReaction);
          break;
        case 'orbital':
          setOrbitalShellVisible((prev) => !prev);
          break;
        case 'reset':
          resetBenchRef.current?.();
          break;
      }
    },
    [cycleCompound]
  );

  const handleHudActionRef = useRef(handleHudAction);
  handleHudActionRef.current = handleHudAction;

  // Build Three.js WebXR Laboratory Scene once
  useEffect(() => {
    const mount = webglMountRef.current;
    const container = containerRef.current;
    if (!mount || !container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable on this browser/device.');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.xr.enabled = true;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    mount.innerHTML = '';
    mount.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#060A16');
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.05, 60);
    const benchY = 0.85;
    const lookTarget = new THREE.Vector3(0, benchY + 0.25, -0.75);

    // Studio & Lab Lighting
    const hemi = new THREE.HemisphereLight('#E0F2FE', '#0F172A', 1.1);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#F8FAFC', 1.9);
    keyLight.position.set(2.5, 4.2, 2.2);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38BDF8', 0.9);
    rimLight.position.set(-2.5, 2.0, -3.0);
    scene.add(rimLight);

    // --- VR / Desktop Environment (hidden automatically in AR Passthrough) ---
    const vrEnv = new THREE.Group();
    vrEnv.name = 'vr-environment';

    const floorGrid = new THREE.GridHelper(12, 24, '#0891B2', '#1E293B');
    floorGrid.position.y = 0;
    vrEnv.add(floorGrid);

    const floorPlane = new THREE.Mesh(
      new THREE.CircleGeometry(6, 48),
      new THREE.MeshStandardMaterial({
        color: '#070D1D',
        roughness: 0.85,
        metalness: 0.2,
      })
    );
    floorPlane.rotation.x = -Math.PI / 2;
    floorPlane.position.y = -0.002;
    vrEnv.add(floorPlane);

    // Solid opaque workbench desk legs & base (hidden in AR so floating ring & glass chamber sit cleanly in real room)
    const deskTop = new THREE.Mesh(
      new THREE.BoxGeometry(1.65, 0.06, 0.78),
      new THREE.MeshPhysicalMaterial({
        color: '#0F172A',
        roughness: 0.28,
        metalness: 0.35,
        clearcoat: 0.5,
      })
    );
    deskTop.position.set(0, benchY - 0.03, -0.78);
    vrEnv.add(deskTop);

    const deskGlowTrim = new THREE.Mesh(
      new THREE.BoxGeometry(1.67, 0.012, 0.8),
      new THREE.MeshBasicMaterial({ color: '#22D3EE' })
    );
    deskGlowTrim.position.set(0, benchY - 0.062, -0.78);
    vrEnv.add(deskGlowTrim);

    const legMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.6, roughness: 0.4 });
    for (const lx of [-0.72, 0.72]) {
      for (const lz of [-0.46, -1.1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, benchY - 0.06, 12), legMat);
        leg.position.set(lx, (benchY - 0.06) * 0.5, lz);
        vrEnv.add(leg);
      }
    }

    scene.add(vrEnv);
    vrEnvironmentRef.current = vrEnv;

    // --- Always-Visible Spatial Lab Anchor Group (works in VR, AR Passthrough, & Desktop) ---
    const benchAnchor = new THREE.Group();
    scene.add(benchAnchor);

    // 1. Floating Holographic Molecule Emitter Pedestal (Left-Center)
    const emitterPos = new THREE.Vector3(-0.34, benchY, -0.76);
    const emitterBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.21, 0.024, 32),
      new THREE.MeshPhysicalMaterial({
        color: '#0F172A',
        metalness: 0.7,
        roughness: 0.2,
      })
    );
    emitterBase.position.copy(emitterPos).add(new THREE.Vector3(0, 0.012, 0));
    benchAnchor.add(emitterBase);

    const emitterRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.008, 12, 48),
      new THREE.MeshBasicMaterial({ color: '#22D3EE' })
    );
    emitterRing.rotation.x = Math.PI / 2;
    emitterRing.position.copy(emitterPos).add(new THREE.Vector3(0, 0.026, 0));
    benchAnchor.add(emitterRing);

    const hologramRoot = new THREE.Group();
    const defaultHoloPos = new THREE.Vector3(emitterPos.x, benchY + 0.34, emitterPos.z);
    hologramRoot.position.copy(defaultHoloPos);

    const hologramContent = new THREE.Group();
    hologramRoot.add(hologramContent);

    const orbitalShell = buildOrbitalShellMesh();
    orbitalShell.visible = orbitalRef.current;
    hologramRoot.add(orbitalShell);

    benchAnchor.add(hologramRoot);
    hologramRootRef.current = hologramRoot;
    hologramContentRef.current = hologramContent;
    orbitalShellRef.current = orbitalShell;

    // 2. Interactive 3D Glowing Glass Reaction Chamber (Right-Center)
    const chamberPos = new THREE.Vector3(0.24, benchY, -0.76);

    const thermalPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.19, 0.028, 32),
      new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.65, roughness: 0.3 })
    );
    thermalPlate.position.copy(chamberPos).add(new THREE.Vector3(0, 0.014, 0));
    benchAnchor.add(thermalPlate);

    const thermalRingMat = new THREE.MeshStandardMaterial({
      color: '#22D3EE',
      emissive: '#22D3EE',
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });
    thermalRingMatRef.current = thermalRingMat;
    const thermalRing = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.01, 12, 40), thermalRingMat);
    thermalRing.rotation.x = Math.PI / 2;
    thermalRing.position.copy(chamberPos).add(new THREE.Vector3(0, 0.03, 0));
    benchAnchor.add(thermalRing);

    // Borosilicate glass vessel
    const chamberGlass = new THREE.Mesh(
      new THREE.CylinderGeometry(0.135, 0.135, 0.38, 32, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: '#E0F2FE',
        transparent: true,
        opacity: 0.24,
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1.0,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    chamberGlass.position.copy(chamberPos).add(new THREE.Vector3(0, 0.22, 0));
    chamberGlass.name = 'chamber-hit';
    benchAnchor.add(chamberGlass);

    const chamberRimTop = new THREE.Mesh(
      new THREE.TorusGeometry(0.135, 0.007, 12, 36),
      new THREE.MeshPhysicalMaterial({ color: '#BAE6FD', roughness: 0.15, clearcoat: 1 })
    );
    chamberRimTop.rotation.x = Math.PI / 2;
    chamberRimTop.position.copy(chamberPos).add(new THREE.Vector3(0, 0.41, 0));
    benchAnchor.add(chamberRimTop);

    // Glowing liquid core inside chamber
    const chamberLiquid = new THREE.Mesh(
      new THREE.CylinderGeometry(0.122, 0.122, 0.16, 28),
      new THREE.MeshPhysicalMaterial({
        color: '#0EA5E9',
        emissive: '#0284C7',
        emissiveIntensity: 0.35,
        transparent: true,
        opacity: 0.46,
        roughness: 0.12,
        depthWrite: false,
      })
    );
    chamberLiquid.position.copy(chamberPos).add(new THREE.Vector3(0, 0.115, 0));
    benchAnchor.add(chamberLiquid);

    // Dynamic reaction point light inside chamber
    const chamberLight = new THREE.PointLight('#38BDF8', 1.4, 2.2);
    chamberLight.position.copy(chamberPos).add(new THREE.Vector3(0, 0.24, 0));
    benchAnchor.add(chamberLight);
    chamberLightRef.current = chamberLight;

    // Expanding reaction shockwave ring
    const shockMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.12, 0.012, 10, 40),
      new THREE.MeshBasicMaterial({
        color: '#FDE047',
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    shockMesh.rotation.x = Math.PI / 2;
    shockMesh.position.copy(chamberPos).add(new THREE.Vector3(0, 0.2, 0));
    benchAnchor.add(shockMesh);
    shockwaveRef.current = { mesh: shockMesh, progress: 1, active: false };

    // Live 3D Particle System inside Reaction Chamber
    const PARTICLE_COUNT = 220;
    const chamberParticles: ChamberParticle[] = [];
    const pPositions = new Float32Array(PARTICLE_COUNT * 3);
    const pColors = new Float32Array(PARTICLE_COUNT * 3);

    const resetChamberParticle = (
      p: ChamberParticle,
      kind: ChamberParticle['kind'] = 'idle',
      colorHex?: string
    ) => {
      const angle = Math.random() * Math.PI * 2;
      const rad = Math.random() * 0.105;
      p.kind = kind;
      p.life = 0;
      if (kind === 'flame') {
        p.x = Math.cos(angle) * rad * 0.7;
        p.y = 0.06 + Math.random() * 0.08;
        p.z = Math.sin(angle) * rad * 0.7;
        p.vx = (Math.random() - 0.5) * 0.06;
        p.vy = 0.28 + Math.random() * 0.35;
        p.vz = (Math.random() - 0.5) * 0.06;
        p.maxLife = 0.6 + Math.random() * 0.7;
        p.color.set(colorHex ?? '#FB923C');
      } else if (kind === 'spark') {
        p.x = 0;
        p.y = 0.18;
        p.z = 0;
        const theta = Math.random() * Math.PI * 2;
        const speed = 0.3 + Math.random() * 0.65;
        p.vx = Math.cos(theta) * speed;
        p.vy = 0.2 + Math.random() * 0.55;
        p.vz = Math.sin(theta) * speed;
        p.maxLife = 0.7 + Math.random() * 0.7;
        p.color.set(colorHex ?? '#FDE047');
      } else if (kind === 'bubble') {
        p.x = Math.cos(angle) * rad;
        p.y = 0.04 + Math.random() * 0.04;
        p.z = Math.sin(angle) * rad;
        p.vx = (Math.random() - 0.5) * 0.03;
        p.vy = 0.14 + Math.random() * 0.22;
        p.vz = (Math.random() - 0.5) * 0.03;
        p.maxLife = 1.4 + Math.random() * 1.1;
        p.color.set(colorHex ?? '#BAE6FD');
      } else if (kind === 'precipitate') {
        p.x = Math.cos(angle) * rad;
        p.y = 0.22 + Math.random() * 0.1;
        p.z = Math.sin(angle) * rad;
        p.vx = (Math.random() - 0.5) * 0.03;
        p.vy = -(0.08 + Math.random() * 0.12);
        p.vz = (Math.random() - 0.5) * 0.03;
        p.maxLife = 1.8 + Math.random() * 1.0;
        p.color.set(colorHex ?? '#F8FAFC');
      } else {
        p.x = Math.cos(angle) * rad;
        p.y = 0.05 + Math.random() * 0.24;
        p.z = Math.sin(angle) * rad;
        p.vx = (Math.random() - 0.5) * 0.05;
        p.vy = 0.04 + Math.random() * 0.08;
        p.vz = (Math.random() - 0.5) * 0.05;
        p.maxLife = 2.0 + Math.random() * 1.5;
        p.color.set('#38BDF8');
      }
    };

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const p: ChamberParticle = {
        x: 0,
        y: 0.1,
        z: 0,
        vx: 0,
        vy: 0.08,
        vz: 0,
        kind: 'idle',
        life: Math.random() * 2,
        maxLife: 2.5,
        color: new THREE.Color('#38BDF8'),
      };
      resetChamberParticle(p, 'idle');
      p.life = Math.random() * p.maxLife;
      chamberParticles.push(p);
    }

    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    pGeom.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
    const pMat = new THREE.PointsMaterial({
      size: 0.032,
      map: createSoftParticleTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particlePoints = new THREE.Points(pGeom, pMat);
    particlePoints.position.copy(chamberPos);
    benchAnchor.add(particlePoints);

    triggerChamberBurstRef.current = (reaction: ReactionResult | null) => {
      const effects = reaction?.visual_effects ?? [];
      const hasExplosion = effects.some((e) => e.type === 'explosion');
      const hasFlame = effects.some((e) => e.type === 'flame');
      const hasPrecip = effects.some((e) => e.type === 'precipitate' || e.type === 'crystallization');
      const hasGas = effects.some((e) => e.type === 'gas_evolution' || e.type === 'bubbles');

      const accent =
        effects.find((e) => e.color)?.color ??
        (hasExplosion ? '#FDE047' : hasFlame ? '#FB923C' : hasPrecip ? '#E2E8F0' : '#22D3EE');

      for (let i = 0; i < chamberParticles.length; i++) {
        const p = chamberParticles[i];
        if (hasExplosion && i % 2 === 0) {
          resetChamberParticle(p, 'spark', '#FDE047');
        } else if (hasFlame && i % 3 !== 0) {
          resetChamberParticle(p, 'flame', accent.startsWith('#') ? accent : '#FB923C');
        } else if (hasPrecip && i % 3 === 0) {
          resetChamberParticle(p, 'precipitate', accent.startsWith('#') ? accent : '#F8FAFC');
        } else if (hasGas || !reaction) {
          resetChamberParticle(p, i % 3 === 0 ? 'flame' : 'bubble', accent.startsWith('#') ? accent : '#38BDF8');
        } else {
          resetChamberParticle(p, 'spark', '#22D3EE');
        }
      }

      if (shockwaveRef.current) {
        shockwaveRef.current.active = true;
        shockwaveRef.current.progress = 0;
        const mat = shockwaveRef.current.mesh.material as THREE.MeshBasicMaterial;
        mat.color.set(hasExplosion ? '#FDE047' : hasFlame ? '#FB923C' : '#22D3EE');
      }
      if (chamberLightRef.current) {
        chamberLightRef.current.intensity = 4.2;
        chamberLightRef.current.color.set(hasExplosion ? '#FEF08A' : hasFlame ? '#FB923C' : '#38BDF8');
      }
    };

    // 3. Diegetic Floating 3D VR HUD Panel (angled ergonomically on right edge of bench)
    const hudGroup = new THREE.Group();
    hudGroup.position.set(0.68, benchY + 0.34, -0.62);
    hudGroup.rotation.y = -0.44;
    benchAnchor.add(hudGroup);

    const telemetryCanvas = document.createElement('canvas');
    telemetryCanvas.width = 768;
    telemetryCanvas.height = 384;
    telemetryCanvasRef.current = telemetryCanvas;
    const telemetryTex = new THREE.CanvasTexture(telemetryCanvas);
    telemetryTex.colorSpace = THREE.SRGBColorSpace;
    telemetryTextureRef.current = telemetryTex;

    const telemetryScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.28),
      new THREE.MeshBasicMaterial({ map: telemetryTex, transparent: true })
    );
    telemetryScreen.position.set(0, 0.14, 0);
    hudGroup.add(telemetryScreen);

    // 5 Ray-Clickable 3D Diegetic Buttons
    const buttonSpecs: Array<{
      id: HudButtonId;
      label: string;
      accent: string;
      x: number;
      y: number;
      w: number;
    }> = [
      { id: 'prev', label: '◀ Prev Mol', accent: '#38BDF8', x: -0.145, y: -0.045, w: 0.265 },
      { id: 'next', label: 'Next Mol ▶', accent: '#38BDF8', x: 0.145, y: -0.045, w: 0.265 },
      { id: 'react', label: '⚡ Trigger Reaction', accent: '#F59E0B', x: 0, y: -0.125, w: 0.555 },
      { id: 'orbital', label: 'Orbital Shell', accent: '#C084FC', x: -0.145, y: -0.205, w: 0.265 },
      { id: 'reset', label: 'Reset Bench', accent: '#10B981', x: 0.145, y: -0.205, w: 0.265 },
    ];

    const hudButtons: HudButtonEntry[] = [];
    for (const spec of buttonSpecs) {
      const tex = createButtonTexture(spec.label, spec.accent);
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      const btn = new THREE.Mesh(new THREE.BoxGeometry(spec.w, 0.068, 0.016), mat);
      btn.position.set(spec.x, spec.y, 0.008);
      btn.userData = { hudButtonId: spec.id };
      hudGroup.add(btn);
      hudButtons.push({
        id: spec.id,
        mesh: btn,
        baseColor: new THREE.Color('#FFFFFF'),
        hoverColor: new THREE.Color('#67E8F9'),
      });
    }

    // --- Quest 3 WebXR Controllers with Laser Ray Lines & Grab/Scale Support ---
    const raycaster = new THREE.Raycaster();
    const tempMatrix = new THREE.Matrix4();
    const interactiveTargets = [
      ...hudButtons.map((b) => b.mesh),
      chamberGlass,
      hologramRoot,
    ];

    let grabbedByController: THREE.XRTargetRaySpace | null = null;
    const grabOffsetMatrix = new THREE.Matrix4();
    const initialHoloScale = new THREE.Vector3(1, 1, 1);

    const setupController = (index: number) => {
      const controller = renderer.xr.getController(index);
      const lineGeom = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, -2.5),
      ]);
      const lineMat = new THREE.LineBasicMaterial({
        color: index === 0 ? '#22D3EE' : '#A855F7',
        transparent: true,
        opacity: 0.85,
      });
      const laserLine = new THREE.Line(lineGeom, lineMat);
      laserLine.name = 'xr-laser';
      controller.add(laserLine);

      const tipDot = new THREE.Mesh(
        new THREE.SphereGeometry(0.01, 10, 10),
        new THREE.MeshBasicMaterial({ color: '#FFFFFF' })
      );
      tipDot.position.z = -1.2;
      tipDot.name = 'xr-dot';
      controller.add(tipDot);

      const getHits = () => {
        tempMatrix.identity().extractRotation(controller.matrixWorld);
        raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
        raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);
        return raycaster.intersectObjects(interactiveTargets, true);
      };

      controller.addEventListener('selectstart', () => {
        const hits = getHits();
        if (hits.length === 0) return;
        const first = hits[0].object;

        if (first.userData?.hudButtonId) {
          handleHudActionRef.current(first.userData.hudButtonId as HudButtonId);
          return;
        }
        if (first.name === 'chamber-hit') {
          handleHudActionRef.current('react');
          return;
        }
        // Check if hologram hit
        let curr: THREE.Object3D | null = first;
        while (curr) {
          if (curr === hologramRoot) {
            grabbedByController = controller;
            grabOffsetMatrix.copy(controller.matrixWorld).invert().multiply(hologramRoot.matrixWorld);
            return;
          }
          curr = curr.parent;
        }
      });

      controller.addEventListener('selectend', () => {
        if (grabbedByController === controller) {
          grabbedByController = null;
        }
      });

      controller.addEventListener('squeezestart', () => {
        // Squeeze scales molecule hologram up/down cyclically for easy Quest 3 inspection
        const s = hologramRoot.scale.x;
        const next = s < 1.25 ? 1.45 : s < 1.75 ? 1.9 : 1.0;
        hologramRoot.scale.setScalar(next);
      });

      scene.add(controller);
      return controller;
    };

    const controller0 = setupController(0);
    const controller1 = setupController(1);
    const controllers = [controller0, controller1];

    resetBenchRef.current = () => {
      hologramRoot.position.copy(defaultHoloPos);
      hologramRoot.rotation.set(0, 0, 0);
      hologramRoot.scale.copy(initialHoloScale);
      desktopOrbitRef.current.theta = 0.08;
      desktopOrbitRef.current.phi = 1.24;
      desktopOrbitRef.current.radius = 1.55;
    };

    // Desktop Mouse Raycasting for 3D Diegetic HUD & Chamber Clicks
    const pointerNDC = new THREE.Vector2(-99, -99);
    const handlePointerMoveHover = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const handleCanvasClick = (ev: MouseEvent) => {
      if (desktopOrbitRef.current.dragMoved) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObjects(interactiveTargets, true);
      if (hits.length === 0) return;
      const hitObj = hits[0].object;
      if (hitObj.userData?.hudButtonId) {
        handleHudActionRef.current(hitObj.userData.hudButtonId as HudButtonId);
      } else if (hitObj.name === 'chamber-hit') {
        handleHudActionRef.current('react');
      }
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMoveHover);
    renderer.domElement.addEventListener('click', handleCanvasClick);

    const updateSize = () => {
      const w = Math.max(300, container.clientWidth || 720);
      const h = 500;
      if (!renderer.xr.isPresenting) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    // Main WebXR-compatible Animation Loop
    let lastTime = performance.now();
    let frames = 0;
    let fpsStart = lastTime;

    renderer.setAnimationLoop((now) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Desktop camera positioning when not inside XR headset
      if (!renderer.xr.isPresenting) {
        const o = desktopOrbitRef.current;
        camera.position.set(
          lookTarget.x + o.radius * Math.sin(o.phi) * Math.sin(o.theta),
          lookTarget.y + o.radius * Math.cos(o.phi),
          lookTarget.z + o.radius * Math.sin(o.phi) * Math.cos(o.theta)
        );
        camera.lookAt(lookTarget);
      }

      // Hologram grab transform or gentle showcase rotation
      if (grabbedByController) {
        const targetMat = new THREE.Matrix4().multiplyMatrices(
          grabbedByController.matrixWorld,
          grabOffsetMatrix
        );
        targetMat.decompose(hologramRoot.position, hologramRoot.quaternion, hologramRoot.scale);
      } else {
        hologramRoot.rotation.y += dt * 0.45;
        hologramRoot.position.y = defaultHoloPos.y + Math.sin(now * 0.0022) * 0.014;
      }

      if (orbitalShellRef.current) {
        orbitalShellRef.current.visible = orbitalRef.current;
        if (orbitalRef.current) {
          orbitalShellRef.current.rotation.y -= dt * 0.25;
        }
      }

      // Sync thermal ring glow with temperature
      const temp = propsRef.current.temperature;
      const heatRatio = Math.max(0, Math.min(1, (temp - 320) / 450));
      const coldRatio = Math.max(0, Math.min(1, (260 - temp) / 140));
      if (thermalRingMatRef.current) {
        if (heatRatio > 0.05) {
          thermalRingMatRef.current.color.setRGB(1, 0.48 - heatRatio * 0.28, 0.12);
          thermalRingMatRef.current.emissive.setRGB(1, 0.42 - heatRatio * 0.25, 0.08);
          thermalRingMatRef.current.emissiveIntensity = 1.2 + heatRatio * 1.8;
        } else if (coldRatio > 0.05) {
          thermalRingMatRef.current.color.set('#7DD3FC');
          thermalRingMatRef.current.emissive.set('#38BDF8');
          thermalRingMatRef.current.emissiveIntensity = 1.2 + coldRatio * 1.2;
        } else {
          thermalRingMatRef.current.color.set('#22D3EE');
          thermalRingMatRef.current.emissive.set('#0891B2');
          thermalRingMatRef.current.emissiveIntensity = 1.0;
        }
      }

      // Decay chamber flash light
      if (chamberLightRef.current && chamberLightRef.current.intensity > 1.35) {
        chamberLightRef.current.intensity = Math.max(1.35, chamberLightRef.current.intensity - dt * 2.8);
      }

      // Shockwave ring expansion
      if (shockwaveRef.current && shockwaveRef.current.active) {
        shockwaveRef.current.progress += dt * 1.35;
        const p = shockwaveRef.current.progress;
        const mat = shockwaveRef.current.mesh.material as THREE.MeshBasicMaterial;
        if (p >= 1) {
          shockwaveRef.current.active = false;
          mat.opacity = 0;
        } else {
          shockwaveRef.current.mesh.scale.setScalar(1 + p * 2.8);
          mat.opacity = (1 - p) * 0.85;
        }
      }

      // Update 3D Chamber Particle System
      const speedMult = Math.max(0.6, Math.sqrt(temp / 298.15));
      for (let i = 0; i < chamberParticles.length; i++) {
        const p = chamberParticles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          resetChamberParticle(p, temp > 380 ? 'bubble' : 'idle');
        }
        p.x += p.vx * dt * speedMult;
        p.y += p.vy * dt * speedMult;
        p.z += p.vz * dt * speedMult;

        if (p.kind === 'spark') {
          p.vy -= 1.2 * dt;
        } else {
          // Keep inside glass cylinder
          const rSq = p.x * p.x + p.z * p.z;
          if (rSq > 0.112 * 0.112) {
            const inv = 0.112 / Math.sqrt(rSq);
            p.x *= inv;
            p.z *= inv;
            p.vx *= -0.7;
            p.vz *= -0.7;
          }
          if (p.y > 0.39) {
            resetChamberParticle(p, temp > 380 ? 'bubble' : 'idle');
          } else if (p.y < 0.03) {
            p.y = 0.03;
            p.vy = Math.abs(p.vy) * 0.2;
          }
        }

        const idx = i * 3;
        pPositions[idx] = p.x;
        pPositions[idx + 1] = p.y;
        pPositions[idx + 2] = p.z;

        const fade = Math.sin((p.life / p.maxLife) * Math.PI);
        pColors[idx] = p.color.r * fade;
        pColors[idx + 1] = p.color.g * fade;
        pColors[idx + 2] = p.color.b * fade;
      }
      pGeom.attributes.position.needsUpdate = true;
      pGeom.attributes.color.needsUpdate = true;

      // Hover highlights for HUD buttons (Quest 3 controller rays OR desktop mouse)
      const hoveredButtons = new Set<HudButtonId>();
      if (renderer.xr.isPresenting) {
        for (const ctrl of controllers) {
          tempMatrix.identity().extractRotation(ctrl.matrixWorld);
          raycaster.ray.origin.setFromMatrixPosition(ctrl.matrixWorld);
          raycaster.ray.direction.set(0, 0, -1).applyMatrix4(tempMatrix);
          const hits = raycaster.intersectObjects(interactiveTargets, true);
          const dot = ctrl.getObjectByName('xr-dot');
          if (hits.length > 0) {
            if (dot) dot.position.z = -hits[0].distance;
            const btnId = hits[0].object.userData?.hudButtonId as HudButtonId | undefined;
            if (btnId) hoveredButtons.add(btnId);
          } else if (dot) {
            dot.position.z = -1.6;
          }
        }
      } else if (pointerNDC.x > -2) {
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(
          hudButtons.map((b) => b.mesh),
          false
        );
        if (hits.length > 0) {
          const btnId = hits[0].object.userData?.hudButtonId as HudButtonId | undefined;
          if (btnId) hoveredButtons.add(btnId);
        }
      }

      for (const btn of hudButtons) {
        const isHovered = hoveredButtons.has(btn.id);
        const mat = btn.mesh.material as THREE.MeshBasicMaterial;
        mat.color.copy(isHovered ? btn.hoverColor : btn.baseColor);
        btn.mesh.scale.setScalar(isHovered ? 1.05 : 1.0);
      }

      renderer.render(scene, camera);

      frames++;
      if (now - fpsStart >= 600) {
        setFps(Math.round((frames * 1000) / (now - fpsStart)));
        frames = 0;
        fpsStart = now;
      }
    });

    return () => {
      renderer.setAnimationLoop(null);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointermove', handlePointerMoveHover);
      renderer.domElement.removeEventListener('click', handleCanvasClick);
      if (activeSessionRef.current) {
        void activeSessionRef.current.end().catch(() => {});
        activeSessionRef.current = null;
      }
      disposeHierarchy(scene);
      renderer.dispose();
      rendererRef.current = null;
      sceneRef.current = null;
    };
  }, []);

  // Rebuild molecule hologram whenever selectedCompound changes
  useEffect(() => {
    const content = hologramContentRef.current;
    if (!content) return;
    disposeHierarchy(content);
    content.clear();
    content.add(buildHologramMolecule(selectedCompound));
  }, [selectedCompound]);

  // Trigger 3D chamber burst whenever lastReaction changes
  useEffect(() => {
    if (lastReaction) {
      triggerChamberBurstRef.current?.(lastReaction);
    }
  }, [lastReaction]);

  // Refresh diegetic 3D VR telemetry screen when state updates
  useEffect(() => {
    if (!telemetryCanvasRef.current || !telemetryTextureRef.current) return;
    drawTelemetryCanvas(
      telemetryCanvasRef.current,
      selectedCompound,
      temperature,
      lastReaction,
      sessionMode,
      orbitalShellVisible
    );
    telemetryTextureRef.current.needsUpdate = true;
  }, [selectedCompound, temperature, lastReaction, sessionMode, orbitalShellVisible]);

  // Launch Meta Quest 3 VR or AR Passthrough session
  const startXRSession = async (mode: 'immersive-vr' | 'immersive-ar') => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const nav = navigator as unknown as NavigatorXRCompat;
    if (!renderer || !scene || !nav.xr) {
      setStatusMessage('WebXR is not available in this browser. Open on Meta Quest 3 Browser over HTTPS or localhost.');
      return;
    }

    try {
      setStatusMessage(null);
      const session = await nav.xr.requestSession(mode, {
        optionalFeatures:
          mode === 'immersive-ar'
            ? ['local-floor', 'hit-test', 'hand-tracking']
            : ['local-floor', 'bounded-floor', 'hand-tracking'],
      });

      activeSessionRef.current = session;
      setSessionMode(mode);

      // AR Passthrough: transparent background + hide opaque floor/desk so virtual glassware anchors in real room!
      if (mode === 'immersive-ar') {
        scene.background = null;
        renderer.setClearAlpha(0);
        if (vrEnvironmentRef.current) vrEnvironmentRef.current.visible = false;
      } else {
        scene.background = new THREE.Color('#060A16');
        renderer.setClearAlpha(1);
        if (vrEnvironmentRef.current) vrEnvironmentRef.current.visible = true;
      }

      session.addEventListener('end', () => {
        activeSessionRef.current = null;
        setSessionMode('desktop');
        if (sceneRef.current) sceneRef.current.background = new THREE.Color('#060A16');
        if (rendererRef.current) rendererRef.current.setClearAlpha(1);
        if (vrEnvironmentRef.current) vrEnvironmentRef.current.visible = true;
      });

      await renderer.xr.setSession(session);

      // Request 90 Hz refresh rate on Meta Quest 3 when supported (Quest Browser defaults to 72 Hz)
      const sessionWithRate = session as ThreeXRSession & {
        supportedFrameRates?: Float32Array | number[];
        updateTargetFrameRate?: (rate: number) => Promise<void>;
      };
      if (typeof sessionWithRate.updateTargetFrameRate === 'function') {
        const rates = sessionWithRate.supportedFrameRates
          ? Array.from(sessionWithRate.supportedFrameRates)
          : [90];
        const targetRate = rates.includes(90) ? 90 : Math.max(...rates, 72);
        void sessionWithRate.updateTargetFrameRate(targetRate).catch(() => {});
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to start WebXR session';
      setStatusMessage(`XR launch failed: ${msg}`);
    }
  };

  const exitXRSession = async () => {
    if (activeSessionRef.current) {
      await activeSessionRef.current.end().catch(() => {});
    }
  };

  // Desktop 3D Preview Orbit Drag & Zoom handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const o = desktopOrbitRef.current;
    o.isDragging = true;
    o.dragMoved = false;
    o.lastX = e.clientX;
    o.lastY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const o = desktopOrbitRef.current;
    if (!o.isDragging) return;
    const dx = e.clientX - o.lastX;
    const dy = e.clientY - o.lastY;
    if (Math.hypot(dx, dy) > 3) o.dragMoved = true;
    o.lastX = e.clientX;
    o.lastY = e.clientY;
    o.theta -= dx * 0.007;
    o.phi = Math.max(0.45, Math.min(Math.PI * 0.49, o.phi - dy * 0.006));
  };

  const handlePointerUp = () => {
    desktopOrbitRef.current.isDragging = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const o = desktopOrbitRef.current;
    o.radius = Math.max(0.8, Math.min(3.4, o.radius + e.deltaY * 0.0014));
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Top XR Launcher & Capability Bar */}
      <div className="rounded-xl border border-slate-700/70 bg-slate-900/80 backdrop-blur-md p-4 shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Glasses className="w-5 h-5 text-cyan-400" />
              <h2 className="text-lg font-bold text-white">
                Meta Quest 3 WebXR Laboratory (VR &amp; AR Passthrough)
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Explore the spatial lab bench in desktop 3D preview or step inside on Meta Quest 3 with controller raycasting, molecule grabbing, and full-color AR passthrough.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sessionMode === 'desktop' ? (
              <>
                <button
                  type="button"
                  onClick={() => void startXRSession('immersive-vr')}
                  disabled={!vrSupported}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                    vrSupported
                      ? 'bg-gradient-to-r from-cyan-500 to-blue-600 text-white hover:from-cyan-400 hover:to-blue-500 shadow-lg shadow-cyan-500/20'
                      : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                  }`}
                >
                  <Glasses className="w-4 h-4" />
                  Enter VR Lab (Quest 3)
                </button>

                <button
                  type="button"
                  onClick={() => void startXRSession('immersive-ar')}
                  disabled={!arSupported}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                    arSupported
                      ? 'bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:from-emerald-400 hover:to-teal-500 shadow-lg shadow-emerald-500/20'
                      : 'bg-slate-800 text-slate-400 border border-slate-700 cursor-not-allowed'
                  }`}
                >
                  <Eye className="w-4 h-4" />
                  Enter AR Passthrough (Quest 3)
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => void exitXRSession()}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 text-xs font-semibold shadow-lg"
              >
                <LogOut className="w-4 h-4" />
                Exit XR Session
              </button>
            )}
          </div>
        </div>

        {/* WebXR Diagnostic Status Readout */}
        <div className="mt-3 pt-3 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
          <div className="flex items-center gap-1.5 rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-1.5">
            {xrAvailable ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            )}
            <span className="text-slate-400">WebXR API:</span>
            <span className={xrAvailable ? 'text-emerald-300 font-semibold' : 'text-slate-400'}>
              {xrAvailable ? 'Ready' : 'None'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-1.5">
            {vrSupported ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            )}
            <span className="text-slate-400">VR:</span>
            <span className={vrSupported ? 'text-cyan-300 font-semibold' : 'text-slate-400'}>
              {vrSupported ? 'Supported' : 'Desktop'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-1.5">
            {arSupported ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : (
              <XCircle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            )}
            <span className="text-slate-400">AR Pass:</span>
            <span className={arSupported ? 'text-emerald-300 font-semibold' : 'text-slate-400'}>
              {arSupported ? 'Supported' : 'Desktop'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-1.5">
            <Cpu className="w-3.5 h-3.5 text-violet-400 shrink-0" />
            <span className="text-slate-400">Mode:</span>
            <span className="text-violet-200 font-mono font-semibold truncate">{sessionMode}</span>
          </div>

          <div className="flex items-center gap-1.5 rounded-lg bg-slate-950/70 border border-slate-800 px-2.5 py-1.5">
            <Activity className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="text-slate-400">Rate:</span>
            <span className="text-amber-200 font-mono font-semibold">{fps} FPS</span>
          </div>
        </div>

        {statusMessage && (
          <div className="mt-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            {statusMessage}
          </div>
        )}
      </div>

      {/* 3D / WebXR Viewport */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
        className="relative w-full h-[500px] rounded-xl overflow-hidden border border-slate-700/70 bg-slate-950 shadow-2xl select-none touch-none cursor-grab active:cursor-grabbing"
      >
        <div ref={webglMountRef} className="absolute inset-0" />

        {webglError && (
          <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 p-6">
            <div className="max-w-sm rounded-xl border border-amber-500/40 bg-slate-900 p-5 text-center">
              <AlertCircle className="w-8 h-8 text-amber-400 mx-auto mb-2" />
              <div className="text-sm font-semibold text-white">WebXR 3D Viewport Unavailable</div>
              <p className="text-xs text-slate-400 mt-1">{webglError}</p>
            </div>
          </div>
        )}

        {/* Quick Desktop Overlay Mirror of the 3D VR Bench Buttons */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex flex-wrap items-center justify-center gap-1.5 rounded-xl bg-slate-950/80 backdrop-blur-md border border-slate-700/70 p-1.5 shadow-xl">
          <button
            type="button"
            onClick={() => handleHudAction('prev')}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-cyan-300 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Prev Mol
          </button>

          <button
            type="button"
            onClick={() => handleHudAction('next')}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800 hover:text-cyan-300 transition-colors"
          >
            Next Mol
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => handleHudAction('react')}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 border border-amber-400/40 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/30 transition-colors"
          >
            <Flame className="w-3.5 h-3.5" />
            Trigger Reaction
          </button>

          <button
            type="button"
            onClick={() => handleHudAction('orbital')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              orbitalShellVisible
                ? 'bg-fuchsia-500/25 border border-fuchsia-400/40 text-fuchsia-200'
                : 'text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Orbital Shell
          </button>

          <button
            type="button"
            onClick={() => handleHudAction('reset')}
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/15 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Bench
          </button>
        </div>

        {/* Top-Left Hint Pill */}
        <div className="pointer-events-none absolute top-3 left-3 rounded-lg bg-slate-950/75 backdrop-blur-md border border-slate-700/60 px-3 py-1.5 text-[11px] text-slate-300">
          <span className="text-cyan-300 font-semibold">Desktop Preview:</span> Drag to orbit • Scroll to zoom • Click 3D HUD buttons or glass chamber directly
        </div>
      </div>
    </div>
  );
}
