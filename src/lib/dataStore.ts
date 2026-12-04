import {
  Compound3D,
  Element,
  Experiment,
  Recipe,
  TutorialMission,
  UserProgress,
} from '../types/chemistry';
import { ELEMENTS_DATA, ELEMENTS_BY_ID, ELEMENTS_BY_SYMBOL } from '../data/elements';
import { COMPOUNDS_DATA, COMPOUNDS_BY_ID, COMPOUNDS_BY_FORMULA } from '../data/compounds';
import { RECIPES_DATA } from '../data/recipes';
import { TUTORIALS_DATA } from '../data/tutorials';
import { isSupabaseConfigured, supabase } from './supabase';

const LS_EXPERIMENTS_KEY = 'qcl_saved_experiments_v1';
const LS_RECIPES_KEY = 'qcl_custom_recipes_v1';
const LS_TUTORIAL_PROGRESS_KEY = 'qcl_tutorial_progress_v1';

function readLocalJSON<T>(key: string, fallback: T): T {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return fallback;
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJSON<T>(key: string, value: T): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

class DataStore {
  getElementsSync(): Element[] {
    return ELEMENTS_DATA;
  }

  getElementById(id: number): Element | undefined {
    return ELEMENTS_BY_ID[id];
  }

  getElementBySymbol(symbol: string): Element | undefined {
    return ELEMENTS_BY_SYMBOL[symbol];
  }

  getCompoundsSync(): Compound3D[] {
    return COMPOUNDS_DATA;
  }

  getCompoundById(id: string): Compound3D | undefined {
    return COMPOUNDS_BY_ID[id];
  }

  getCompoundByFormula(formula: string): Compound3D | undefined {
    return COMPOUNDS_BY_FORMULA[formula];
  }

  getRecipesSync(): Recipe[] {
    const custom = readLocalJSON<Recipe[]>(LS_RECIPES_KEY, []);
    return [...RECIPES_DATA, ...custom];
  }

  getTutorialsSync(): TutorialMission[] {
    return TUTORIALS_DATA;
  }

  async loadElements(): Promise<Element[]> {
    // Offline-first: complete NIST 118-element dataset with CPK & emission data is always available.
    // Optionally verify Supabase connectivity in background without blocking UI.
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.from('elements').select('id').limit(1);
        if (!error && data && data.length > 0) {
          return ELEMENTS_DATA;
        }
      } catch {
        // Fallback silently to local dataset
      }
    }
    return ELEMENTS_DATA;
  }

  async loadCompounds(): Promise<Compound3D[]> {
    return COMPOUNDS_DATA;
  }

  async loadRecipes(): Promise<Recipe[]> {
    const localRecipes = this.getRecipesSync();
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.from('recipes').select('*');
        if (!error && data && data.length > 0) {
          const existingNames = new Set(localRecipes.map((r) => r.name.toLowerCase()));
          const merged = [...localRecipes];
          for (const row of data as Recipe[]) {
            if (!existingNames.has(row.name.toLowerCase())) {
              merged.push(row);
            }
          }
          return merged;
        }
      } catch {
        // Offline fallback
      }
    }
    return localRecipes;
  }

  saveCustomRecipe(recipe: Recipe): Recipe[] {
    const custom = readLocalJSON<Recipe[]>(LS_RECIPES_KEY, []);
    const updated = [recipe, ...custom.filter((r) => r.id !== recipe.id)];
    writeLocalJSON(LS_RECIPES_KEY, updated);
    return [...RECIPES_DATA, ...updated];
  }

  async loadTutorials(): Promise<TutorialMission[]> {
    return TUTORIALS_DATA;
  }

  getSavedExperiments(): Experiment[] {
    return readLocalJSON<Experiment[]>(LS_EXPERIMENTS_KEY, []);
  }

  async saveExperiment(experiment: Experiment): Promise<Experiment[]> {
    const current = this.getSavedExperiments();
    const updated = [experiment, ...current.filter((e) => e.id !== experiment.id)].slice(0, 50);
    writeLocalJSON(LS_EXPERIMENTS_KEY, updated);

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('experiments').upsert({
          id: experiment.id,
          title: experiment.title,
          description: experiment.description,
          temperature: experiment.temperature,
          pressure: experiment.pressure,
          volume: experiment.volume,
          atmosphere: experiment.atmosphere,
          results: experiment.results,
          visual_state: experiment.visual_state ?? {},
        });
      } catch {
        // Local persistence already succeeded
      }
    }
    return updated;
  }

  deleteExperiment(id: string): Experiment[] {
    const updated = this.getSavedExperiments().filter((e) => e.id !== id);
    writeLocalJSON(LS_EXPERIMENTS_KEY, updated);
    return updated;
  }

  getTutorialProgress(): Record<string, UserProgress> {
    return readLocalJSON<Record<string, UserProgress>>(LS_TUTORIAL_PROGRESS_KEY, {});
  }

  async saveTutorialProgress(progress: UserProgress): Promise<Record<string, UserProgress>> {
    const all = this.getTutorialProgress();
    all[progress.tutorial_id] = progress;
    writeLocalJSON(LS_TUTORIAL_PROGRESS_KEY, all);

    if (isSupabaseConfigured && supabase) {
      try {
        await supabase.from('user_progress').upsert({
          user_id: progress.user_id,
          tutorial_id: progress.tutorial_id,
          completed_steps: progress.completed_steps,
          completed: progress.completed,
          score: progress.score,
          completed_at: progress.completed_at,
        });
      } catch {
        // Local persistence already succeeded
      }
    }
    return all;
  }

  getConnectionStatus(): { mode: 'supabase' | 'offline'; label: string } {
    return isSupabaseConfigured
      ? { mode: 'supabase', label: 'Supabase Sync Active' }
      : { mode: 'offline', label: 'Local Offline Mode' };
  }
}

export const dataStore = new DataStore();
