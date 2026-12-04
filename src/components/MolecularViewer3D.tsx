import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import {
  RotateCcw,
  RefreshCw,
  Tag,
  Compass,
  Layers,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { Atom3D, Compound3D } from '../types/chemistry';
import { getCPKColor } from '../lib/elementColors';

export interface MolecularViewer3DProps {
  compound: Compound3D | null;
  orbitalConfig?: { n: number; l: number; m: number; visible: boolean };
  showDipole?: boolean;
  onSelectCompound?: (id: string) => void;
  height?: number;
}

type RenderMode = 'ball-stick' | 'space-filling' | 'stick' | 'wireframe';

const COVALENT_RADII: Record<string, number> = {
  H: 0.31,
  He: 0.28,
  Li: 1.28,
  Be: 0.96,
  B: 0.84,
  C: 0.76,
  N: 0.71,
  O: 0.66,
  F: 0.57,
  Ne: 0.58,
  Na: 1.66,
  Mg: 1.41,
  Al: 1.21,
  Si: 1.11,
  P: 1.07,
  S: 1.05,
  Cl: 1.02,
  Ar: 1.06,
  K: 2.03,
  Ca: 1.76,
  Fe: 1.32,
  Cu: 1.32,
  Zn: 1.22,
  Br: 1.2,
  Ag: 1.45,
  I: 1.39,
  Pt: 1.36,
  Au: 1.36,
};

const VDW_RADII: Record<string, number> = {
  H: 1.2,
  He: 1.4,
  Li: 1.82,
  Be: 1.53,
  B: 1.92,
  C: 1.7,
  N: 1.55,
  O: 1.52,
  F: 1.47,
  Ne: 1.54,
  Na: 2.27,
  Mg: 1.73,
  Al: 1.84,
  Si: 2.1,
  P: 1.8,
  S: 1.8,
  Cl: 1.75,
  Ar: 1.88,
  K: 2.75,
  Ca: 2.31,
  Fe: 2.0,
  Cu: 1.4,
  Zn: 1.39,
  Br: 1.85,
  Ag: 1.72,
  I: 1.98,
  Pt: 1.75,
  Au: 1.66,
};

const PAULING_EN: Record<string, number> = {
  H: 2.2,
  Li: 0.98,
  Be: 1.57,
  B: 2.04,
  C: 2.55,
  N: 3.04,
  O: 3.44,
  F: 3.98,
  Na: 0.93,
  Mg: 1.31,
  Al: 1.61,
  Si: 1.9,
  P: 2.19,
  S: 2.58,
  Cl: 3.16,
  K: 0.82,
  Ca: 1.0,
  Fe: 1.83,
  Cu: 1.9,
  Zn: 1.65,
  Br: 2.96,
  I: 2.66,
};

const SUBSHELL_LETTERS = ['s', 'p', 'd', 'f', 'g'];

// --- Hydrogenic Quantum Wavefunction Math ---
function factorial(n: number): number {
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function associatedLaguerre(p: number, k: number, x: number): number {
  if (p <= 0) return 1;
  if (p === 1) return 1 + k - x;
  let lPrev2 = 1;
  let lPrev1 = 1 + k - x;
  for (let j = 2; j <= p; j++) {
    const lCurr = ((2 * j - 1 + k - x) * lPrev1 - (j - 1 + k) * lPrev2) / j;
    lPrev2 = lPrev1;
    lPrev1 = lCurr;
  }
  return lPrev1;
}

function associatedLegendre(l: number, mAbs: number, x: number): number {
  let pmm = 1.0;
  if (mAbs > 0) {
    const somx2 = Math.sqrt(Math.max(0, (1 - x) * (1 + x)));
    let fact = 1.0;
    for (let i = 1; i <= mAbs; i++) {
      pmm *= -fact * somx2;
      fact += 2.0;
    }
  }
  if (l === mAbs) return pmm;
  let pmmp1 = x * (2 * mAbs + 1) * pmm;
  if (l === mAbs + 1) return pmmp1;
  let pll = 0;
  for (let ll = mAbs + 2; ll <= l; ll++) {
    pll = ((2 * ll - 1) * x * pmmp1 - (ll + mAbs - 1) * pmm) / (ll - mAbs);
    pmm = pmmp1;
    pmmp1 = pll;
  }
  return pll;
}

function realSphericalHarmonic(l: number, m: number, theta: number, phi: number): number {
  const mAbs = Math.abs(m);
  const norm = Math.sqrt(
    ((2 * l + 1) / (4 * Math.PI)) * (factorial(l - mAbs) / factorial(l + mAbs))
  );
  const pVal = associatedLegendre(l, mAbs, Math.cos(theta));
  if (m === 0) return norm * pVal;
  if (m > 0) return Math.SQRT2 * norm * pVal * Math.cos(mAbs * phi);
  return Math.SQRT2 * norm * pVal * Math.sin(mAbs * phi);
}

function hydrogenicPsi(n: number, l: number, m: number, r: number, theta: number, phi: number): number {
  const rho = (2 * r) / n;
  const normR = Math.sqrt(
    Math.pow(2 / n, 3) * (factorial(n - l - 1) / (2 * n * factorial(n + l)))
  );
  const radial = normR * Math.exp(-rho * 0.5) * Math.pow(rho, l) * associatedLaguerre(n - l - 1, 2 * l + 1, rho);
  return radial * realSphericalHarmonic(l, m, theta, phi);
}

function createSoftGlowSprite(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.72)');
    grad.addColorStop(0.7, 'rgba(255, 255, 255, 0.18)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function buildOrbitalGroup(nRaw: number, lRaw: number, mRaw: number, scaleFactor: number): THREE.Group {
  const n = Math.max(1, Math.min(5, Math.round(nRaw)));
  const l = Math.max(0, Math.min(n - 1, Math.round(lRaw)));
  const m = Math.max(-l, Math.min(l, Math.round(mRaw)));

  const group = new THREE.Group();
  group.name = 'quantum-orbital';

  // 1. Rejection-sampled 3D probability cloud |psi_{nlm}|^2
  const rMax = n * n * 2.5 + 3.2;
  const preScanSamples = 2600;
  let maxDensity = 1e-9;

  for (let i = 0; i < preScanSamples; i++) {
    const x = (Math.random() * 2 - 1) * rMax;
    const y = (Math.random() * 2 - 1) * rMax;
    const z = (Math.random() * 2 - 1) * rMax;
    const r = Math.hypot(x, y, z);
    if (r < 1e-4 || r > rMax) continue;
    const theta = Math.acos(Math.max(-1, Math.min(1, y / r)));
    const phi = Math.atan2(z, x);
    const psi = hydrogenicPsi(n, l, m, r, theta, phi);
    const dens = Math.pow(Math.abs(psi), 1.45);
    if (dens > maxDensity) maxDensity = dens;
  }

  const targetPoints = 5200;
  const positions = new Float32Array(targetPoints * 3);
  const colors = new Float32Array(targetPoints * 3);
  const posColor = new THREE.Color('#22D3EE'); // Positive phase: Cyan
  const negColor = new THREE.Color('#E879F9'); // Negative phase: Magenta

  const worldScale = (2.6 * scaleFactor) / rMax;
  let accepted = 0;
  let attempts = 0;
  const maxAttempts = targetPoints * 45;

  while (accepted < targetPoints && attempts < maxAttempts) {
    attempts++;
    const x = (Math.random() * 2 - 1) * rMax;
    const y = (Math.random() * 2 - 1) * rMax;
    const z = (Math.random() * 2 - 1) * rMax;
    const r = Math.hypot(x, y, z);
    if (r < 1e-4 || r > rMax) continue;
    const theta = Math.acos(Math.max(-1, Math.min(1, y / r)));
    const phi = Math.atan2(z, x);
    const psi = hydrogenicPsi(n, l, m, r, theta, phi);
    const prob = Math.pow(Math.abs(psi), 1.45) / maxDensity;

    if (Math.random() < prob) {
      const idx = accepted * 3;
      positions[idx] = x * worldScale;
      positions[idx + 1] = y * worldScale;
      positions[idx + 2] = z * worldScale;

      const c = psi >= 0 ? posColor : negColor;
      const intensity = 0.65 + 0.35 * Math.min(1, prob * 1.4);
      colors[idx] = c.r * intensity;
      colors[idx + 1] = c.g * intensity;
      colors[idx + 2] = c.b * intensity;
      accepted++;
    }
  }

  const pointGeom = new THREE.BufferGeometry();
  pointGeom.setAttribute('position', new THREE.BufferAttribute(positions.subarray(0, accepted * 3), 3));
  pointGeom.setAttribute('color', new THREE.BufferAttribute(colors.subarray(0, accepted * 3), 3));

  const spriteTex = createSoftGlowSprite();
  const pointMat = new THREE.PointsMaterial({
    size: 0.14 * scaleFactor,
    map: spriteTex,
    vertexColors: true,
    transparent: true,
    opacity: 0.86,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    sizeAttenuation: true,
  });

  const cloud = new THREE.Points(pointGeom, pointMat);
  group.add(cloud);

  // 2. Smooth translucent angular nodal isosurface lobes r(theta, phi) ~ |Y_{lm}|
  const tSegs = 36;
  const pSegs = 48;
  let maxY = 1e-6;
  for (let ti = 0; ti <= tSegs; ti++) {
    const theta = (ti / tSegs) * Math.PI;
    for (let pi = 0; pi <= pSegs; pi++) {
      const phi = (pi / pSegs) * Math.PI * 2;
      maxY = Math.max(maxY, Math.abs(realSphericalHarmonic(l, m, theta, phi)));
    }
  }

  const buildLobeMesh = (sign: 1 | -1, hexColor: string) => {
    const verts: number[] = [];
    const indices: number[] = [];
    const lobeRadius = 1.65 * scaleFactor;

    for (let ti = 0; ti <= tSegs; ti++) {
      const theta = (ti / tSegs) * Math.PI;
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      for (let pi = 0; pi <= pSegs; pi++) {
        const phi = (pi / pSegs) * Math.PI * 2;
        const yVal = realSphericalHarmonic(l, m, theta, phi);
        const r = yVal * sign > 0 ? (Math.abs(yVal) / maxY) * lobeRadius : 0;
        verts.push(r * sinT * Math.cos(phi), r * cosT, r * sinT * Math.sin(phi));
      }
    }

    for (let ti = 0; ti < tSegs; ti++) {
      for (let pi = 0; pi < pSegs; pi++) {
        const a = ti * (pSegs + 1) + pi;
        const b = a + 1;
        const c = a + (pSegs + 1);
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geom.setIndex(indices);
    geom.computeVertexNormals();

    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(hexColor),
      emissive: new THREE.Color(hexColor),
      emissiveIntensity: 0.25,
      transparent: true,
      opacity: 0.22,
      roughness: 0.15,
      metalness: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    return new THREE.Mesh(geom, mat);
  };

  group.add(buildLobeMesh(1, '#22D3EE'));
  if (l > 0) {
    group.add(buildLobeMesh(-1, '#E879F9'));
  }

  return group;
}

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.Line) {
      obj.geometry.dispose();
      const materials = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of materials) {
        if ('map' in mat && mat.map instanceof THREE.Texture) {
          mat.map.dispose();
        }
        mat.dispose();
      }
    }
  });
}

