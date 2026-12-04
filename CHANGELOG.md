# Changelog

All notable changes to the **Quantum Chemistry Laboratory** project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.0.0] - 2026-12-04

### Added — All 10 Roadmap Milestones Completed
- **Offline-First Architecture & Data Core (`src/data/`, `src/lib/dataStore.ts`):**
  - Full zero-config offline operation with `localStorage` persistence and graceful optional Supabase cloud sync (`src/lib/supabase.ts` never throws when `.env` is absent).
  - **118 NIST/IUPAC elements** enriched with CPK colors, covalent radii, valence counts, flame colors, and atomic emission spectral lines (`src/data/elements.ts`).
  - **101 curated 3D compounds** with explicit 3D atom coordinates, bond orders, $\Delta H_f^\circ$, $S^\circ$, $\Delta G_f^\circ$, $pK_a/pK_b$, dipole moments, phases, and GHS hazards (`src/data/compounds.ts`).
  - **18 curated recipes** spanning Synthesis, Combustion, Oxidation, Acid-Base, Precipitation, Redox, Decomposition, and Organic Esterification (`src/data/recipes.ts`).
  - **8 interactive guided tutorial missions** with theory cards, safety advisories, live cross-tab validation, and checkpoint quizzes (`src/data/tutorials.ts`).
- **3D Molecular Studio (`src/components/MolecularViewer3D.tsx`, `src/components/MoleculeLibrary.tsx`):**
  - Three.js PBR (`MeshPhysicalMaterial`) WebGL2 molecular renderer with **Ball & Stick**, **Space-Filling CPK**, **Stick**, and **Wireframe** modes, split-colored single/double/triple/aromatic bonds, 3D dipole moment vectors, synchronized projected labels, and damped orbit/pinch-zoom controls.
- **Multi-Modal Spectroscopy Suite (`src/lib/spectroscopyEngine.ts`, `src/components/SpectroscopyViewer.tsx`):**
  - 6 analytical modes: IUPAC-inverted **FT-IR (`4000 → 400 cm⁻¹`)**, **UV-Vis Absorption** (with rainbow bar & perceived color swatch), **¹H NMR**, **¹³C NMR**, **Mass Spec (MS)** (M⁺, M+1, M+2 Cl/Br isotope patterns & fragments), and **Atomic Emission / Flame Spectroscope (`380–780 nm`)**.
- **Quantum Mechanics Lab (`src/lib/quantumEngine.ts`, `src/components/QuantumLab.tsx`):**
  - Live 3D real hydrogenic orbital wavefunctions $\psi_{nlm}(r,\theta,\phi)$ with selectable $(n, l, m)$, Monte Carlo probability clouds + translucent $\pm$ nodal lobes, Madelung Aufbau spin boxes (including Cr/Cu/Mo/Pd/Ag/Pt/Au anomalies), Slater $Z_{\text{eff}}$, and MO energy ladders with HOMO–LUMO gaps.
- **pH Titration & Electrochemistry (`src/lib/pHEngine.ts`, `src/components/pHSimulator.tsx`):**
  - Exact charge-balance titration solver, animated Universal Indicator beaker, Henderson–Hasselbalch buffer designer, and **20 standard half-cells** with Nernst potential sliders, $\Delta G = -nFE$, $K_{\text{eq}}$, animated electron-flow/salt-bridge schematic, and Faraday electrolysis calculator.
- **Organic Chemistry Lab (`src/lib/organicEngine.ts`, `src/components/OrganicLab.tsx`):**
  - **8 animated mechanisms** (`SN2`, `SN1`, `E2`, `E1`, `Fischer Esterification`, `Markovnikov Addition`, `Combustion`, `Free-Radical Polymerization`) with reaction-coordinate energy profiles, **16-group functional group detector**, IUPAC name builder, and constitutional / $E/Z$ / $R/S$ / chair-boat isomer explorer.
- **ML Reaction Predictor (`src/lib/mlReactionPredictor.ts`, `src/components/MLPredictorPanel.tsx`):**
  - Physicochemical descriptor model ($\Delta\chi$, $\Delta E^\circ$, $RT/E_a$, IE, $pK_a$, catalyst/pressure) with softmax reaction-class probabilities, yield & spontaneity gauges, optimal conditions, and SHAP-style feature importance bars.
