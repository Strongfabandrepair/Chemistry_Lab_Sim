import { useMemo, useState } from 'react';
import { BookOpen, Flame, AlertCircle, Beaker, Search, Sparkles, Play } from 'lucide-react';
import type { Recipe } from '../types/chemistry';

interface RecipesBookProps {
  recipes: Recipe[];
  onLoadRecipe: (recipe: Recipe, autoRun?: boolean) => void;
}

export function RecipesBook({ recipes, onLoadRecipe }: RecipesBookProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedRecipe, setExpandedRecipe] = useState<string | null>(null);

  const categories = useMemo(
    () => ['all', ...Array.from(new Set(recipes.map((r) => r.category)))],
    [recipes]
  );

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return recipes.filter((r) => {
      if (selectedCategory !== 'all' && r.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        r.name.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.expected_products.some((p) => p.formula.toLowerCase().includes(q))
      );
    });
  }, [recipes, selectedCategory, searchQuery]);

  const getDifficultyStyle = (difficulty: string) => {
    switch (difficulty) {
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
    <div className="lab-card overflow-hidden">
      <div className="p-4 border-b border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center">
              <BookOpen className="w-4 h-4 text-cyan-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white leading-tight">Reaction Recipes</h3>
              <p className="text-[11px] text-slate-400">{recipes.length} curated classic experiments</p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-slate-400">{filteredRecipes.length} shown</span>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter recipes (e.g. thermite, NaCl, flame)..."
            className="w-full lab-input pl-8 py-1.5 text-xs"
          />
        </div>

        <div className="flex gap-1.5 flex-wrap">
          {categories.map((category) => (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                selectedCategory === category
                  ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                  : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {category === 'all' ? 'All' : category}
            </button>
          ))}
        </div>
      </div>

      <div className="max-h-[400px] overflow-y-auto p-3.5 space-y-2.5">
        {filteredRecipes.map((recipe) => {
          const isExpanded = expandedRecipe === recipe.id;
          return (
            <div
              key={recipe.id}
              className="lab-card-inner p-3.5 hover:border-cyan-500/35 transition-colors space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    {recipe.category.toLowerCase().includes('combust') ||
                    recipe.category.toLowerCase().includes('flame') ? (
                      <Flame className="w-3.5 h-3.5 text-orange-400 flex-shrink-0" />
                    ) : (
                      <Beaker className="w-3.5 h-3.5 text-cyan-400 flex-shrink-0" />
                    )}
                    <h4 className="font-semibold text-sm text-white truncate">{recipe.name}</h4>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{recipe.description}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border capitalize flex-shrink-0 ${getDifficultyStyle(
                    recipe.difficulty
                  )}`}
                >
                  {recipe.difficulty}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-slate-400">
                <span>{recipe.temperature.toFixed(0)} K</span>
                <span>{recipe.pressure} atm</span>
                <span className="capitalize">{recipe.atmosphere}</span>
                {recipe.expected_products.length > 0 && (
                  <span className="text-cyan-300">
                    → {recipe.expected_products.map((p) => p.formula).join(' + ')}
                  </span>
                )}
              </div>

              {recipe.safety_notes.length > 0 && (
                <div className="rounded-lg bg-amber-950/25 border border-amber-500/25 px-2.5 py-1.5 text-[11px] text-amber-200/90">
                  <div className="flex items-start gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      {recipe.safety_notes[0]}
                      {recipe.safety_notes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setExpandedRecipe(isExpanded ? null : recipe.id)}
                          className="ml-1.5 text-amber-300 hover:underline font-medium"
                        >
                          {isExpanded ? 'Hide' : `+${recipe.safety_notes.length - 1} more`}
                        </button>
                      )}
                    </div>
                  </div>
                  {isExpanded && (
                    <ul className="mt-1.5 space-y-0.5 pl-5 list-disc text-amber-200/80">
                      {recipe.safety_notes.slice(1).map((note, idx) => (
                        <li key={idx}>{note}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => onLoadRecipe(recipe, false)}
                  className="flex-1 lab-btn-secondary py-1.5 text-xs flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  Load
                </button>
                <button
                  type="button"
                  onClick={() => onLoadRecipe(recipe, true)}
                  className="flex-1 lab-btn-primary py-1.5 text-xs flex items-center justify-center gap-1.5"
                >
                  <Play className="w-3.5 h-3.5" />
                  Load &amp; React
                </button>
              </div>
            </div>
          );
        })}

        {filteredRecipes.length === 0 && (
          <div className="text-center text-slate-400 text-xs py-8">
            No recipes match this filter.
          </div>
        )}
      </div>
    </div>
  );
}
