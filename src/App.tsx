import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlaskConical,
  Box,
  Activity,
  Orbit,
  Droplets,
  Dna,
  Brain,
  Glasses,
  Users,
  BookOpen,
  Volume2,
  VolumeX,
  Database,
  WifiOff,
} from 'lucide-react';
import type {
  CollabEvent,
  CollabPeer,
  Compound3D,
  Element,
  Experiment,
  LabSnapshot,
  MixtureComponentState,
  MixtureState,
  ReactionResult,
  Recipe,
  TutorialMission,
} from './types/chemistry';
import { dataStore } from './lib/dataStore';
import { chemistryEngine } from './lib/chemistryEngine';
import { VisualizationEngine } from './lib/visualizationEngine';
import { collaborationEngine } from './lib/collaborationEngine';
import { soundEngine } from './lib/soundEngine';
import { Laboratory } from './components/Laboratory';
import { MoleculeLibrary } from './components/MoleculeLibrary';
import { SpectroscopyViewer } from './components/SpectroscopyViewer';
import { QuantumLab } from './components/QuantumLab';
import { PHSimulator } from './components/pHSimulator';
import { OrganicLab } from './components/OrganicLab';
import { MLPredictorPanel } from './components/MLPredictorPanel';
import { WebXRLab } from './components/WebXRLab';
import { CollaborationPanel } from './components/CollaborationPanel';
import { TutorialMode, MissionProgressRecord } from './components/TutorialMode';
import { TutorialOverlay } from './components/TutorialOverlay';

type MainTab =
  | 'lab'
  | 'studio3d'
  | 'spectroscopy'
  | 'quantum'
  | 'ph'
  | 'organic'
  | 'ml'
  | 'webxr'
  | 'collab'
  | 'tutorials';

const NAV_TABS: Array<{ id: MainTab; label: string; icon: typeof FlaskConical }> = [
  { id: 'lab', label: 'Reaction Lab', icon: FlaskConical },
  { id: 'studio3d', label: '3D Studio', icon: Box },
  { id: 'spectroscopy', label: 'Spectroscopy', icon: Activity },
  { id: 'quantum', label: 'Quantum Lab', icon: Orbit },
  { id: 'ph', label: 'pH & Electrochem', icon: Droplets },
  { id: 'organic', label: 'Organic Lab', icon: Dna },
  { id: 'ml', label: 'ML Predictor', icon: Brain },
  { id: 'webxr', label: 'VR / AR Lab', icon: Glasses },
  { id: 'collab', label: 'Collaborate', icon: Users },
  { id: 'tutorials', label: 'Tutorials', icon: BookOpen },
];