- **Meta Quest 3 WebXR VR / AR Lab (`src/components/WebXRLab.tsx`):**
  - Hardware-verified Meta Quest 3 (`Horizon OS 2.10.0`, `OculusBrowser/157`, Adreno 740, 90 FPS) WebXR experience supporting both **`immersive-vr`** and **`immersive-ar` color passthrough**, batched `InstancedMesh` rendering (`<30` draw calls), 6-DoF controller manipulation, 3D reaction chamber particles, diegetic VR HUD, and desktop 3D preview.
- **Multi-User Collaboration (`src/lib/collaborationEngine.ts`, `src/components/CollaborationPanel.tsx`):**
  - Zero-config `BroadcastChannel` multi-tab sync + optional Supabase Realtime rooms, live peer presence, vessel broadcasting, shareable `#lab=` URL snapshots, and JSON export/import.
- **Educational Tutorial Mode & Audio (`src/components/TutorialMode.tsx`, `src/components/TutorialOverlay.tsx`, `src/lib/soundEngine.ts`):**
  - Floating cross-workbench `TutorialOverlay` validating real user actions + opt-in procedural Web Audio laboratory cues.
- **Custom Branding, PWA & Documentation (`public/`, `docs/`):**
  - Complete brand identity system (vector logo mark & wordmark, multi-size favicons, Apple Touch Icon, PWA `site.webmanifest`, Open Graph social card).
  - Custom hero banner, feature showcase, architecture diagram, Meta Quest 3 setup guide, 9 verified screenshots (desktop + live Quest 3), and complete `docs/USAGE_GUIDE.md`.

### Changed & Fixed
- **Periodic Table IUPAC Layout (`src/components/PeriodicTable.tsx`):** Fixed lanthanide/actinide row alignment (`La–Lu` and `Ac–Lr`), added search and 9 category/phase/flame filters, and replaced overlapping fixed hover popups with a non-overlapping top inspector strip.
- **Upgraded 2D Vessel Physics (`src/lib/visualizationEngine.ts`, `src/components/VisualizationCanvas.tsx`):** Rebuilt borosilicate glassware rendering with graduated mL ticks, Fresnel reflections, sloshing liquid meniscus, hotplate/cryo states, interactive click-and-drag vortex stirring, phase-aware particle physics, and strict `dt <= 0.05s` clamping.
- **Deterministic Chemistry Engine (`src/lib/chemistryEngine.ts`):** Corrected formula ordering (IUPAC), atmosphere/pressure sensitivity, Arrhenius kinetics, and clamped $\Delta T$ calculations across 19 curated reactions plus general binary synthesis.
- **Unit Conversions & Controls (`src/lib/unitConversions.ts`, `src/components/ParameterControls.tsx`):** Added `NaN` guards, environmental presets, and full multi-unit conversion safety.
- **Build & Repository Hygiene:** Removed legacy `.bolt/` scaffolding and external placeholder URLs; configured Vite `host: true`, port `5173`, and React/Three.js manual bundle chunking.

### Verified
- Strict TypeScript (`npm run typecheck`), ESLint (`npm run lint`), and Vite production build (`npm run build`) pass with **0 errors and 0 warnings**.
- Full 10-workbench Playwright E2E suite verified at `1440×900` and `1024×768` with **0 console/page errors** and **0 px horizontal overflow**.
- Live hardware verification completed on **Meta Quest 3** over USB `adb reverse tcp:5173 tcp:5173` confirming `immersive-vr` and `immersive-ar` support at 90 FPS with **0 errors**.

---

## [1.0.0] - 2025-12-15

### Added
- Initial interactive periodic table with 118 elements and Supabase PostgreSQL schema.
- Core reaction detection, thermodynamic calculations, and HTML5 Canvas particle visualization.
- Environmental parameter controls, unit conversions, and initial recipe book.
- MIT License, environment variable example, and initial documentation.

---

[2.0.0]: https://github.com/Strongfabandrepair/Chemistry_Lab_Sim/releases/tag/v2.0.0
[1.0.0]: https://github.com/Strongfabandrepair/Chemistry_Lab_Sim/releases/tag/v1.0.0