function createBondSegment(
  start: THREE.Vector3,
  end: THREE.Vector3,
  radius: number,
  material: THREE.Material
): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(end, start);
  const len = dir.length();
  const geom = new THREE.CylinderGeometry(radius, radius, len, 14, 1);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  if (len > 1e-5) {
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  }
  return mesh;
}

export function MolecularViewer3D({
  compound,
  orbitalConfig,
  showDipole = false,
  onSelectCompound,
  height = 460,
}: MolecularViewer3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const webglHostRef = useRef<HTMLDivElement | null>(null);
  const labelCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [renderMode, setRenderMode] = useState<RenderMode>('ball-stick');
  const [autoRotate, setAutoRotate] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [dipoleToggle, setDipoleToggle] = useState(showDipole);
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    setDipoleToggle(showDipole);
  }, [showDipole]);

  // Mutable refs for zero-reinit camera & animation control
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;
  const showLabelsRef = useRef(showLabels);
  showLabelsRef.current = showLabels;
  const dipoleRef = useRef(dipoleToggle);
  dipoleRef.current = dipoleToggle;

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const moleculeGroupRef = useRef<THREE.Group | null>(null);
  const orbitalGroupRef = useRef<THREE.Group | null>(null);
  const dipoleGroupRef = useRef<THREE.Group | null>(null);
  const atomsScreenRef = useRef<Array<{ pos: THREE.Vector3; label: string; color: string }>>([]);
  const dipoleLabelRef = useRef<{ pos: THREE.Vector3; text: string } | null>(null);

  const orbitStateRef = useRef({
    theta: 0.65,
    phi: 1.18,
    radius: 6.2,
    targetTheta: 0.65,
    targetPhi: 1.18,
    targetRadius: 6.2,
    defaultRadius: 6.2,
    isDragging: false,
    lastX: 0,
    lastY: 0,
    pinchDist: 0,
  });

  const resetCamera = useCallback(() => {
    const o = orbitStateRef.current;
    o.targetTheta = 0.65;
    o.targetPhi = 1.18;
    o.targetRadius = o.defaultRadius;
  }, []);

  // Initialize Three.js WebGL context once
  useEffect(() => {
    const host = webglHostRef.current;
    const container = containerRef.current;
    if (!host || !container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL context unavailable on this device.');
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.innerHTML = '';
    host.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(42, 16 / 10, 0.1, 150);
    cameraRef.current = camera;

    // Studio 3-point + rim PBR lighting
    const hemi = new THREE.HemisphereLight('#E0F2FE', '#0F172A', 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFFBEB', 2.0);
    keyLight.position.set(6, 9, 8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#38BDF8', 0.95);
    fillLight.position.set(-8, 2, 5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#A855F7', 1.1);
    rimLight.position.set(0, -5, -9);
    scene.add(rimLight);

    const ambient = new THREE.AmbientLight('#94A3B8', 0.35);
    scene.add(ambient);

    const molGroup = new THREE.Group();
    const orbGroup = new THREE.Group();
    const dipGroup = new THREE.Group();
    scene.add(molGroup);
    scene.add(orbGroup);
    scene.add(dipGroup);
    moleculeGroupRef.current = molGroup;
    orbitalGroupRef.current = orbGroup;
    dipoleGroupRef.current = dipGroup;

    const updateSize = () => {
      const w = Math.max(260, container.clientWidth || 640);
      const h = Math.max(260, height);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();

      const labelCanvas = labelCanvasRef.current;
      if (labelCanvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        labelCanvas.width = Math.round(w * dpr);
        labelCanvas.height = Math.round(h * dpr);
        labelCanvas.style.width = `${w}px`;
        labelCanvas.style.height = `${h}px`;
      }
    };

    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    // Animation loop
    let rafId = 0;
    let lastTime = performance.now();
    const projected = new THREE.Vector3();

    const animate = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const o = orbitStateRef.current;
      if (autoRotateRef.current && !o.isDragging) {
        o.targetTheta += dt * 0.32;
      }

      const damp = 1 - Math.exp(-dt * 10);
      o.theta += (o.targetTheta - o.theta) * damp;
      o.phi += (o.targetPhi - o.phi) * damp;
      o.radius += (o.targetRadius - o.radius) * damp;

      camera.position.set(
        o.radius * Math.sin(o.phi) * Math.sin(o.theta),
        o.radius * Math.cos(o.phi),
        o.radius * Math.sin(o.phi) * Math.cos(o.theta)
      );
      camera.lookAt(0, 0, 0);

      // Gentle orbital breathe animation
      if (orbitalGroupRef.current && orbitalGroupRef.current.children.length > 0) {
        orbitalGroupRef.current.rotation.y += dt * 0.08;
      }

      renderer.render(scene, camera);

      // Draw crisp 2D projected element & dipole labels
      const labelCanvas = labelCanvasRef.current;
      if (labelCanvas) {
        const ctx = labelCanvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const cw = labelCanvas.width / dpr;
          const ch = labelCanvas.height / dpr;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, cw, ch);

          if (showLabelsRef.current && atomsScreenRef.current.length > 0) {
            ctx.font = '700 11px Inter, system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            for (const atom of atomsScreenRef.current) {
              projected.copy(atom.pos).project(camera);
              if (projected.z > 1) continue;
              const sx = (projected.x * 0.5 + 0.5) * cw;
              const sy = (-projected.y * 0.5 + 0.5) * ch;

              ctx.fillStyle = 'rgba(2, 6, 23, 0.72)';
              ctx.beginPath();
              ctx.roundRect(sx - 12, sy - 9, 24, 18, 5);
              ctx.fill();

              ctx.strokeStyle = atom.color;
              ctx.lineWidth = 1;
              ctx.stroke();

              ctx.fillStyle = '#F8FAFC';
              ctx.fillText(atom.label, sx, sy + 0.5);
            }
          }

          if (dipoleRef.current && dipoleLabelRef.current) {
            projected.copy(dipoleLabelRef.current.pos).project(camera);
            if (projected.z <= 1) {
              const sx = (projected.x * 0.5 + 0.5) * cw;
              const sy = (-projected.y * 0.5 + 0.5) * ch;
              ctx.font = '700 11px ui-monospace, SFMono-Regular, monospace';
              const text = dipoleLabelRef.current.text;
              const tw = ctx.measureText(text).width + 14;
              ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
              ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.roundRect(sx - tw * 0.5, sy - 11, tw, 22, 6);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#FDE68A';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(text, sx, sy + 0.5);
            }
          }
        }
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      disposeObject3D(molGroup);
      disposeObject3D(orbGroup);
      disposeObject3D(dipGroup);
      renderer.dispose();
      rendererRef.current = null;
      sceneRef.current = null;
      cameraRef.current = null;
    };
  }, [height]);

  // Rebuild molecule geometry + dipole arrow whenever compound, mode, or dipole toggle changes
  useEffect(() => {
    const molGroup = moleculeGroupRef.current;
    const dipGroup = dipoleGroupRef.current;
    if (!molGroup || !dipGroup) return;

    disposeObject3D(molGroup);
    molGroup.clear();
    disposeObject3D(dipGroup);
    dipGroup.clear();
    atomsScreenRef.current = [];
    dipoleLabelRef.current = null;

    if (!compound || !compound.atoms || compound.atoms.length === 0) {
      orbitStateRef.current.defaultRadius = 5.6;
      orbitStateRef.current.targetRadius = 5.6;
      return;
    }

    // Center coordinates around geometric centroid
    const centroid = new THREE.Vector3();
    for (const a of compound.atoms) {
      centroid.x += a.x;
      centroid.y += a.y;
      centroid.z += a.z;
    }
    centroid.divideScalar(compound.atoms.length);

    const atomMap = new Map<number, { atom: Atom3D; pos: THREE.Vector3; color: string }>();
    let maxDist = 1.2;

    const isWireframe = renderMode === 'wireframe';

    for (const atom of compound.atoms) {
      const pos = new THREE.Vector3(
        atom.x - centroid.x,
        atom.y - centroid.y,
        atom.z - centroid.z
      );
      maxDist = Math.max(maxDist, pos.length());
      const cpkHex = getCPKColor(atom.element);
      atomMap.set(atom.id, { atom, pos, color: cpkHex });

      const covR = COVALENT_RADII[atom.element] ?? 0.78;
      const vdwR = VDW_RADII[atom.element] ?? 1.6;

      let sphereRadius: number;
      if (renderMode === 'space-filling') {
        sphereRadius = vdwR * 0.72;
      } else if (renderMode === 'stick') {
        sphereRadius = 0.14;
      } else if (renderMode === 'wireframe') {
        sphereRadius = Math.max(0.18, covR * 0.34);
      } else {
        sphereRadius = Math.max(0.24, Math.min(0.62, covR * 0.48));
      }

      const geom = new THREE.SphereGeometry(
        sphereRadius,
        isWireframe ? 12 : 28,
        isWireframe ? 10 : 20
      );
      const mat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(cpkHex),
        roughness: isWireframe ? 0.4 : 0.22,
        metalness: isWireframe ? 0.2 : 0.14,
        clearcoat: isWireframe ? 0 : 0.78,
        clearcoatRoughness: 0.16,
        emissive: new THREE.Color(cpkHex),
        emissiveIntensity: isWireframe ? 0.35 : 0.06,
        wireframe: isWireframe,
      });

      const mesh = new THREE.Mesh(geom, mat);
      mesh.position.copy(pos);
      molGroup.add(mesh);

      atomsScreenRef.current.push({
        pos: pos.clone(),
        label: atom.element,
        color: cpkHex,
      });
    }

    // Build accurate single / double / triple / aromatic (1.5) bonds
    if (renderMode !== 'space-filling' && compound.bonds) {
      const baseBondRadius =
        renderMode === 'stick' ? 0.12 : renderMode === 'wireframe' ? 0.045 : 0.085;

      for (const bond of compound.bonds) {
        const a1 = atomMap.get(bond.from);
        const a2 = atomMap.get(bond.to);
        if (!a1 || !a2) continue;

        const p1 = a1.pos;
        const p2 = a2.pos;
        const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
        const dir = new THREE.Vector3().subVectors(p2, p1);
        if (dir.lengthSq() < 1e-6) continue;
        dir.normalize();

        // Compute perpendicular offset basis for multi-order bonds
        const up = Math.abs(dir.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
        const perp = new THREE.Vector3().crossVectors(dir, up).normalize();

        const makeMat = (hex: string) =>
          new THREE.MeshPhysicalMaterial({
            color: new THREE.Color(hex),
            roughness: 0.3,
            metalness: 0.1,
            clearcoat: 0.5,
            wireframe: isWireframe,
          });

        const addSplitCylinder = (offsetVec: THREE.Vector3, radius: number) => {
          const s1 = p1.clone().add(offsetVec);
          const m = mid.clone().add(offsetVec);
          const s2 = p2.clone().add(offsetVec);
          molGroup.add(createBondSegment(s1, m, radius, makeMat(a1.color)));
          molGroup.add(createBondSegment(m, s2, radius, makeMat(a2.color)));
        };

        if (bond.order === 1) {
          addSplitCylinder(new THREE.Vector3(), baseBondRadius);
        } else if (bond.order === 2) {
          const sep = baseBondRadius * 1.35;
          addSplitCylinder(perp.clone().multiplyScalar(sep), baseBondRadius * 0.72);
          addSplitCylinder(perp.clone().multiplyScalar(-sep), baseBondRadius * 0.72);
        } else if (bond.order === 3) {
          const sep = baseBondRadius * 1.7;
          addSplitCylinder(new THREE.Vector3(), baseBondRadius * 0.62);
          addSplitCylinder(perp.clone().multiplyScalar(sep), baseBondRadius * 0.62);
          addSplitCylinder(perp.clone().multiplyScalar(-sep), baseBondRadius * 0.62);
        } else {
          // Aromatic 1.5 bond: solid cylinder + parallel dashed aromatic segments
          const sep = baseBondRadius * 1.28;
          addSplitCylinder(perp.clone().multiplyScalar(sep), baseBondRadius * 0.72);
          const dashCount = 4;
          const dashOffset = perp.clone().multiplyScalar(-sep);
          for (let d = 0; d < dashCount; d++) {
            const t0 = (d + 0.12) / dashCount;
            const t1 = (d + 0.68) / dashCount;
            const ds = new THREE.Vector3().lerpVectors(p1, p2, t0).add(dashOffset);
            const de = new THREE.Vector3().lerpVectors(p1, p2, t1).add(dashOffset);
            const dashColor = t0 < 0.5 ? a1.color : a2.color;
            molGroup.add(createBondSegment(ds, de, baseBondRadius * 0.52, makeMat(dashColor)));
          }
        }
      }
    }

    // Build Dipole Moment 3D Vector Arrow if enabled
    if (dipoleToggle) {
      const dipoleVec = new THREE.Vector3();
      const hasPartial = compound.atoms.some((a) => typeof a.partialCharge === 'number' && Math.abs(a.partialCharge) > 0.01);

      if (hasPartial) {
        for (const entry of atomMap.values()) {
          const q = entry.atom.partialCharge ?? 0;
          // Chemistry dipole points from delta+ toward delta-
          dipoleVec.addScaledVector(entry.pos, -q);
        }
      } else if (compound.bonds && compound.bonds.length > 0) {
        for (const bond of compound.bonds) {
          const a1 = atomMap.get(bond.from);
          const a2 = atomMap.get(bond.to);
          if (!a1 || !a2) continue;
          const en1 = PAULING_EN[a1.atom.element] ?? 2.2;
          const en2 = PAULING_EN[a2.atom.element] ?? 2.2;
          const bondDir = new THREE.Vector3().subVectors(a2.pos, a1.pos);
          dipoleVec.addScaledVector(bondDir, en2 - en1);
        }
      }

      const rawMag = dipoleVec.length();
      const debyeProp = compound.properties?.dipole_moment;
      const effectiveDebye =
        typeof debyeProp === 'number' ? debyeProp : Number((rawMag * 1.45).toFixed(2));

      if (rawMag > 0.04 || (typeof debyeProp === 'number' && debyeProp > 0.05)) {
        const dir =
          rawMag > 0.04 ? dipoleVec.clone().normalize() : new THREE.Vector3(0, 1, 0);
        const arrowLen = Math.max(1.7, Math.min(3.4, maxDist * 1.25));
        const start = dir.clone().multiplyScalar(-arrowLen * 0.45);
        const end = dir.clone().multiplyScalar(arrowLen * 0.55);

        const dipoleMat = new THREE.MeshPhysicalMaterial({
          color: new THREE.Color('#F59E0B'),
          emissive: new THREE.Color('#F59E0B'),
          emissiveIntensity: 0.45,
          roughness: 0.25,
        });

        // Shaft
        dipGroup.add(createBondSegment(start, end.clone().addScaledVector(dir, -0.32), 0.055, dipoleMat));

        // Arrowhead cone
        const coneGeom = new THREE.ConeGeometry(0.16, 0.42, 16);
        const cone = new THREE.Mesh(coneGeom, dipoleMat);
        cone.position.copy(end).addScaledVector(dir, -0.14);
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        dipGroup.add(cone);

        // Positive-tail cross bar (standard chemistry dipole symbol +--->)
        const up = Math.abs(dir.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
        const crossAxis = new THREE.Vector3().crossVectors(dir, up).normalize();
        const crossPos = start.clone().addScaledVector(dir, 0.25);
        dipGroup.add(
          createBondSegment(
            crossPos.clone().addScaledVector(crossAxis, -0.24),
            crossPos.clone().addScaledVector(crossAxis, 0.24),
            0.045,
            dipoleMat
          )
        );

        dipoleLabelRef.current = {
          pos: end.clone().addScaledVector(dir, 0.35),
          text: `μ = ${effectiveDebye.toFixed(2)} D`,
        };
      }
    }

    const idealRadius = Math.max(4.4, Math.min(14, maxDist * 2.55 + 2.2));
    orbitStateRef.current.defaultRadius = idealRadius;
    orbitStateRef.current.targetRadius = idealRadius;
  }, [compound, renderMode, dipoleToggle]);

  // Rebuild 3D quantum orbital wavefunction cloud whenever orbitalConfig changes
  useEffect(() => {
    const orbGroup = orbitalGroupRef.current;
    if (!orbGroup) return;

    disposeObject3D(orbGroup);
    orbGroup.clear();

    if (!orbitalConfig || !orbitalConfig.visible) return;

    const scale = compound && compound.atoms.length > 0 ? 1.1 : 1.35;
    const built = buildOrbitalGroup(orbitalConfig.n, orbitalConfig.l, orbitalConfig.m, scale);
    orbGroup.add(built);
  }, [orbitalConfig, compound]);

  // Pointer & Wheel orbit/zoom interactions
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const o = orbitStateRef.current;
    o.isDragging = true;
    o.lastX = e.clientX;
    o.lastY = e.clientY;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const o = orbitStateRef.current;
    if (!o.isDragging) return;
    const dx = e.clientX - o.lastX;
    const dy = e.clientY - o.lastY;
    o.lastX = e.clientX;
    o.lastY = e.clientY;
    o.targetTheta -= dx * 0.0085;
    o.targetPhi = Math.max(0.14, Math.min(Math.PI - 0.14, o.targetPhi - dy * 0.0085));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    orbitStateRef.current.isDragging = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const o = orbitStateRef.current;
    o.targetRadius = Math.max(2.0, Math.min(22, o.targetRadius + e.deltaY * 0.006));
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const o = orbitStateRef.current;
      if (o.pinchDist > 0) {
        const delta = o.pinchDist - dist;
        o.targetRadius = Math.max(2.0, Math.min(22, o.targetRadius + delta * 0.02));
      }
      o.pinchDist = dist;
    }
  };

  const handleTouchEnd = () => {
    orbitStateRef.current.pinchDist = 0;
  };

  const orbitalLabel =
    orbitalConfig?.visible
      ? `${orbitalConfig.n}${SUBSHELL_LETTERS[orbitalConfig.l] ?? 'g'} (m=${orbitalConfig.m >= 0 ? `+${orbitalConfig.m}` : orbitalConfig.m})`
      : null;

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onDoubleClick={resetCamera}
      onWheel={handleWheel}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="relative w-full rounded-xl overflow-hidden border border-slate-700/70 bg-gradient-to-br from-slate-950 via-[#081226] to-slate-950 shadow-2xl select-none touch-none cursor-grab active:cursor-grabbing"
      style={{ height: `${height}px` }}
    >
      {/* WebGL Mount */}
      <div ref={webglHostRef} className="absolute inset-0" />

      {/* Synchronized HiDPI 2D Atom & Dipole Labels Overlay */}
      <canvas
        ref={labelCanvasRef}
        className="pointer-events-none absolute inset-0"
      />

      {/* WebGL Unavailable Graceful Fallback */}
      {webglError && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-950/90 p-6">
          <div className="max-w-sm rounded-xl border border-amber-500/40 bg-slate-900/90 p-5 text-center">
            <AlertCircle className="w-8 h-8 text-amber-400 mx-auto mb-2" />
            <div className="text-sm font-semibold text-white">3D WebGL Renderer Unavailable</div>
            <p className="text-xs text-slate-400 mt-1">{webglError}</p>
            {compound && (
              <div className="mt-3 rounded-lg bg-slate-950/80 p-3 text-left text-xs text-slate-300">
                <div className="font-bold text-cyan-300">{compound.name} ({compound.formula})</div>
                <div className="mt-1">Geometry: {compound.geometry ?? 'N/A'}</div>
                <div>Atoms: {compound.atoms.length} • Bonds: {compound.bonds.length}</div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Empty State when neither compound nor orbital is active */}
      {!webglError && !compound && !orbitalConfig?.visible && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="rounded-xl border border-slate-700/60 bg-slate-950/75 backdrop-blur-md px-5 py-4 text-center max-w-xs">
            <Sparkles className="w-6 h-6 text-cyan-400 mx-auto mb-1.5" />
            <div className="text-sm font-medium text-slate-200">3D Molecular &amp; Orbital Studio</div>
            <div className="text-xs text-slate-400 mt-1">
              Select a compound or enable a quantum orbital wavefunction to inspect in interactive 3D.
            </div>
          </div>
        </div>
      )}

      {/* Top-Left Molecule / Orbital Identity Card */}
      <div className="pointer-events-none absolute top-3 left-3 flex flex-col gap-1.5 max-w-[270px]">
        {compound && (
          <div className="rounded-lg bg-slate-950/80 backdrop-blur-md border border-slate-700/60 px-3 py-2 shadow-lg">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-bold text-white truncate">{compound.name}</span>
              <span className="text-xs font-mono font-semibold text-cyan-300 shrink-0">
                {compound.formula}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-400">
              {compound.geometry && <span>{compound.geometry}</span>}
              <span>{compound.molecular_weight.toFixed(2)} g/mol</span>
              <span>{compound.atoms.length} atoms</span>
            </div>
            {onSelectCompound && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCompound(compound.id);
                }}
                className="pointer-events-auto mt-1.5 text-[11px] font-medium text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
              >
                Inspect in Studio
              </button>
            )}
          </div>
        )}

        {orbitalLabel && (
          <div className="inline-flex items-center gap-2 rounded-lg bg-slate-950/80 backdrop-blur-md border border-cyan-500/40 px-3 py-1.5 text-xs text-slate-200">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span className="font-mono font-semibold text-cyan-200">ψ {orbitalLabel}</span>
            <span className="flex items-center gap-1 text-[10px] text-slate-400">
              <span className="w-2 h-2 rounded-full bg-cyan-400" />+
              <span className="w-2 h-2 rounded-full bg-fuchsia-400 ml-1" />−
            </span>
          </div>
        )}
      </div>

      {/* Top-Right Rendering Mode & View Controls */}
      <div className="absolute top-3 right-3 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1 rounded-lg bg-slate-950/85 backdrop-blur-md border border-slate-700/70 p-1 shadow-lg">
          {(
            [
              { id: 'ball-stick', label: 'Ball & Stick' },
              { id: 'space-filling', label: 'CPK' },
              { id: 'stick', label: 'Stick' },
              { id: 'wireframe', label: 'Wire' },
            ] as Array<{ id: RenderMode; label: string }>
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setRenderMode(mode.id)}
              className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors ${
                renderMode === mode.id
                  ? 'bg-cyan-500/25 text-cyan-200 border border-cyan-400/40'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/80 border border-transparent'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 rounded-lg bg-slate-950/80 backdrop-blur-md border border-slate-700/70 p-1 shadow-lg">
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`p-1.5 rounded-md transition-colors ${
              showLabels
                ? 'bg-cyan-500/20 text-cyan-300'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="Toggle 3D Element Labels"
            aria-label="Toggle 3D Element Labels"
          >
            <Tag className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setDipoleToggle((v) => !v)}
            className={`p-1.5 rounded-md transition-colors ${
              dipoleToggle
                ? 'bg-amber-500/20 text-amber-300'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title="Toggle Molecular Dipole Moment Arrow"
            aria-label="Toggle Molecular Dipole Moment Arrow"
          >
            <Compass className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`p-1.5 rounded-md transition-colors ${
              autoRotate
                ? 'bg-emerald-500/20 text-emerald-300'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
            title={autoRotate ? 'Pause Auto-Rotate' : 'Enable Auto-Rotate'}
            aria-label="Toggle Auto-Rotate"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={resetCamera}
            className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
            title="Reset Camera (or Double-Click)"
            aria-label="Reset Camera"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom Interactive Controls Legend */}
      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 rounded-full bg-slate-950/75 backdrop-blur-md border border-slate-700/50 px-3.5 py-1 text-[11px] text-slate-300 whitespace-nowrap">
        <Layers className="w-3 h-3 text-cyan-400" />
        <span>Drag to orbit • Scroll / pinch to zoom • Double-click to reset</span>
      </div>
    </div>
  );
}
