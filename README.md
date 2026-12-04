<div align="center">

<img src="docs/assets/hero-banner.png" alt="Quantum Chemistry Laboratory — Interactive Molecular, Spectroscopy, Quantum & WebXR Simulator" width="100%" />

<br />

<img src="public/branding/logo-mark.svg" alt="Quantum Chemistry Laboratory Logo" width="76" height="76" />

# Quantum Chemistry Laboratory

**An offline-first, research-grade interactive chemistry workbench featuring 118 elements, 101 3D molecules, borosilicate glassware reaction physics, multi-modal spectroscopy, 3D quantum orbitals, pH & electrochemistry, organic mechanisms, ML reaction prediction, real-time collaboration, guided missions, and Meta Quest 3 WebXR VR/AR.**

[![React 18](https://img.shields.io/badge/React-18.3-61DAFB?style=flat-square&logo=react&logoColor=050914)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.5_Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL2_%2F_PBR-049EF4?style=flat-square&logo=threedotjs&logoColor=white)](https://threejs.org/)
[![WebXR Quest 3](https://img.shields.io/badge/WebXR-Meta_Quest_3_VR%2FAR-10B981?style=flat-square&logo=meta&logoColor=white)](#-meta-quest-3-webxr-vr--ar-passthrough)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Vite](https://img.shields.io/badge/Vite-5.4-8B5CF6?style=flat-square&logo=vite&logoColor=white)](https://vitejs.dev/)
[![Offline-First](https://img.shields.io/badge/Mode-Offline--First_%2B_Optional_Supabase-22D3EE?style=flat-square)](#-installation--quickstart)
[![MIT License](https://img.shields.io/badge/License-MIT-FBBF24?style=flat-square)](LICENSE)

[Features](#-feature-highlights) · [Live Screenshots](#-visual-gallery) · [Architecture](#-architecture) · [Installation](#-installation--quickstart) · [Meta Quest 3 WebXR](#-meta-quest-3-webxr-vr--ar-passthrough) · [Full Usage Guide](docs/USAGE_GUIDE.md) · [Roadmap](#-roadmap)

</div>

---

## Overview

**Quantum Chemistry Laboratory v2.0** transforms browser-based chemistry education and exploration into a cohesive **10-workbench scientific simulator**. Every scientific dataset—all **118 NIST/IUPAC elements**, **101 curated 3D compounds**, **18 curated lab recipes**, **20 standard electrochemical half-cells**, **16 organic functional groups**, **8 animated reaction mechanisms**, and **8 interactive guided missions**—ships locally inside the application for **instant, zero-config offline operation**, with optional Supabase cloud sync and Realtime collaboration when configured.

<p align="center">
  <img src="docs/assets/feature-showcase-lab.png" alt="Quantum Chemistry Laboratory 4-Workbench Showcase" width="100%" />
</p>

---

## Feature Highlights

### Core Laboratory & Upgraded Physics
- **IUPAC-Accurate 118-Element Periodic Table:** Full 18-column grid with properly positioned lanthanide (`La–Lu`) and actinide (`Ac–Lr`) rows, live search, 9 category/phase/flame/radioactive filters, non-overlapping top property inspector, and one-click jump into the Quantum Lab.
- **High-Fidelity Borosilicate Reaction Vessel:** HiDPI 60 FPS canvas featuring graduated glassware, specular Fresnel glass reflections, animated sloshing liquid meniscus, induction hotplate (`T > 330 K`), cryo Peltier frost mist (`T < 250 K`), interactive click-and-drag vortex stirring, phase-aware particle physics, and procedural Web Audio laboratory cues (muted by default).
- **Deterministic Thermodynamics & Kinetics Engine:** Combines elements and compounds across 19 curated reactions plus general binary synthesis with IUPAC formula ordering, atmosphere/pressure awareness, balanced equations, $\Delta H^\circ$, $\Delta S^\circ$, $\Delta G^\circ$, Arrhenius rate constants $k$, clamped $\Delta T$, phase transitions, safety advisories, and **18 one-click recipes** (including *Thermite*, *Table Salt Synthesis*, *Oxyhydrogen Ignition*, *Haber-Bosch*, *Potassium + Water*, and *Fischer Esterification*).

### All 10 Interactive Workbenches
| # | Workbench | Highlights |
| :-: | :--- | :--- |
| 1 | **Reaction Lab** | 118-element Periodic Table, 101-compound reactant selector, environmental parameter controls (`0–5000 K`, `0.1–100 atm`, `0.1–100 L`, 5 atmospheres, multi-unit switcher), live borosilicate vessel, inline ML pre-reaction forecast, and 18 curated recipes. |
| 2 | **3D Molecular Studio** | Three.js PBR (`MeshPhysicalMaterial`) WebGL2 viewer for **101 3D compounds** with **Ball & Stick**, **Space-Filling CPK**, **Stick**, and **Wireframe** modes, split-colored single/double/triple/aromatic bonds, 3D dipole vectors ($\vec{\mu}$), projected element labels, and thermodynamic/GHS cards. |
| 3 | **Multi-Modal Spectroscopy** | 6 analytical modes: IUPAC-inverted **FT-IR (`4000 → 400 cm⁻¹`)**, **UV-Vis Absorption** (with visible rainbow bar & perceived color swatch), **¹H NMR**, **¹³C NMR**, **Mass Spectrometry (MS)** (M⁺, M+1, M+2 Cl/Br isotopes, named fragments), and **Atomic Emission / Flame Spectroscope (`380–780 nm`)** with clickable peak assignments. |
| 4 | **Quantum Mechanics Lab** | Interactive 3D real hydrogenic wavefunctions $\psi_{nlm}(r,\theta,\phi)$ with selectable quantum numbers $(n, l, m)$, Monte Carlo probability clouds + translucent $\pm$ nodal lobes, Madelung Aufbau spin-box diagrams (with Cr/Cu/Mo/Pd/Ag/Pt/Au exceptions), Slater $Z_{\text{eff}}$, MO energy ladder with HOMO–LUMO gap & $\lambda_{\text{ex}}$, bond order, and VSEPR geometry. |
| 5 | **pH & Electrochemistry** | Exact charge-balance titration curves with animated Universal Indicator beaker, Henderson–Hasselbalch buffer designer, and interactive Galvanic/Electrolytic Cell builder across **20 standard half-cells** with live Nernst potential sliders, $\Delta G = -nFE$, $K_{\text{eq}}$, animated electron-flow & salt-bridge SVG, and Faraday electroplating calculator. |
| 6 | **Organic Chemistry Lab** | **8 animated reaction mechanisms** (`SN2`, `SN1`, `E2`, `E1`, `Fischer Esterification`, `Markovnikov Addition`, `Combustion`, `Free-Radical Polymerization`) with reaction-coordinate energy profiles, live **16-group functional group detector**, interactive **IUPAC name builder**, and constitutional / $E/Z$ / $R/S$ / chair-boat isomer explorer. |
| 7 | **ML Reaction Predictor** | Physicochemical descriptor model ($\Delta\chi$, $\Delta E^\circ$, $RT/E_a$, ionization energy, $pK_a$, catalyst & pressure) producing softmax reaction-class probabilities, spontaneity & yield gauges, predicted products, optimal operating conditions, and SHAP-style feature importance attributions. |
| 8 | **VR / AR Lab (Meta Quest 3)** | Native Three.js WebXR (`immersive-vr` and `immersive-ar` color passthrough) + full desktop 3D preview. Batched `InstancedMesh` PBR molecule holograms (`<30` draw calls, targeting 90 Hz), controller grab/rotate/squeeze-scale, toggleable 3D orbital shells, glowing 3D reaction chamber, and ray-clickable diegetic VR HUD. |
| 9 | **Collaborate** | Zero-config real-time multi-tab sync via `BroadcastChannel` plus optional Supabase Realtime rooms, live researcher presence badges, vessel snapshot broadcast, activity log, shareable `#lab=` URL snapshots, and JSON experiment export/import. |
| 10 | **Guided Tutorials** | **8 structured laboratory missions** with theory cards, safety advisories, a persistent floating `TutorialOverlay` that live-validates real actions across workbenches, inline knowledge-check quizzes, and persisted mastery progress. |

---

## Visual Gallery

All screenshots below are real captures from the running application (verified at `1440×900` on desktop WebGL2 and `1280×670` live on Meta Quest 3 Horizon OS):

<table>
  <tr>
    <td width="50%">
      <img src="docs/assets/screenshots/reaction-lab.png" alt="Reaction Lab — Thermite Simulation" width="100%" />
      <p align="center"><b>1. Reaction Lab</b> — Mid-reaction Thermite vessel with flame physics, periodic table &amp; thermodynamics</p>
    </td>
    <td width="50%">
      <img src="docs/assets/screenshots/3d-molecular-studio.png" alt="3D Molecular Studio — Caffeine PBR Model" width="100%" />
      <p align="center"><b>2. 3D Molecular Studio</b> — PBR Caffeine (<code>C₈H₁₀N₄O₂</code>) with dipole vector &amp; 101-compound browser</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/assets/screenshots/spectroscopy.png" alt="Multi-Modal Spectroscopy — FT-IR, UV-Vis, NMR, MS, Emission" width="100%" />
      <p align="center"><b>3. Spectroscopy Suite</b> — IUPAC <code>4000 → 400 cm⁻¹</code> FT-IR, UV-Vis, ¹H/¹³C NMR, MS &amp; Atomic Emission</p>
    </td>
    <td width="50%">
      <img src="docs/assets/screenshots/quantum-lab.png" alt="Quantum Lab — 3D Hydrogenic Orbital & MO Ladder" width="100%" />
      <p align="center"><b>4. Quantum Lab</b> — Interactive 3D <code>3d_z²</code> wavefunction lobes, Aufbau spins &amp; HOMO–LUMO ladder</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/assets/screenshots/ph-electrochem.png" alt="pH Titration & Electrochemistry Simulator" width="100%" />
      <p align="center"><b>5. pH &amp; Electrochemistry</b> — Charge-balance titration curves, indicator beaker &amp; galvanic/electrolytic cells</p>
    </td>
    <td width="50%">
      <img src="docs/assets/screenshots/organic-lab.png" alt="Organic Chemistry Mechanisms & Isomers" width="100%" />
      <p align="center"><b>6. Organic Lab</b> — Animated SN2/E2/Esterification pathways, functional group detector &amp; E/Z + R/S isomers</p>
    </td>
  </tr>
  <tr>
    <td width="50%">
      <img src="docs/assets/screenshots/ml-predictor.png" alt="ML Reaction Predictor with SHAP Feature Attributions" width="100%" />
      <p align="center"><b>7. ML Reaction Predictor</b> — Softmax reaction probabilities, yield gauges &amp; SHAP feature weights</p>
    </td>
    <td width="50%">
      <img src="docs/assets/screenshots/vr-ar-lab.png" alt="WebXR VR / AR Spatial Chemistry Lab" width="100%" />
      <p align="center"><b>8. VR / AR Lab (Desktop 3D Preview)</b> — Spatial hologram bench, 3D reaction chamber &amp; diegetic VR HUD</p>
    </td>
  </tr>
</table>

<p align="center">
  <img src="docs/assets/screenshots/quest3-live.png" alt="Live Meta Quest 3 Browser WebXR Verification Capture" width="90%" />
  <br />
  <em><b>Live on Meta Quest 3 Hardware</b> (<code>OculusBrowser/157</code>, Adreno 740, 90 FPS) — <code>WebXR API: Ready</code>, <code>immersive-vr</code> &amp; <code>immersive-ar</code> Passthrough both supported with zero errors.</em>
</p>

---

## Architecture

<p align="center">
  <img src="docs/assets/architecture-overview.png" alt="Quantum Chemistry Laboratory 3-Layer System Architecture" width="100%" />
</p>

### Project Structure

```text
Chemistry_Lab_Sim/
├── docs/
│   ├── USAGE_GUIDE.md                  # Complete 10-workbench step-by-step manual
│   └── assets/
│       ├── hero-banner.png             # README flagship hero artwork
│       ├── feature-showcase-lab.png    # 4-workbench feature overview graphic
│       ├── architecture-overview.png   # 3-layer system architecture diagram
│       ├── webxr-quest3-guide.png      # Meta Quest 3 WebXR setup & spatial guide
│       └── screenshots/                # Verified desktop & live Quest 3 screenshots
├── public/
│   ├── favicon.svg                     # Vector browser favicon
│   ├── favicon-16x16.png               # 16×16 PNG favicon
│   ├── favicon-32x32.png               # 32×32 PNG favicon
│   ├── apple-touch-icon.png            # 180×180 iOS/Safari touch icon
│   ├── icon-192.png & icon-512.png     # PWA maskable app icons
│   ├── site.webmanifest                # Progressive Web App manifest
│   └── branding/
│       ├── logo-mark.svg               # 512×512 emblem vector
│       ├── logo-wordmark.svg           # Header lockup wordmark
│       └── og-banner.png               # Open Graph / Twitter social preview card
├── src/
│   ├── App.tsx                         # 10-workbench shell, URL snapshot & collab router
│   ├── main.tsx                        # React DOM entry point
│   ├── index.css                       # Obsidian-slate scientific design tokens
│   ├── types/
│   │   └── chemistry.ts                # Shared domain contracts & simulation types
│   ├── data/
│   │   ├── elements.ts                 # 118 NIST/IUPAC elements + emission spectral lines
│   │   ├── compounds.ts                # 101 curated 3D compounds (atoms, bonds, ΔHf°, GHS)
│   │   ├── recipes.ts                  # 18 curated chemical reaction recipes
│   │   └── tutorials.ts                # 8 interactive guided laboratory missions
│   ├── lib/
│   │   ├── dataStore.ts                # Offline-first store + optional Supabase sync
│   │   ├── supabase.ts                 # Safe optional Supabase client (never throws offline)
│   │   ├── chemistryEngine.ts          # Stoichiometry, thermodynamics, kinetics & phases
│   │   ├── visualizationEngine.ts      # 60 FPS 2D borosilicate vessel & particle physics
│   │   ├── spectroscopyEngine.ts       # FT-IR, UV-Vis, ¹H/¹³C NMR, MS & atomic emission
│   │   ├── quantumEngine.ts            # Aufbau, Slater Zeff, 3D ψ_nlm orbitals & MO theory
│   │   ├── pHEngine.ts                 # Charge-balance titrations, buffers & 20 half-cells
│   │   ├── organicEngine.ts            # 16 functional groups, 8 mechanisms & stereoisomers
│   │   ├── mlReactionPredictor.ts      # Descriptor-based softmax predictor + SHAP weights
│   │   ├── collaborationEngine.ts      # BroadcastChannel + Supabase Realtime & URL sync
│   │   ├── soundEngine.ts              # Procedural Web Audio API lab effects (opt-in)
│   │   ├── elementColors.ts            # CPK atomic colors & RGB helpers
│   │   └── unitConversions.ts          # K/°C/°F, atm/Pa/kPa/bar/psi/mmHg, L/mL/gal, g/kg/oz
│   └── components/
│       ├── Laboratory.tsx              # Reaction Lab workbench
│       ├── PeriodicTable.tsx           # IUPAC 118-element interactive periodic table
│       ├── VisualizationCanvas.tsx     # Interactive HiDPI vessel canvas & telemetry HUD
│       ├── ParameterControls.tsx       # Environmental presets, sliders & unit switchers
│       ├── RecipesBook.tsx             # 18 searchable recipes with Load & Load-and-React
│       ├── MoleculeLibrary.tsx         # 101-compound 3D Studio browser & inspector
│       ├── MolecularViewer3D.tsx       # Three.js PBR molecule + 3D orbital WebGL2 viewer
│       ├── SpectroscopyViewer.tsx      # 6-mode analytical spectroscopy workbench
│       ├── QuantumLab.tsx              # 3D orbitals, Aufbau spins & MO ladder workbench
│       ├── pHSimulator.tsx             # Titration, buffer & electrochemistry workbench
│       ├── OrganicLab.tsx              # Mechanisms, functional groups & isomer workbench
│       ├── MLPredictorPanel.tsx        # ML reaction forecast & SHAP workbench
│       ├── WebXRLab.tsx                # Meta Quest 3 VR/AR spatial bench + desktop preview
│       ├── CollaborationPanel.tsx      # Multi-user rooms, presence, URL & JSON snapshots
│       ├── TutorialMode.tsx            # 8 guided missions & mastery tracker
│       └── TutorialOverlay.tsx         # Live cross-tab action validator & quiz overlay
├── supabase/
│   └── migrations/                     # Optional PostgreSQL schema & RLS migrations
├── index.html                          # Custom favicons, PWA manifest & OG metadata
├── vite.config.ts                      # Host/port config + React/Three.js chunk splitting
├── CHANGELOG.md                        # v2.0.0 & v1.0.0 release notes
├── CONTRIBUTING.md                     # Contributor workflow & scientific guidelines
└── LICENSE                             # MIT License
```

---

## Installation & Quickstart

### Prerequisites
- **Node.js 18+** and **npm 9+**
- Modern browser with **WebGL2** enabled (Chrome, Edge, Firefox, Safari, or Meta Quest Browser)

### Zero-Config Offline-First Quickstart (Recommended)

No `.env` file, API keys, or external database are required to run every single workbench:

```bash
# 1. Clone the repository
git clone https://github.com/Strongfabandrepair/Chemistry_Lab_Sim.git
cd Chemistry_Lab_Sim

# 2. Install dependencies
npm install

# 3. Start the development server
npm run dev
```

Open **[http://localhost:5173](http://localhost:5173)** in your browser. Saved experiments, custom recipes, and tutorial progress persist automatically in `localStorage`, and multi-tab collaboration syncs automatically over `BroadcastChannel`.

### Optional: Supabase Cloud Sync & Cross-Device Realtime

If you want cloud-persisted experiments and cross-device Realtime rooms:

1. Create a free project at [supabase.com](https://supabase.com).
2. Copy the example environment file and add your project credentials:
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```
3. Run the SQL migrations in `supabase/migrations/` in chronological order via the Supabase SQL Editor or CLI.
4. Restart `npm run dev`. The header status pill will automatically switch from **Offline Ready** to **Cloud Synced**.

---

## Meta Quest 3 WebXR (VR & AR Passthrough)

<p align="center">
  <img src="docs/assets/webxr-quest3-guide.png" alt="Meta Quest 3 WebXR Setup and Spatial Mixed-Reality Lab Guide" width="100%" />
</p>

Because Quest Browser treats `http://localhost:5173` as a **secure context** (`window.isSecureContext === true`), USB port forwarding via `adb reverse` unlocks full **`immersive-vr`** and **`immersive-ar` (Color Passthrough)** WebXR sessions with **zero self-signed SSL certificates required**.

### Tested USB Quickstart (Meta Quest 3 / Horizon OS)

1. Connect your Meta Quest 3 via USB-C with Developer Mode enabled.
2. Start the dev server (or production preview) on port `5173`:
   ```bash
   npm run dev
   # Or test the production bundle:
   # npm run build && npx vite preview --port 5173 --host
   ```
3. Forward port `5173` to the headset using either the Meta VR CLI (`metavr`) or standard `adb`:
   ```bash
   # Using Meta VR CLI (recommended)
   metavr adb reverse tcp:5173 tcp:5173

   # Or using standard Android Platform Tools
   adb reverse tcp:5173 tcp:5173
   ```
4. Open **Meta Quest Browser** on the headset and navigate to:
   ```text
   http://localhost:5173/
   ```
   *(With `metavr`, you can launch it directly from your desktop: `metavr device browser "http://localhost:5173/"`)*
5. Switch to the **VR / AR Lab** tab and select:
   - **Enter VR Lab (Quest 3)** for the dark spatial observatory bench, or
   - **Enter AR Passthrough (Quest 3)** to float 3D PBR molecules and the glowing reaction chamber directly over your real desk.

### In-Headset Spatial Controls
- **Trigger / Pinch on 3D HUD:** Ray-click `Prev Mol`, `Next Mol`, `Trigger Reaction`, `Orbital Shell`, or `Reset Bench`.
- **Grip / Grab Molecule:** Grab and rotate the floating PBR molecule in 6-DoF space.
- **Squeeze / Two-Hand Scale:** Scale the molecular hologram for detailed bond and orbital inspection.

---

## Usage Quickstart

1. **Run a Classic Reaction:** In **Reaction Lab**, open **Recipes**, choose **Aluminothermic Thermite (`Al + Fe₂O₃`)** or **Table Salt Synthesis (`Na + Cl₂`)**, and click **Load & React**. Drag inside the borosilicate flask to stir the vortex and watch real-time thermodynamics and flame physics.
2. **Inspect 3D Molecules & Spectra:** Open **3D Studio**, select **Caffeine (`C₈H₁₀N₄O₂`)** or **Ethanol (`C₂H₅OH`)**, toggle **Ball & Stick / CPK / Dipole**, then click **Analyze Spectrum** to jump straight into IUPAC FT-IR, UV-Vis, NMR, and Mass Spec.
3. **Explore Quantum Orbitals:** Open **Quantum Lab**, pick any of the 118 elements or 101 compounds, switch quantum numbers $(n, l, m)$ (e.g., `3d_z²`, `3d_x²-y²`, `4f`), and inspect the HOMO–LUMO energy ladder.
4. **Learn with Guided Missions:** Open **Tutorials** and launch **Ionic Bonding & Table Salt Synthesis** — a floating overlay tracks your real clicks, temperature changes, reaction runs, and quiz checkpoints across tabs.

For a complete, illustrated walkthrough of all 10 workbenches, keyboard/pointer tips, and troubleshooting, read the **[Full Usage Guide (`docs/USAGE_GUIDE.md`)](docs/USAGE_GUIDE.md)**.

---

## Roadmap

All 10 original v1.0 roadmap milestones are **complete and shipped in v2.0.0**:

- [x] **3D molecular structure visualization** — Three.js PBR WebGL2 viewer with 4 render modes, bond-order geometry, labels, and 3D dipole vectors
- [x] **Advanced spectroscopy simulations** — IUPAC FT-IR (`4000 → 400 cm⁻¹`), UV-Vis, ¹H NMR, ¹³C NMR, Mass Spec, and Atomic Emission
- [x] **Quantum mechanical calculations** — 3D hydrogenic wavefunctions $\psi_{nlm}$, Madelung Aufbau spin boxes, Slater $Z_{\text{eff}}$, and MO HOMO–LUMO diagrams
- [x] **Multi-user collaborative experiments** — Live `BroadcastChannel` + optional Supabase Realtime rooms, presence, URL `#lab=` snapshots, and JSON export/import
- [x] **VR/AR visualization modes** — Hardware-verified Meta Quest 3 WebXR (`immersive-vr` & `immersive-ar` passthrough) with 6-DoF manipulation and diegetic HUD
- [x] **Machine learning for reaction prediction** — Physicochemical descriptor softmax classifier, spontaneity/yield gauges, and SHAP-style feature attributions
- [x] **Expanded compound database** — 101 curated 3D compounds across inorganic, organic, biomolecular, and pharmaceutical classes
- [x] **pH and electrochemistry simulations** — Exact charge-balance titration curves, Henderson–Hasselbalch buffers, 20 standard half-cells, Nernst & Faraday solvers
- [x] **Organic chemistry support** — 8 animated mechanisms, reaction-coordinate energy profiles, 16-group functional group detector, IUPAC builder, and isomer explorer
- [x] **Educational mode with tutorials** — 8 guided interactive missions with live cross-workbench action validation and knowledge-check quizzes

---

## Development Scripts

```bash
npm run dev        # Start Vite dev server on http://localhost:5173 (host: true)
npm run typecheck  # Strict TypeScript check (tsc --noEmit -p tsconfig.app.json)
npm run lint       # Run ESLint across the entire repository
npm run build      # Build optimized production bundle (with React & Three.js chunks)
npm run preview    # Preview production bundle on http://localhost:4173
```

---

## Contributing

Contributions are warmly welcomed! Please review **[CONTRIBUTING.md](CONTRIBUTING.md)** for setup steps, scientific accuracy standards, and our pre-PR verification checklist.

## License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

## Support

- **Issues & Feature Requests:** [GitHub Issues](https://github.com/Strongfabandrepair/Chemistry_Lab_Sim/issues)
- **Release History:** [CHANGELOG.md](CHANGELOG.md)
- **Contact:** fameous22@gmail.com

---

<div align="center">
  Built with React 18, TypeScript, Three.js, WebXR &amp; Tailwind CSS — an offline-first quantum chemistry laboratory for education, exploration, and spatial computing.
</div>
