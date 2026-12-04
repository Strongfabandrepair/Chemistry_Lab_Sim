# Quantum Chemistry Laboratory — Complete Usage Guide

<p align="center">
  <img src="assets/hero-banner.png" alt="Quantum Chemistry Laboratory Usage Guide" width="100%" />
</p>

This guide walks through every workbench, control, scientific readout, and interaction tip in **Quantum Chemistry Laboratory v2.0**.

## Table of Contents

1. [Navigation Bar & Global Controls](#1-navigation-bar--global-controls)
2. [Workbench 1: Reaction Lab & Interactive Periodic Table](#2-workbench-1-reaction-lab--interactive-periodic-table)
3. [Workbench 2: 3D Molecular Studio](#3-workbench-2-3d-molecular-studio)
4. [Workbench 3: Multi-Modal Spectroscopy Suite](#4-workbench-3-multi-modal-spectroscopy-suite)
5. [Workbench 4: Quantum Mechanics Lab](#5-workbench-4-quantum-mechanics-lab)
6. [Workbench 5: pH Titration & Electrochemistry](#6-workbench-5-ph-titration--electrochemistry)
7. [Workbench 6: Organic Chemistry Lab](#7-workbench-6-organic-chemistry-lab)
8. [Workbench 7: ML Reaction Predictor](#8-workbench-7-ml-reaction-predictor)
9. [Workbench 8: Meta Quest 3 VR / AR Lab](#9-workbench-8-meta-quest-3-vr--ar-lab)
10. [Workbench 9: Multi-User Collaboration & Snapshots](#10-workbench-9-multi-user-collaboration--snapshots)
11. [Workbench 10: Guided Educational Tutorials](#11-workbench-10-guided-educational-tutorials)
12. [Interaction & Shortcut Reference](#12-interaction--shortcut-reference)
13. [Troubleshooting](#13-troubleshooting)

---

## 1. Navigation Bar & Global Controls

The persistent top navigation bar gives one-click access to all **10 workbenches** plus three live system indicators on the right:

- **Offline Ready / Cloud Synced Badge:** Confirms whether persistence is running in zero-config offline `localStorage` mode or synced to your optional Supabase project.
- **Active Peer Pill:** Shows how many live tabs or remote researchers are currently connected in your collaboration room.
- **Audio Toggle (Speaker Icon):** Enables or mutes procedural Web Audio laboratory cues (glass clinks, bubbling, sizzling, flame crackle, crystal chimes, and detonation shockwaves). Audio starts **muted by default** so it never interrupts classrooms or quiet spaces.

---

## 2. Workbench 1: Reaction Lab & Interactive Periodic Table

<p align="center">
  <img src="assets/screenshots/reaction-lab.png" alt="Reaction Lab Workbench" width="100%" />
</p>

### Building a Mixture
1. **Add Elements from the Periodic Table:**
   - Click any of the **118 elements** to add it to your reaction vessel.
   - Use the **Search box** (symbol, name, or atomic number) or the **9 filter chips** (*All*, *Alkali/Alkaline*, *Transition*, *Nonmetals*, *Halogens*, *Noble Gases*, *Flame Test*, *Radioactive*, *Gas/Liquid at STP*) to locate elements fast.
   - Hover any tile to read full atomic mass, electronegativity, ionization energy, melting/boiling points, electron configuration, and flame emission color in the **non-overlapping top inspector strip**. Click **Quantum Orbitals** inside the inspector to jump straight to that element in the Quantum Lab.
2. **Add Compounds from the 101-Compound Selector:**
   - Toggle the compound drawer in the vessel panel to combine molecular reagents such as `Fe2O3`, `H2O`, `HCl`, `NaOH`, `AgNO3`, `NaHCO3`, `CH3COOH`, `C2H5OH`, or `H2O2` alongside elemental reactants.
3. **Adjust Stoichiometry & Environmental Parameters:**
   - Adjust reactant mass/moles for each ingredient in the vessel list.
   - Configure **Temperature (`0–5000 K`)**, **Pressure (`0.1–100 atm`)**, **Volume (`0.1–100 L`)**, and **Atmosphere** (`air`, `oxygen`, `nitrogen`, `argon`, `vacuum`).
   - Use one-click presets (**STP 298 K**, **Cryo 77 K**, **Reflux 373 K**, **Furnace 1200 K**, **High-P 80 atm**) and live unit converters (`K / °C / °F`, `atm / bar / kPa / Pa / psi / mmHg`, `L / mL / m³ / gal`, `g / mg / kg / oz`).

### Using the 18 Curated Recipes
Open the **Recipes** panel to browse 18 classic experiments across *Synthesis*, *Combustion*, *Oxidation*, *Acid-Base*, *Precipitation*, *Redox*, *Decomposition*, and *Organic Esterification*—including **Table Salt Synthesis (`Na + Cl₂`)**, **Aluminothermic Thermite (`Al + Fe₂O₃`)**, **Oxyhydrogen Ignition (`H₂ + O₂`)**, **Potassium + Water Lilac Flame (`K + H₂O`)**, **Silver Chloride Precipitation (`AgNO₃ + NaCl`)**, and **Haber-Bosch Ammonia Synthesis (`N₂ + H₂`)**.
- Click **Load** to inspect and tweak parameters first.
- Click **Load & React** to populate the flask and immediately ignite the reaction.

### Interacting with the Borosilicate Vessel
- **Click and drag** inside the flask to stir the mixture with real-time fluid vortex trails.
- Use the vessel toolbar to **Play/Pause**, **Stir**, apply a **Heat Pulse**, **Reset View**, or toggle **Audio**.
- Review the **Inline ML Forecast** before reacting, then inspect the **Reaction Analysis** card after clicking **Run Simulation** for the balanced equation, $\Delta H^\circ$, $\Delta S^\circ$, $\Delta G^\circ$, $E_a$, Arrhenius $k$, $\Delta T$, spontaneity badge, phase transitions, and safety advisories.
- Click **Save Experiment** to store the run in `localStorage` (and Supabase if configured).

---

## 3. Workbench 2: 3D Molecular Studio

<p align="center">
  <img src="assets/screenshots/3d-molecular-studio.png" alt="3D Molecular Studio Workbench" width="100%" />
</p>

1. **Browse 101 Curated 3D Compounds:** Search by name or formula (e.g., *Caffeine*, *Aspirin*, *Ethanol*, *Benzene*, *Sulfuric Acid*, *Glucose*, *Penicillin G*, *Cisplatin*) or filter by chemical family (*Inorganic*, *Hydrocarbons*, *Aromatics*, *Alcohols*, *Acids & Esters*, *Biomolecules*, *Pharmaceuticals*).
2. **Switch Rendering Modes:**
   - **Ball & Stick:** CPK-colored PBR atoms with split-colored single, double, triple, and dashed aromatic (`1.5`) bonds.
   - **CPK (Space-Filling):** True van der Waals volume perception.
   - **Stick:** Skeletal bond-framework view for larger organics.
   - **Wireframe:** Lightweight structural geometry inspection.
3. **Inspect Molecular Properties & Cross-Jump:**
   - Toggle **Element Labels**, **Auto-Rotate**, and the **3D Dipole Moment Vector ($\vec{\mu}$)** arrow (`+───▶`).
   - Review $\Delta H_f^\circ$, $S^\circ$, $\Delta G_f^\circ$, $pK_a/pK_b$, melting/boiling points, phase, and GHS hazard badges.
   - Click **Send to Vessel**, **Analyze Spectrum**, **Inspect Quantum MO**, or **View in VR / AR** to carry the active compound straight into another workbench.

---

## 4. Workbench 3: Multi-Modal Spectroscopy Suite

<p align="center">
  <img src="assets/screenshots/spectroscopy.png" alt="Multi-Modal Spectroscopy Suite" width="100%" />
</p>

Select any compound (or element for Atomic Emission) and switch between **6 analytical spectroscopies**:

1. **FT-IR (Infrared):** Plotted on the standard **IUPAC-inverted wavenumber axis (`4000 → 400 cm⁻¹`)** with clamped transmittance (`0–100%`). Click any absorption band (e.g., `3350 cm⁻¹ O–H stretch`, `1715 cm⁻¹ C=O stretch`) to highlight the functional assignment.
2. **UV-Vis Absorption:** Plots electronic transition bands (`190–800 nm`) alongside a visible rainbow spectrum bar and **perceived complementary color swatch** computed from absorbed wavelengths.
3. **¹H NMR:** Displays chemical shifts ($\delta$ in `ppm`, `12 → 0 ppm`), splitting patterns (`s`, `d`, `t`, `q`, `m`), and integration ratios.
4. **¹³C NMR:** Decoupled carbon environments from `220 → 0 ppm` distinguishing carbonyl, aromatic, alkene, oxygenated, and aliphatic carbons.
5. **Mass Spectrometry (MS):** Stick spectrum of $m/z$ vs. relative intensity featuring molecular ion **M⁺**, **M+1** (`¹³C`), **M+2** (`³⁵Cl/³⁷Cl` 3:1 or `⁷⁹Br/⁸¹Br` 1:1), base peak, and named neutral-loss fragments.
6. **Atomic Emission / Flame Spectroscope:** Renders NIST atomic spectral emission lines across `380–780 nm` (e.g., Hydrogen Balmer series, Sodium `589 nm` D-doublet, Potassium lilac, Copper emerald, Strontium crimson, Barium apple-green).

---

## 5. Workbench 4: Quantum Mechanics Lab

<p align="center">
  <img src="assets/screenshots/quantum-lab.png" alt="Quantum Mechanics Lab Workbench" width="100%" />
</p>

1. **3D Hydrogenic Wavefunction Explorer ($\psi_{nlm}$):**
   - Choose principal quantum number $n \in [1, 4]$, angular momentum $l \in [0, n-1]$ (`s, p, d, f`), and magnetic quantum number $m \in [-l, +l]$.
   - Orbit the live Three.js WebGL2 canvas showing Monte Carlo $|\psi|^2$ probability density clouds alongside translucent **positive-phase (cyan)** and **negative-phase (magenta)** angular nodal lobes (e.g., `3d_z²` donut-and-lobe geometry).
2. **Electronic Structure (118 Elements):**
   - Inspect **Madelung Aufbau orbital spin boxes** (including true anomalous ground-state configurations for `Cr`, `Cu`, `Mo`, `Pd`, `Ag`, `Pt`, `Au`), unpaired electron count, paramagnetism/diamagnetism, and **Slater effective nuclear charge ($Z_{\text{eff}}$)**.
3. **Molecular Orbital (MO) Energy Ladder:**
   - Select any compound to inspect its **HOMO–LUMO energy gap** (in `eV`), predicted excitation wavelength $\lambda_{\text{ex}}$ (`nm`), bond order, hybridization, and VSEPR molecular geometry.

---

## 6. Workbench 5: pH Titration & Electrochemistry

<p align="center">
  <img src="assets/screenshots/ph-electrochem.png" alt="pH Titration and Electrochemistry Workbench" width="100%" />
</p>

### Acid-Base Titration & Buffers Tab
- Pick an analyte (strong/weak acid or base, e.g., `HCl`, `CH₃COOH`, `H₃PO₄`, `NH₃`) and titrant (`NaOH`, `HCl`), set molarity and volume, and choose an indicator (**Universal**, **Phenolphthalein**, **Bromothymol Blue**, **Methyl Orange**, **Litmus**).
- Scrub the **Added Titrant Volume** slider to watch the exact charge-balance titration curve, equivalence point(s), half-equivalence buffer region ($pH = pK_a$), and **animated indicator beaker** change color in real time.
- Use the **Henderson–Hasselbalch Buffer Designer** below to calculate exact conjugate acid/base molar ratios and buffer capacity $\beta$ for any target pH.

### Electrochemistry Cell Builder Tab
- Pair any two of **20 standard reduction half-cells** (`Li⁺/Li` through `F₂/F⁻`, including the classic **Daniell Cell `Zn | Zn²⁺ || Cu²⁺ | Cu`**).
- Adjust **Temperature** and **Ion Concentrations (`[Ox]`, `[Red]`)** to recompute the non-standard **Nernst cell potential $E_{\text{cell}}$**, $\Delta G = -nFE$, equilibrium constant $K_{\text{eq}}$, and Galvanic (spontaneous) vs. Electrolytic (driven) mode.
- Watch the animated SVG schematic show live electron flow from **Anode → Cathode** and ion migration across the **Salt Bridge**.
- Use the **Faraday Electrolysis Calculator** to enter current (`A`) and duration (`s`) and compute deposited metal mass (`g`) and evolved gas volume (`L`).

---

## 7. Workbench 6: Organic Chemistry Lab

<p align="center">
  <img src="assets/screenshots/organic-lab.png" alt="Organic Chemistry Lab Workbench" width="100%" />
</p>

1. **Animated Reaction Mechanisms (8 Pathways):**
   - Select `SN2`, `SN1`, `E2`, `E1`, `Fischer Esterification`, `Alkene Electrophilic Addition (Markovnikov)`, `Complete Hydrocarbon Combustion`, or `Free-Radical Vinyl Polymerization`.
   - Use **Play / Pause / Step** controls to animate curved-arrow electron pushing alongside a synchronized **Reaction-Coordinate Energy Diagram** showing transition states ($\ddagger$), carbocation/tetrahedral intermediates, $E_a$, and $\Delta H$.
2. **Functional Group Detector:**
   - Enter any formula, name, or SMILES string (or pick a preset like *Aspirin*, *Acetaminophen*, *Ethyl Acetate*, or *Lactic Acid*) to automatically detect all matching entries from the **16-group catalog** with characteristic IR bands and polarity.
3. **IUPAC Name Builder & Isomer Explorer:**
   - Assemble root chain length, unsaturation, principal functional suffix, and substituents to generate systematic IUPAC names.
   - Compare **Constitutional** (*n-Butane vs. Isobutane*, *Ethanol vs. Dimethyl Ether*), **Geometric ($E/Z$)** (*trans/cis-But-2-ene*), **Enantiomeric ($R/S$)** (*Lactic Acid*), and **Conformational** (*Cyclohexane Chair vs. Boat*) isomer pairs with boiling point and strain explanations.

---

## 8. Workbench 7: ML Reaction Predictor

<p align="center">
  <img src="assets/screenshots/ml-predictor.png" alt="ML Reaction Predictor Workbench" width="100%" />
</p>

1. **Sync from Vessel or Build Custom Reactants:** Click **Sync from Reaction Lab** to import your current flask mixture, or select elements, compounds, temperature, pressure, atmosphere, and optional catalyst directly.
2. **Interpret the Forecast:**
   - **Softmax Reaction Class Probabilities:** Ranked probability distribution across *Redox*, *Combustion*, *Acid-Base*, *Synthesis*, *Precipitation*, *Decomposition*, and *Organic* pathways.
   - **Spontaneity, Yield & Activation Gauges:** Predicted percent yield, spontaneity score, rate tier, and predicted product formulas.
   - **Optimal Operating Conditions:** Recommended temperature, pressure, and catalyst tweaks to maximize yield.
   - **SHAP-Style Feature Attributions:** Horizontal diverging bars explaining *why* the model made its prediction (e.g., electronegativity gap $\Delta\chi$, redox potential gap $\Delta E^\circ$, thermal energy ratio $RT/E_a$, ionization energy, $pK_a$ differential).

---

## 9. Workbench 8: Meta Quest 3 VR / AR Lab

<p align="center">
  <img src="assets/webxr-quest3-guide.png" alt="Meta Quest 3 WebXR Setup Guide" width="100%" />
</p>

<table>
  <tr>
    <td width="50%">
      <img src="assets/screenshots/vr-ar-lab.png" alt="VR / AR Lab Desktop 3D Preview" width="100%" />
      <p align="center"><b>Desktop 3D Preview</b> (WebGL2 fallback with orbit &amp; interactive triggers)</p>
    </td>
    <td width="50%">
      <img src="assets/screenshots/quest3-live.png" alt="Meta Quest 3 Live Capture" width="100%" />
      <p align="center"><b>Live Meta Quest 3 Browser</b> (90 FPS, VR + AR Passthrough enabled)</p>
    </td>
  </tr>
</table>

### Desktop Mode (No Headset Required)
Even on a standard laptop or desktop, the **VR / AR Lab** renders the complete interactive Three.js spatial lab bench—orbit the floating PBR molecule hologram, toggle its 3D quantum orbital shell, cycle compounds, or click **Trigger Reaction** to fire 3D particle bursts and shockwaves inside the glowing glass reaction chamber.

### Meta Quest 3 USB Quickstart (`immersive-vr` & `immersive-ar`)
1. Run `npm run dev` on your computer (`http://localhost:5173`).
2. Connect your Quest 3 via USB-C and forward port `5173`:
   ```bash
   metavr adb reverse tcp:5173 tcp:5173
   # or: adb reverse tcp:5173 tcp:5173
   ```
3. Open `http://localhost:5173/` in **Meta Quest Browser** and click the **VR / AR Lab** tab.
4. Confirm the diagnostic badges read **`WebXR API: Ready`**, **`VR: Supported`**, and **`AR: Supported`**.
5. Click **Enter VR Lab (Quest 3)** or **Enter AR Passthrough (Quest 3)**:
   - In **AR Passthrough**, the dark studio floor, desk, and skybox automatically hide so molecules and the glowing reaction chamber float directly in your physical room.
   - Aim controller laser rays at the diegetic 3D buttons (**Prev Mol**, **Next Mol**, **Trigger Reaction**, **Orbital Shell**, **Reset Bench**) and pull Trigger.
   - Grab the molecule with Grip to rotate it freely in 6-DoF space or squeeze to scale.

---

## 10. Workbench 9: Multi-User Collaboration & Snapshots

1. **Instant Multi-Tab Sync (Zero Config):** Open two tabs of the app in the same browser and switch to **Collaborate**. Set your **Researcher Display Name**, click **Join Room**, and click **Broadcast Vessel Now** — peers, vessel contents, temperature, pressure, and reaction events sync immediately over `BroadcastChannel`.
2. **Cross-Device Sync (Optional Supabase):** When `.env` is configured with Supabase credentials, joining the same **Room ID** across different laptops or Quest headsets automatically bridges state over **Supabase Realtime**.
3. **Shareable `#lab=` URLs & JSON Snapshots:**
   - Click **Copy Shareable Lab URL** to encode the exact vessel mixture, environmental parameters, and active compound into a compact `#lab=...` URL hash. Opening that link on any machine hydrates the exact experiment offline.
   - Click **Export JSON** / **Import JSON** to archive or distribute lab setups for classes and assignments.

---

## 11. Workbench 10: Guided Educational Tutorials

Launch any of the **8 interactive missions** from the **Tutorials** workbench:

1. **Ionic Bonding & Table Salt Synthesis** *(Beginner)*
2. **3D Molecular Geometry & VSEPR Theory** *(Beginner)*
3. **Analytical Spectroscopy: IR, NMR & Mass Spec** *(Intermediate)*
4. **Quantum Orbitals & HOMO–LUMO Gaps** *(Intermediate)*
5. **Acid-Base Titrations & Galvanic Cells** *(Intermediate)*
6. **Organic Functional Groups & SN2/E2 Pathways** *(Intermediate)*
7. **ML-Assisted Reaction Prediction & Explainability** *(Advanced)*
8. **Combustion Thermodynamics & Lab Safety** *(Beginner)*

When you start a mission, a compact floating **`TutorialOverlay`** follows you as you switch tabs—automatically validating real actions (such as selecting `Na` and `Cl`, raising temperature above `350 K`, running a reaction, or inspecting `H₂O` and `CO₂`), unlocking theory cards and safety notes, and presenting checkpoint quizzes. Completed missions persist automatically across reloads.

---

## 12. Interaction & Shortcut Reference

| Surface | Gesture / Control | Action |
| :--- | :--- | :--- |
| **Reaction Vessel (2D Canvas)** | Click + Drag inside flask | Stir liquid/particles with live vortex trails |
| **3D Molecular Viewer & Quantum Orbitals** | Left-Click + Drag | Damped 360° orbit camera |
| **3D Molecular Viewer & Quantum Orbitals** | Scroll Wheel / Two-Finger Pinch | Smooth zoom in/out |
| **3D Molecular Viewer & Quantum Orbitals** | Double-Click Canvas | Reset camera framing & orientation |
| **Spectroscopy Plot** | Click Peak / Table Row | Highlight & inspect spectral assignment |
| **Meta Quest 3 WebXR** | Controller Ray + Trigger | Click diegetic 3D HUD controls |
| **Meta Quest 3 WebXR** | Grip / Squeeze | 6-DoF grab, rotate, and scale molecule hologram |

---

## 13. Troubleshooting

- **3D Viewer or VR/AR Lab shows a WebGL fallback message:** Ensure hardware acceleration is enabled in your browser settings and that your GPU supports WebGL2.
- **Quest 3 shows `WebXR API: Unsupported` or blocks VR/AR:** WebXR requires a **secure context**. Always load via `http://localhost:5173/` over `adb reverse tcp:5173 tcp:5173` (or HTTPS on a LAN/deployed host)—plain `http://<lan-ip>:5173` is treated as insecure by Quest Browser.
- **No sound effects during reactions:** Sound is intentionally muted by default. Click the speaker icon in the top-right header (or inside the vessel toolbar) to enable procedural Web Audio cues.
- **Supabase badge says `Offline Ready` even after editing `.env`:** Restart `npm run dev` after creating or modifying `.env` so Vite loads `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, and verify both values are non-placeholder strings.
