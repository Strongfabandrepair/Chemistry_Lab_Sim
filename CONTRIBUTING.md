# Contributing to Quantum Chemistry Laboratory

Thank you for your interest in contributing to **Quantum Chemistry Laboratory**! Whether you are adding new compounds, refining thermodynamic models, enhancing 3D/WebXR visuals, or improving educational missions, your help is welcome.

## Code of Conduct

By participating in this project, you agree to maintain a respectful, constructive, and inclusive environment for all contributors.

---

## Development Setup (Offline-First)

Quantum Chemistry Laboratory runs **100% offline out of the box** — no backend credentials or database setup are required to contribute.

1. **Fork and clone the repository:**
   ```bash
   git clone https://github.com/Strongfabandrepair/Chemistry_Lab_Sim.git
   cd Chemistry_Lab_Sim
   ```

2. **Install dependencies (Node.js 18+):**
   ```bash
   npm install
   ```

3. **Start the local development server:**
   ```bash
   npm run dev
   ```
   The app opens at `http://localhost:5173` (and listens on `--host` for LAN / Meta Quest 3 testing).

4. *(Optional)* **Enable Supabase Cloud Sync & Realtime:**
   ```bash
   cp .env.example .env
   # Populate VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
   ```
   Apply the SQL migrations in `supabase/migrations/` in chronological order if you are testing cloud persistence.

---

## How to Contribute

### Reporting Bugs
Open a GitHub issue with:
- Clear, descriptive title and affected workbench (e.g. *Reaction Lab*, *3D Studio*, *Spectroscopy*, *VR / AR Lab*)
- Exact steps to reproduce (reactants, temperature/pressure/volume, or compound selected)
- Expected vs. actual behavior (plus screenshots or console logs if applicable)
- Environment details (browser, GPU/WebGL2 support, OS, or Meta Quest 3 Horizon OS version)

### Suggesting Features
Open an issue describing the scientific/educational goal, proposed UX or simulation model, and any relevant references (NIST, IUPAC, etc.).

### Pull Request Workflow
1. Create a feature branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. Implement your changes following the style and scientific accuracy guidelines below.
3. Run the full quality gate before pushing:
   ```bash
   npm run typecheck
   npm run lint
   npm run build
   ```
4. Commit with clear, concise messages and open a Pull Request against `main` with screenshots for any visual or UI changes.

---

## Code & Scientific Standards

### TypeScript & React
- **Strict TypeScript** (`tsconfig.app.json`) — define explicit types in `src/types/chemistry.ts` and avoid `any`.
- **Functional React components** with hooks; keep simulation logic decoupled inside `src/lib/` and curated datasets inside `src/data/`.
- **Offline resilience** — never assume Supabase is configured; route persistence through `src/lib/dataStore.ts` so offline `localStorage` fallback works seamlessly.
- **GPU & WebXR hygiene** — dispose Three.js geometries, materials, textures, and animation loops on component unmount; keep WebXR draw calls lightweight for 72–90 Hz Quest 3 performance.

### Scientific Accuracy
- Base element, compound, thermodynamic, spectral, and half-cell data on standard references (NIST WebBook, IUPAC Gold Book, CRC Handbook).
- Keep reaction calculations deterministic, mass/stoichiometry-consistent, and bounded against `NaN`/`Infinity` edge cases.
- Document approximations (e.g., Debye-Hückel / ideal-activity assumptions, Slater screening rules, heuristic ML descriptors) clearly in code comments and docs.

### Documentation
- Update [README.md](README.md), [docs/USAGE_GUIDE.md](docs/USAGE_GUIDE.md), and [CHANGELOG.md](CHANGELOG.md) whenever adding user-facing features or workbenches.

---

## Pre-PR Checklist

- [ ] `npm run typecheck` passes with 0 errors
- [ ] `npm run lint` passes with 0 errors and 0 warnings
- [ ] `npm run build` completes cleanly
- [ ] Works completely offline (without `.env`)
- [ ] Responsive layout verified (desktop & tablet/compact viewports, zero horizontal overflow)
- [ ] Documentation updated where relevant

Thank you for helping make interactive chemistry and quantum visualization accessible to everyone!
