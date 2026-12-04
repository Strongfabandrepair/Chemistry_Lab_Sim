import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  HelpCircle,
  Lightbulb,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import type { TutorialMission } from '../types/chemistry';

export interface LiveLabTelemetry {
  activeTab: string;
  selectedElementSymbols: string[];
  selectedCompoundFormula: string | null;
  temperature: number;
  reactionRunCount: number;
}

interface TutorialOverlayProps {
  mission: TutorialMission;
  telemetry: LiveLabTelemetry;
  completedStepIndices: number[];
  onMarkStepComplete: (stepNumber: number) => void;
  onNavigateTab: (tab: string) => void;
  onCompleteMission: (missionId: string) => void;
  onClose: () => void;
}

export function TutorialOverlay({
  mission,
  telemetry,
  completedStepIndices,
  onMarkStepComplete,
  onNavigateTab,
  onCompleteMission,
  onClose,
}: TutorialOverlayProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const [collapsed, setCollapsed] = useState(false);
  const [selectedQuizOption, setSelectedQuizOption] = useState<number | null>(null);
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [reactionCountAtStepStart, setReactionCountAtStepStart] = useState(telemetry.reactionRunCount);

  const currentStep = mission.steps[stepIdx] ?? mission.steps[0];
  const totalSteps = mission.steps.length;
  const isCurrentStepCompleted = completedStepIndices.includes(currentStep.step);

  // Reset per-step quiz and reaction baseline when changing steps
  useEffect(() => {
    setSelectedQuizOption(null);
    setQuizSubmitted(false);
    setReactionCountAtStepStart(telemetry.reactionRunCount);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stepIdx, mission.id]);

  // Live automatic validation of real laboratory actions
  useEffect(() => {
    if (!currentStep?.validation || isCurrentStepCompleted) return;
    const v = currentStep.validation;

    let passed = false;
    switch (v.type) {
      case 'select_elements': {
        if (v.elementSymbols && v.elementSymbols.length > 0) {
          const upper = new Set(telemetry.selectedElementSymbols.map((s) => s.toUpperCase()));
          passed = v.elementSymbols.every((sym) => upper.has(sym.toUpperCase()));
        }
        break;
      }
      case 'set_temp_min': {
        if (typeof v.minTempK === 'number') {
          passed = telemetry.temperature >= v.minTempK;
        }
        break;
      }
      case 'run_reaction': {
        passed = telemetry.reactionRunCount > reactionCountAtStepStart;
        break;
      }
      case 'open_tab': {
        if (v.tab) {
          passed = telemetry.activeTab === v.tab;
        }
        break;
      }
      case 'select_compound': {
        if (v.compoundFormula && telemetry.selectedCompoundFormula) {
          passed =
            telemetry.selectedCompoundFormula.toLowerCase() === v.compoundFormula.toLowerCase();
        }
        break;
      }
      case 'quiz':
        // Handled explicitly via quiz submission
        break;
    }

    if (passed) {
      onMarkStepComplete(currentStep.step);
    }
  }, [
    currentStep,
    isCurrentStepCompleted,
    telemetry,
    reactionCountAtStepStart,
    onMarkStepComplete,
  ]);

  const progressPct = Math.round((completedStepIndices.length / Math.max(1, totalSteps)) * 100);
  const allStepsDone = completedStepIndices.length >= totalSteps;

  const handleQuizSubmit = () => {
    if (selectedQuizOption === null || !currentStep.validation?.quiz) return;
    setQuizSubmitted(true);
    if (selectedQuizOption === currentStep.validation.quiz.correctIndex) {
      onMarkStepComplete(currentStep.step);
    }
  };

  const getSuggestedTab = (): string | null => {
    const v = currentStep.validation;
    if (!v) return null;
    if (v.type === 'open_tab' && v.tab) return v.tab;
    if (v.type === 'select_elements' || v.type === 'set_temp_min' || v.type === 'run_reaction') {
      return 'lab';
    }
    if (v.type === 'select_compound') return 'studio3d';
    return null;
  };

  const suggestedTab = getSuggestedTab();

  return (
    <aside
      aria-label="Active Guided Lab Tutorial"
      className="fixed bottom-4 right-4 z-40 w-[min(420px,calc(100vw-2rem))] rounded-2xl border border-cyan-500/40 bg-slate-950/95 backdrop-blur-xl shadow-2xl shadow-cyan-950/50 overflow-hidden"
    >
      {/* Header Bar */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 bg-gradient-to-r from-cyan-950/90 via-slate-900/90 to-violet-950/80 border-b border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center flex-shrink-0">
            <BookOpen className="w-4 h-4 text-cyan-300" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                Guided Mission
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                Step {stepIdx + 1}/{totalSteps}
              </span>
            </div>
            <h4 className="text-sm font-bold text-white truncate">{mission.title}</h4>
          </div>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? 'Expand tutorial' : 'Collapse tutorial'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            {collapsed ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tutorial overlay"
            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-300 hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-slate-800">
        <div
          className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {!collapsed && (
        <div className="p-4 space-y-3.5 max-h-[65vh] overflow-y-auto">
          {/* Step title & status */}
          <div className="flex items-start justify-between gap-2">
            <h5 className="text-sm font-semibold text-white leading-snug">
              {currentStep.step}. {currentStep.title}
            </h5>
            {isCurrentStepCompleted ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 flex-shrink-0">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 flex-shrink-0">
                <Sparkles className="w-3 h-3" />
                Active
              </span>
            )}
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">{currentStep.content}</p>

          {/* Required Action Callout */}
          <div className="rounded-xl bg-cyan-950/40 border border-cyan-500/30 p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wide text-cyan-300">
                Lab Objective
              </span>
              {suggestedTab && telemetry.activeTab !== suggestedTab && (
                <button
                  type="button"
                  onClick={() => onNavigateTab(suggestedTab)}
                  className="text-[11px] font-semibold text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
                >
                  Open required tab →
                </button>
              )}
            </div>
            <p className="text-xs text-cyan-100 font-medium">{currentStep.actionLabel}</p>
          </div>

          {/* Inline Quiz Check */}
          {currentStep.validation?.type === 'quiz' && currentStep.validation.quiz && (
            <div className="rounded-xl bg-violet-950/30 border border-violet-500/30 p-3 space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-violet-300">
                <HelpCircle className="w-4 h-4" />
                Knowledge Check
              </div>
              <p className="text-xs text-slate-100 font-medium">
                {currentStep.validation.quiz.question}
              </p>
              <div className="space-y-1.5">
                {currentStep.validation.quiz.options.map((opt, idx) => {
                  const isCorrect = idx === currentStep.validation?.quiz?.correctIndex;
                  const isChosen = selectedQuizOption === idx;
                  let btnStyle =
                    'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:border-violet-400/50';
                  if (quizSubmitted) {
                    if (isCorrect) {
                      btnStyle = 'bg-emerald-950/70 border-emerald-500/70 text-emerald-200';
                    } else if (isChosen) {
                      btnStyle = 'bg-rose-950/70 border-rose-500/70 text-rose-200';
                    }
                  } else if (isChosen) {
                    btnStyle = 'bg-violet-900/50 border-violet-400 text-white';
                  }

                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setSelectedQuizOption(idx);
                        setQuizSubmitted(false);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-lg border text-xs transition-colors ${btnStyle}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                disabled={selectedQuizOption === null}
                onClick={handleQuizSubmit}
                className="w-full py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-xs font-semibold transition-colors"
              >
                Check Answer
              </button>
              {quizSubmitted && (
                <p
                  className={`text-xs leading-relaxed ${
                    selectedQuizOption === currentStep.validation.quiz.correctIndex
                      ? 'text-emerald-300'
                      : 'text-amber-300'
                  }`}
                >
                  {selectedQuizOption === currentStep.validation.quiz.correctIndex
                    ? 'Correct! '
                    : 'Not quite — try again. '}
                  {currentStep.validation.quiz.explanation}
                </p>
              )}
            </div>
          )}

          {/* Theory Card */}
          {currentStep.theoryCard && (
            <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3 flex gap-2.5">
              <Lightbulb className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-slate-300 leading-relaxed">
                <span className="font-semibold text-amber-300 block mb-0.5">Scientific Theory</span>
                {currentStep.theoryCard}
              </div>
            </div>
          )}

          {/* Safety Note */}
          {currentStep.safetyNote && (
            <div className="rounded-xl bg-amber-950/30 border border-amber-500/30 p-3 flex gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-amber-200 leading-relaxed">
                <span className="font-semibold text-amber-300 block mb-0.5">Lab Safety</span>
                {currentStep.safetyNote}
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
            <button
              type="button"
              disabled={stepIdx === 0}
              onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs text-slate-200 transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Prev
            </button>

            <div className="flex items-center gap-1.5">
              {!isCurrentStepCompleted && currentStep.validation?.type !== 'quiz' && (
                <button
                  type="button"
                  onClick={() => onMarkStepComplete(currentStep.step)}
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-medium transition-colors"
                >
                  Mark Done
                </button>
              )}

              {stepIdx < totalSteps - 1 ? (
                <button
                  type="button"
                  onClick={() => setStepIdx((i) => Math.min(totalSteps - 1, i + 1))}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold transition-colors"
                >
                  Next
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onMarkStepComplete(currentStep.step);
                    onCompleteMission(mission.id);
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {allStepsDone ? 'Finish Mission' : 'Complete'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