export function App() {
  const elements = useMemo(() => dataStore.getElementsSync(), []);
  const compounds = useMemo(() => dataStore.getCompoundsSync(), []);
  const recipes = useMemo(() => dataStore.getRecipesSync(), []);
  const missions = useMemo(() => dataStore.getTutorialsSync(), []);
  const connectionStatus = useMemo(() => dataStore.getConnectionStatus(), []);

  const [activeTab, setActiveTab] = useState<MainTab>('lab');
  const [selectedComponents, setSelectedComponents] = useState<MixtureComponentState[]>([]);
  const [temperature, setTemperature] = useState(298.15);
  const [pressure, setPressure] = useState(1.0);
  const [volume, setVolume] = useState(1.0);
  const [atmosphere, setAtmosphere] = useState('air');
  const [results, setResults] = useState<ReactionResult | null>(null);
  const [isSimulating, setIsSimulating] = useState(false);
  const [reactionRunCount, setReactionRunCount] = useState(0);

  const [selectedCompound, setSelectedCompound] = useState<Compound3D | null>(
    () => compounds.find((c) => c.formula === 'C2H5OH') ?? compounds[0] ?? null
  );
  const [selectedQuantumElement, setSelectedQuantumElement] = useState<Element | null>(
    () => elements.find((e) => e.symbol === 'C') ?? elements[0] ?? null
  );

  const [soundEnabled, setSoundEnabled] = useState(false);
  const [savedExperiments, setSavedExperiments] = useState<Experiment[]>(() =>
    dataStore.getSavedExperiments()
  );

  // Guided Tutorial Overlay & Persistent Progress
  const [activeMission, setActiveMission] = useState<TutorialMission | null>(null);
  const [missionProgress, setMissionProgress] = useState<Record<string, MissionProgressRecord>>(() => {
    const raw = dataStore.getTutorialProgress();
    const mapped: Record<string, MissionProgressRecord> = {};
    for (const [id, rec] of Object.entries(raw)) {
      mapped[id] = { completedSteps: rec.completed_steps ?? [], completed: Boolean(rec.completed) };
    }
    return mapped;
  });

  // Collaboration State
  const [collabConnected, setCollabConnected] = useState(false);
  const [collabRoomId, setCollabRoomId] = useState('quantum-lab-main');
  const [collabPeers, setCollabPeers] = useState<CollabPeer[]>([]);
  const [collabEvents, setCollabEvents] = useState<CollabEvent[]>([]);

  const visualizationEngine = useMemo(() => new VisualizationEngine(), []);

  // Hydrate Lab Snapshot from URL hash if present & join default local collab channel
  const applyLabSnapshot = useCallback(
    (snap: LabSnapshot) => {
      const rebuilt: MixtureComponentState[] = [];
      for (const item of snap.components) {
        if (item.elementId !== undefined) {
          const el = dataStore.getElementById(item.elementId);
          if (el) {
            rebuilt.push({
              element: el,
              mass: item.mass,
              moles: item.mass / Math.max(0.01, el.atomic_mass),
            });
          }
        } else if (item.compoundId) {
          const cmp = dataStore.getCompoundById(item.compoundId);
          if (cmp) {
            rebuilt.push({
              compound: cmp,
              mass: item.mass,
              moles: item.mass / Math.max(0.01, cmp.molecular_weight),
            });
          }
        }
      }
      setSelectedComponents(rebuilt);
      setTemperature(snap.temperature || 298.15);
      setPressure(snap.pressure || 1.0);
      setVolume(snap.volume || 1.0);
      setAtmosphere(snap.atmosphere || 'air');
      if (snap.selectedCompoundId) {
        const cmp = dataStore.getCompoundById(snap.selectedCompoundId);
        if (cmp) setSelectedCompound(cmp);
      }
    },
    []
  );

  useEffect(() => {
    const urlSnap = collaborationEngine.decodeSnapshotFromURL();
    if (urlSnap) {
      applyLabSnapshot(urlSnap);
    }

    const unsubPeers = collaborationEngine.onPeersChange(setCollabPeers);
    const unsubEvents = collaborationEngine.onEvent((ev) => {
      setCollabEvents((prev) => [ev, ...prev].slice(0, 40));
    });
    const unsubSnap = collaborationEngine.onSnapshot((snap) => {
      applyLabSnapshot(snap);
    });

    collaborationEngine.joinRoom('quantum-lab-main');
    setCollabConnected(true);

    return () => {
      unsubPeers();
      unsubEvents();
      unsubSnap();
      collaborationEngine.leaveRoom();
    };
  }, [applyLabSnapshot]);

  useEffect(() => {
    collaborationEngine.setActiveTab(activeTab);
  }, [activeTab]);

  // Sync environmental parameters and particles to VisualizationEngine
  useEffect(() => {
    visualizationEngine.setEnvironmentalParams(temperature, pressure, volume, atmosphere);
    visualizationEngine.initializeParticles(selectedComponents, temperature, pressure);
  }, [selectedComponents, temperature, pressure, volume, atmosphere, visualizationEngine]);

  const handleToggleSound = () => {
    const next = soundEngine.toggle();
    setSoundEnabled(next);
  };

  const handleToggleElement = (element: Element) => {
    soundEngine.play('clink', 0.4);
    setSelectedComponents((prev) => {
      const existingIdx = prev.findIndex((c) => c.element?.id === element.id);
      if (existingIdx >= 0) {
        return prev.filter((_, i) => i !== existingIdx);
      }
      const moles = 0.25;
      const mass = Number((element.atomic_mass * moles).toFixed(3));
      return [...prev, { element, mass, moles }];
    });
  };

  const handleAddCompound = (compound: Compound3D) => {
    soundEngine.play('drop', 0.5);
    setSelectedComponents((prev) => {
      const existingIdx = prev.findIndex((c) => c.compound?.id === compound.id);
      if (existingIdx >= 0) {
        return prev;
      }
      const moles = 0.25;
      const mass = Number((compound.molecular_weight * moles).toFixed(3));
      return [...prev, { compound, mass, moles }];
    });
  };

  const handleRemoveComponent = (index: number) => {
    setSelectedComponents((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUpdateComponentMass = (index: number, mass: number) => {
    setSelectedComponents((prev) =>
      prev.map((c, i) => {
        if (i !== index) return c;
        const mm = c.element ? c.element.atomic_mass : c.compound?.molecular_weight ?? 1;
        return { ...c, mass, moles: mass / Math.max(0.01, mm) };
      })
    );
  };

  const executeReaction = useCallback(
    (
      componentsToRun: MixtureComponentState[],
      tempK: number,
      presAtm: number,
      volL: number,
      atm: string
    ) => {
      if (componentsToRun.length === 0) return;
      setIsSimulating(true);

      const mixture: MixtureState = {
        components: componentsToRun,
        temperature: tempK,
        pressure: presAtm,
        volume: volL,
        atmosphere: atm,
      };

      const reaction = chemistryEngine.predictReaction(mixture);
      setResults(reaction);
      setReactionRunCount((n) => n + 1);
      visualizationEngine.triggerReaction(reaction);

      if (reaction.temperature_change !== 0) {
        setTemperature(Math.max(1, Math.min(5000, tempK + reaction.temperature_change)));
      }

      setTimeout(() => setIsSimulating(false), 420);
    },
    [visualizationEngine]
  );

  const handleRunSimulation = () => {
    executeReaction(selectedComponents, temperature, pressure, volume, atmosphere);
  };

  const handleResetLab = () => {
    setSelectedComponents([]);
    setTemperature(298.15);
    setPressure(1.0);
    setVolume(1.0);
    setAtmosphere('air');
    setResults(null);
    visualizationEngine.clear();
  };

  const handleLoadRecipe = (recipe: Recipe, autoRun = false) => {
    const built: MixtureComponentState[] = [];
    for (const ing of recipe.ingredients) {
      if (ing.element_id !== undefined) {
        const el = dataStore.getElementById(ing.element_id);
        if (el) {
          built.push({ element: el, mass: ing.mass, moles: ing.moles });
        }
      } else if (ing.compound_id) {
        const cmp = dataStore.getCompoundById(ing.compound_id);
        if (cmp) {
          built.push({ compound: cmp, mass: ing.mass, moles: ing.moles });
        }
      }
    }

    setSelectedComponents(built);
    setTemperature(recipe.temperature);
    setPressure(recipe.pressure);
    setVolume(recipe.volume || 1.0);
    setAtmosphere(recipe.atmosphere || 'air');
    setResults(null);
    soundEngine.play('clink', 0.5);

    if (autoRun) {
      setTimeout(() => {
        executeReaction(
          built,
          recipe.temperature,
          recipe.pressure,
          recipe.volume || 1.0,
          recipe.atmosphere || 'air'
        );
      }, 80);
    }
  };

  const handleSaveExperiment = async (title: string) => {
    const now = new Date().toISOString();
    const exp: Experiment = {
      id: `exp-${Date.now()}`,
      user_id: collaborationEngine.getSelfPeer().id,
      title,
      description: results?.reactionType ?? 'Custom laboratory mixture',
      temperature,
      pressure,
      volume,
      atmosphere,
      components: selectedComponents.map((c) => ({
        elementId: c.element?.id,
        compoundId: c.compound?.id,
        mass: c.mass,
        moles: c.moles,
      })),
      results,
      created_at: now,
      updated_at: now,
    };
    const updated = await dataStore.saveExperiment(exp);
    setSavedExperiments(updated);
  };

  const handleLoadExperiment = (exp: Experiment) => {
    const built: MixtureComponentState[] = [];
    for (const c of exp.components ?? []) {
      if (c.elementId !== undefined) {
        const el = dataStore.getElementById(c.elementId);
        if (el) built.push({ element: el, mass: c.mass, moles: c.moles });
      } else if (c.compoundId) {
        const cmp = dataStore.getCompoundById(c.compoundId);
        if (cmp) built.push({ compound: cmp, mass: c.mass, moles: c.moles });
      }
    }
    setSelectedComponents(built);
    setTemperature(exp.temperature);
    setPressure(exp.pressure);
    setVolume(exp.volume);
    setAtmosphere(exp.atmosphere);
    setResults(exp.results);
  };

  const handleDeleteExperiment = (id: string) => {
    const updated = dataStore.deleteExperiment(id);
    setSavedExperiments(updated);
  };

  const handleSyncLabState = (): LabSnapshot => {
    return collaborationEngine.broadcastSnapshot(
      {
        components: selectedComponents.map((c) => ({
          elementId: c.element?.id,
          compoundId: c.compound?.id,
          mass: c.mass,
        })),
        temperature,
        pressure,
        volume,
        atmosphere,
        selectedCompoundId: selectedCompound?.id,
        activeTab,
      },
      `Synced ${selectedComponents.length} species @ ${temperature.toFixed(0)} K`
    );
  };

  const handleMarkStepComplete = useCallback(
    (stepNumber: number) => {
      if (!activeMission) return;
      setMissionProgress((prev) => {
        const cur = prev[activeMission.id] ?? { completedSteps: [], completed: false };
        if (cur.completedSteps.includes(stepNumber)) return prev;
        const nextSteps = [...cur.completedSteps, stepNumber];
        const done = nextSteps.length >= activeMission.steps.length;
        const nextRec: MissionProgressRecord = { completedSteps: nextSteps, completed: done };
        void dataStore.saveTutorialProgress({
          id: `prog-${activeMission.id}`,
          user_id: collaborationEngine.getSelfPeer().id,
          tutorial_id: activeMission.id,
          completed_steps: nextSteps,
          completed: done,
          score: done ? 100 : Math.round((nextSteps.length / activeMission.steps.length) * 100),
          started_at: new Date().toISOString(),
          completed_at: done ? new Date().toISOString() : null,
        });
        return { ...prev, [activeMission.id]: nextRec };
      });
    },
    [activeMission]
  );

  const handleCompleteMission = (missionId: string) => {
    const m = missions.find((x) => x.id === missionId);
    if (!m) return;
    const allSteps = m.steps.map((s) => s.step);
    setMissionProgress((prev) => ({
      ...prev,
      [missionId]: { completedSteps: allSteps, completed: true },
    }));
    void dataStore.saveTutorialProgress({
      id: `prog-${missionId}`,
      user_id: collaborationEngine.getSelfPeer().id,
      tutorial_id: missionId,
      completed_steps: allSteps,
      completed: true,
      score: 100,
      started_at: new Date().toISOString(),
      completed_at: new Date().toISOString(),
    });
    setActiveMission(null);
  };

  const handleResetMissionProgress = (missionId: string) => {
    setMissionProgress((prev) => ({
      ...prev,
      [missionId]: { completedSteps: [], completed: false },
    }));
  };

  const selectedElementsList = useMemo(
    () =>
      selectedComponents
        .map((c) => c.element)
        .filter((e): e is Element => Boolean(e)),
    [selectedComponents]
  );

  const handleTriggerWebXRReaction = () => {
    if (selectedComponents.length > 0) {
      handleRunSimulation();
    } else if (selectedCompound) {
      executeReaction(
        [{ compound: selectedCompound, mass: selectedCompound.molecular_weight * 0.25, moles: 0.25 }],
        Math.max(temperature, 600),
        pressure,
        volume,
        'oxygen'
      );
    }
  };

  return (
    <div className="min-h-screen lab-bg text-slate-100 flex flex-col">
      {/* Sticky Scientific Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-[#050914]/90 backdrop-blur-xl">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6">
          {/* Top Brand & Status Strip */}
          <div className="flex items-center justify-between gap-4 py-3">
            <button
              type="button"
              onClick={() => setActiveTab('lab')}
              className="flex items-center gap-3 text-left focus:outline-none group"
            >
              <img
                src="/branding/logo-mark.svg"
                alt="Quantum Chemistry Laboratory Emblem"
                className="w-10 h-10 rounded-xl shadow-md shadow-cyan-950/60 sm:hidden"
              />
              <img
                src="/branding/logo-wordmark.svg"
                alt="Quantum Chemistry Laboratory"
                className="hidden sm:block h-11 w-auto"
              />
              <div className="sm:hidden">
                <div className="text-sm font-extrabold tracking-tight text-white">
                  Quantum Chemistry Lab
                </div>
                <div className="text-[10px] text-cyan-300 font-mono">MOLECULAR · QUANTUM · WEBXR</div>
              </div>
            </button>

            <div className="flex items-center gap-2 sm:gap-2.5">
              {/* Active Tutorial Pill */}
              {activeMission && (
                <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-[11px] font-semibold">
                  <BookOpen className="w-3.5 h-3.5" />
                  Mission Active
                </span>
              )}

              {/* Live Presence Badge */}
              <button
                type="button"
                onClick={() => setActiveTab('collab')}
                title="Open Collaborative Lab"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 transition-colors"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                <span className="font-mono font-semibold">{Math.max(1, collabPeers.length)}</span>
              </button>

              {/* Storage / Offline Status Badge */}
              <div
                title={connectionStatus.label}
                className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-[11px] font-medium ${
                  connectionStatus.mode === 'supabase'
                    ? 'bg-emerald-950/40 border-emerald-500/35 text-emerald-300'
                    : 'bg-slate-900/90 border-slate-800 text-slate-400'
                }`}
              >
                {connectionStatus.mode === 'supabase' ? (
                  <Database className="w-3.5 h-3.5" />
                ) : (
                  <WifiOff className="w-3.5 h-3.5 text-cyan-400" />
                )}
                <span>{connectionStatus.mode === 'supabase' ? 'Cloud Sync' : 'Offline Ready'}</span>
              </div>

              {/* Procedural Sound Toggle */}
              <button
                type="button"
                onClick={handleToggleSound}
                aria-label={soundEnabled ? 'Mute lab audio' : 'Enable lab audio'}
                title={soundEnabled ? 'Mute Web Audio cues' : 'Enable Web Audio cues'}
                className={`p-2 rounded-xl border transition-colors ${
                  soundEnabled
                    ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                    : 'bg-slate-900/90 border-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* 10-Module Responsive Navigation Bar */}
          <nav
            aria-label="Laboratory Workbenches"
            className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5 pt-0.5"
          >
            {NAV_TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap border transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-cyan-500/25 to-blue-600/25 border-cyan-400/60 text-white shadow-sm shadow-cyan-950/60'
                      : 'bg-slate-900/50 border-transparent text-slate-400 hover:text-slate-100 hover:bg-slate-900/90 hover:border-slate-800'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-cyan-300' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Active Workbench Content */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-6">
        {activeTab === 'lab' && (
          <Laboratory
            elements={elements}
            compounds={compounds}
            recipes={recipes}
            selectedComponents={selectedComponents}
            temperature={temperature}
            pressure={pressure}
            volume={volume}
            atmosphere={atmosphere}
            results={results}
            isSimulating={isSimulating}
            visualizationEngine={visualizationEngine}
            soundEnabled={soundEnabled}
            savedExperiments={savedExperiments}
            onToggleSound={handleToggleSound}
            onToggleElement={handleToggleElement}
            onAddCompound={handleAddCompound}
            onRemoveComponent={handleRemoveComponent}
            onUpdateComponentMass={handleUpdateComponentMass}
            onTemperatureChange={setTemperature}
            onPressureChange={setPressure}
            onVolumeChange={setVolume}
            onAtmosphereChange={setAtmosphere}
            onRunSimulation={handleRunSimulation}
            onResetLab={handleResetLab}
            onLoadRecipe={handleLoadRecipe}
            onSaveExperiment={(t) => void handleSaveExperiment(t)}
            onLoadExperiment={handleLoadExperiment}
            onDeleteExperiment={handleDeleteExperiment}
            onOpenMLPredictor={() => setActiveTab('ml')}
            onOpenWebXR={() => setActiveTab('webxr')}
            onInspectQuantumElement={(el) => {
              setSelectedQuantumElement(el);
              setActiveTab('quantum');
            }}
          />
        )}

        {activeTab === 'studio3d' && (
          <MoleculeLibrary
            compounds={compounds}
            selectedCompound={selectedCompound}
            onSelectCompound={setSelectedCompound}
            onAddToLab={(cmp) => {
              handleAddCompound(cmp);
              setActiveTab('lab');
            }}
            onInspectSpectroscopy={(cmp) => {
              setSelectedCompound(cmp);
              setActiveTab('spectroscopy');
            }}
            onInspectQuantum={(cmp) => {
              setSelectedCompound(cmp);
              setActiveTab('quantum');
            }}
            onOpenWebXR={(cmp) => {
              setSelectedCompound(cmp);
              setActiveTab('webxr');
            }}
          />
        )}

        {activeTab === 'spectroscopy' && (
          <SpectroscopyViewer
            compounds={compounds}
            selectedCompound={selectedCompound}
            onSelectCompound={setSelectedCompound}
            selectedElements={selectedElementsList}
          />
        )}

        {activeTab === 'quantum' && (
          <QuantumLab
            elements={elements}
            compounds={compounds}
            selectedElement={selectedQuantumElement}
            selectedCompound={selectedCompound}
            onSelectElement={setSelectedQuantumElement}
            onSelectCompound={setSelectedCompound}
          />
        )}

        {activeTab === 'ph' && <PHSimulator compounds={compounds} />}

        {activeTab === 'organic' && <OrganicLab />}

        {activeTab === 'ml' && (
          <MLPredictorPanel
            elements={elements}
            compounds={compounds}
            currentVesselComponents={selectedComponents}
            currentTemperature={temperature}
            currentPressure={pressure}
            onApplyConditionsToLab={(t, p) => {
              setTemperature(t);
              setPressure(p);
              setActiveTab('lab');
            }}
          />
        )}

        {activeTab === 'webxr' && (
          <WebXRLab
            compounds={compounds}
            selectedCompound={selectedCompound}
            onSelectCompound={setSelectedCompound}
            lastReaction={results}
            onTriggerReaction={handleTriggerWebXRReaction}
            temperature={temperature}
          />
        )}

        {activeTab === 'collab' && (
          <CollaborationPanel
            peers={collabPeers}
            events={collabEvents}
            connected={collabConnected}
            roomId={collabRoomId}
            onJoinRoom={(id) => {
              collaborationEngine.joinRoom(id);
              setCollabRoomId(collaborationEngine.getRoomId());
              setCollabConnected(true);
            }}
            onLeaveRoom={() => {
              collaborationEngine.leaveRoom();
              setCollabConnected(false);
            }}
            onSyncLabState={handleSyncLabState}
            onImportSnapshot={(snap) => {
              applyLabSnapshot(snap);
              setActiveTab('lab');
            }}
          />
        )}

        {activeTab === 'tutorials' && (
          <TutorialMode
            missions={missions}
            activeMissionId={activeMission?.id ?? null}
            progressByMission={missionProgress}
            onStartMission={(mission) => {
              setActiveMission(mission);
              setActiveTab('lab');
            }}
            onResetMissionProgress={handleResetMissionProgress}
          />
        )}
      </main>

      {/* Persistent Floating Interactive Guided Tutorial Overlay */}
      {activeMission && (
        <TutorialOverlay
          mission={activeMission}
          telemetry={{
            activeTab,
            selectedElementSymbols: selectedElementsList.map((e) => e.symbol),
            selectedCompoundFormula: selectedCompound?.formula ?? null,
            temperature,
            reactionRunCount,
          }}
          completedStepIndices={missionProgress[activeMission.id]?.completedSteps ?? []}
          onMarkStepComplete={handleMarkStepComplete}
          onNavigateTab={(tab) => {
            const validTabs: MainTab[] = [
              'lab',
              'studio3d',
              'spectroscopy',
              'quantum',
              'ph',
              'organic',
              'ml',
              'webxr',
              'collab',
              'tutorials',
            ];
            if (validTabs.includes(tab as MainTab)) {
              setActiveTab(tab as MainTab);
            }
          }}
          onCompleteMission={handleCompleteMission}
          onClose={() => setActiveMission(null)}
        />
      )}
    </div>
  );
}

export default App;
