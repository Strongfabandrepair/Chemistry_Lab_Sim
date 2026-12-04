import { useMemo, useState } from 'react';
import {
  BookOpen,
  Award,
  Clock,
  CheckCircle2,
  Play,
  RotateCcw,
  Target,
  Sparkles,
} from 'lucide-react';
import type { TutorialMission } from '../types/chemistry';

export interface MissionProgressRecord {
  completedSteps: number[];
  completed: boolean;
}

interface TutorialModeProps {
  missions: TutorialMission[];
  activeMissionId: string | null;
  progressByMission: Record<string, MissionProgressRecord>;
  onStartMission: (mission: TutorialMission) => void;
  onResetMissionProgress: (missionId: string) => void;
}

export function TutorialMode({
  missions,
  activeMissionId,
  progressByMission,
  onStartMission,
  onResetMissionProgress,
}: TutorialModeProps) {
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | 'beginner' | 'intermediate' | 'advanced'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(missions.map((m) => m.category)))],
    [missions]
  );

  const filteredMissions = useMemo(() => {
    return missions.filter((m) => {
      if (difficultyFilter !== 'all' && m.difficulty_level !== difficultyFilter) return false;
      if (categoryFilter !== 'all' && m.category !== categoryFilter) return false;
      return true;
    });
  }, [missions, difficultyFilter, categoryFilter]);

  const completedCount = missions.filter((m) => progressByMission[m.id]?.completed).length;
  const masteryPct = Math.round((completedCount / Math.max(1, missions.length)) * 100);

  const getDifficultyBadge = (level: string) => {
    switch (level) {
      case 'beginner':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
      case 'intermediate':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/35';
      case 'advanced':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/35';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Hero Banner */}
      <div className="lab-card p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            Live Interactive Guided Laboratory Missions
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Learn Chemistry by Operating the Real Simulator
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Launch any mission to open the floating interactive mission guide. It stays docked while you
            operate the Reaction Vessel, Periodic Table, Spectroscopy Suite, Quantum Lab, and Electrochemistry
            cells — automatically validating your real lab actions and knowledge checks.
          </p>
        </div>

        {/* Mastery Progress Card */}
        <div className="lab-card-inner p-4 min-w-[260px] space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-amber-400" />
              Lab Mastery
            </span>
            <span className="text-sm font-mono font-bold text-cyan-300">
              {completedCount}/{missions.length} ({masteryPct}%)
            </span>
          </div>
          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-emerald-400 to-violet-400 transition-all duration-500"
              style={{ width: `${masteryPct}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-400">
            Progress persists automatically in your browser.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'beginner', 'intermediate', 'advanced'] as const).map((diff) => (
            <button
              key={diff}
              type="button"
              onClick={() => setDifficultyFilter(diff)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border transition-colors ${
                difficultyFilter === diff
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                  : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {diff === 'all' ? 'All Levels' : diff}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize border transition-colors ${
                categoryFilter === cat
                  ? 'bg-violet-500/20 border-violet-400/60 text-violet-200'
                  : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat === 'all' ? 'All Disciplines' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Mission Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filteredMissions.map((mission) => {
          const prog = progressByMission[mission.id];
          const doneSteps = prog?.completedSteps?.length ?? 0;
          const totalSteps = mission.steps.length;
          const isCompleted = Boolean(prog?.completed);
          const isActive = activeMissionId === mission.id;
          const stepPct = Math.round((doneSteps / Math.max(1, totalSteps)) * 100);

          return (
            <div
              key={mission.id}
              className={`lab-card p-5 flex flex-col justify-between gap-4 transition-all ${
                isActive
                  ? 'border-cyan-400/70 ring-1 ring-cyan-400/40'
                  : isCompleted
                  ? 'border-emerald-500/40'
                  : 'hover:border-slate-700'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase border ${getDifficultyBadge(
                        mission.difficulty_level
                      )}`}
                    >
                      {mission.difficulty_level}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium capitalize bg-slate-800 text-slate-300">
                      {mission.category}
                    </span>
                  </div>
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                      <CheckCircle2 className="w-4 h-4" />
                      Done
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs text-slate-400 font-mono">
                      <Clock className="w-3.5 h-3.5" />
                      {mission.estimated_time}m
                    </span>
                  )}
                </div>

                <div>
                  <h3 className="text-base font-bold text-white leading-snug">{mission.title}</h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">{mission.description}</p>
                </div>

                {/* Learning Objectives */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-300 flex items-center gap-1.5">
                    <Target className="w-3.5 h-3.5 text-cyan-400" />
                    Objectives ({totalSteps} steps)
                  </div>
                  <ul className="space-y-1">
                    {mission.objectives.slice(0, 3).map((obj, idx) => (
                      <li key={idx} className="text-xs text-slate-400 flex items-start gap-1.5">
                        <span className="text-cyan-400 mt-0.5">•</span>
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-800/80">
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] font-mono text-slate-400">
                    <span>Steps Verified</span>
                    <span>
                      {doneSteps}/{totalSteps}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        isCompleted ? 'bg-emerald-400' : 'bg-cyan-400'
                      }`}
                      style={{ width: `${stepPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onStartMission(mission)}
                    className="flex-1 lab-btn-primary py-2 px-3 text-xs flex items-center justify-center gap-1.5"
                  >
                    <Play className="w-3.5 h-3.5" />
                    {isActive
                      ? 'Resume Active Guide'
                      : doneSteps > 0 && !isCompleted
                      ? 'Continue Mission'
                      : isCompleted
                      ? 'Replay Mission'
                      : 'Launch Mission'}
                  </button>
                  {doneSteps > 0 && (
                    <button
                      type="button"
                      onClick={() => onResetMissionProgress(mission.id)}
                      title="Reset mission progress"
                      className="lab-btn-secondary px-2.5 py-2 text-slate-400 hover:text-white"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredMissions.length === 0 && (
          <div className="col-span-full lab-card p-10 text-center text-slate-400">
            <BookOpen className="w-10 h-10 mx-auto mb-2 opacity-40" />
            <p className="text-sm">No guided missions match the selected filters.</p>
          </div>
        )}
      </div>
    </div>
  );
}
