import { useMemo, useState } from 'react';
import { Search, Flame, Radiation, Atom, X } from 'lucide-react';
import type { Element } from '../types/chemistry';
import { ELEMENTS_DATA } from '../data/elements';
import { getElementColorRGB } from '../lib/elementColors';

interface PeriodicTableProps {
  elements?: Element[];
  onElementSelect: (element: Element) => void;
  selectedElements: number[];
  onInspectQuantum?: (element: Element) => void;
}

type FilterMode = 'all' | 's' | 'p' | 'd' | 'f' | 'gas' | 'liquid' | 'radioactive' | 'flame';

const BLOCK_STYLES: Record<string, string> = {
  s: 'bg-rose-950/50 border-rose-500/35 hover:border-rose-400 hover:bg-rose-900/50',
  p: 'bg-sky-950/50 border-sky-500/35 hover:border-sky-400 hover:bg-sky-900/50',
  d: 'bg-amber-950/45 border-amber-500/35 hover:border-amber-400 hover:bg-amber-900/45',
  f: 'bg-emerald-950/45 border-emerald-500/35 hover:border-emerald-400 hover:bg-emerald-900/45',
};

function getElementPosition(element: Element): { row: number; col: number } {
  const id = element.id;
  if (id >= 57 && id <= 71) {
    // Lanthanides: La(57) -> col 4 ... Lu(71) -> col 18
    return { row: 9, col: id - 53 };
  }
  if (id >= 89 && id <= 103) {
    // Actinides: Ac(89) -> col 4 ... Lr(103) -> col 18
    return { row: 10, col: id - 85 };
  }
  const row = element.period;
  const col = element.group_number ?? 1;
  return { row, col };
}

function getPhaseTextClass(phase: string): string {
  switch (phase) {
    case 'gas':
      return 'text-emerald-300';
    case 'liquid':
      return 'text-sky-300';
    default:
      return 'text-slate-100';
  }
}

export function PeriodicTable({
  elements = ELEMENTS_DATA,
  onElementSelect,
  selectedElements,
  onInspectQuantum,
}: PeriodicTableProps) {
  const [hoveredElement, setHoveredElement] = useState<Element | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');

  const inspectedElement = useMemo(() => {
    if (hoveredElement) return hoveredElement;
    if (selectedElements.length > 0) {
      const lastId = selectedElements[selectedElements.length - 1];
      return elements.find((e) => e.id === lastId) ?? elements[0] ?? null;
    }
    return elements[0] ?? null;
  }, [hoveredElement, selectedElements, elements]);

  const matchingIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const set = new Set<number>();
    for (const el of elements) {
      let ok = true;
      if (filterMode === 's' || filterMode === 'p' || filterMode === 'd' || filterMode === 'f') {
        ok = el.group_block === filterMode;
      } else if (filterMode === 'gas' || filterMode === 'liquid') {
        ok = el.phase_at_stp === filterMode;
      } else if (filterMode === 'radioactive') {
        ok = el.is_radioactive;
      } else if (filterMode === 'flame') {
        ok = Boolean(el.flame_color);
      }

      if (ok && q) {
        ok =
          el.name.toLowerCase().includes(q) ||
          el.symbol.toLowerCase().includes(q) ||
          String(el.id) === q;
      }
      if (ok) set.add(el.id);
    }
    return set;
  }, [elements, searchQuery, filterMode]);

  const hasActiveFilter = searchQuery.trim().length > 0 || filterMode !== 'all';

  return (
    <div className="space-y-3">
      {/* Top Toolbar: Search + Block/Property Filters */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search symbol, name, or Z..."
            className="w-full lab-input pl-9 pr-8 py-1.5 text-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              ['all', 'All (118)'],
              ['s', 's-block'],
              ['p', 'p-block'],
              ['d', 'd-block'],
              ['f', 'f-block'],
              ['gas', 'Gases'],
              ['liquid', 'Liquids'],
              ['flame', 'Flame Test'],
              ['radioactive', 'Radioactive'],
            ] as Array<[FilterMode, string]>
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setFilterMode(mode)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                filterMode === mode
                  ? 'bg-cyan-500/20 border-cyan-400/60 text-cyan-200'
                  : 'bg-slate-900/80 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Dedicated Non-Overlapping Element Inspector Strip */}
      {inspectedElement && (
        <div className="lab-card-inner px-4 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="w-12 h-12 rounded-xl border-2 flex flex-col items-center justify-center flex-shrink-0 shadow-inner relative"
              style={{
                backgroundColor: `${getElementColorRGB(inspectedElement.color)}28`,
                borderColor: inspectedElement.cpk_color || getElementColorRGB(inspectedElement.color),
              }}
            >
              <span className="text-[9px] font-mono text-slate-300 leading-none">
                {inspectedElement.id}
              </span>
              <span className="text-lg font-extrabold text-white leading-tight">
                {inspectedElement.symbol}
              </span>
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-bold text-white">{inspectedElement.name}</span>
                <span className="text-[11px] font-mono text-slate-400">
                  {inspectedElement.atomic_mass.toFixed(3)} u
                </span>
                <span
                  className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-800 ${getPhaseTextClass(
                    inspectedElement.phase_at_stp
                  )}`}
                >
                  {inspectedElement.phase_at_stp}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800/90 text-cyan-300">
                  {inspectedElement.group_block}-block
                </span>
                {inspectedElement.is_radioactive && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    <Radiation className="w-3 h-3" />
                    Radioactive
                  </span>
                )}
                {inspectedElement.flame_color && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 border border-slate-700">
                    <Flame className="w-3 h-3" style={{ color: inspectedElement.flame_color }} />
                    Flame
                  </span>
                )}
              </div>
              <div className="text-[11px] font-mono text-slate-400 truncate mt-0.5">
                {inspectedElement.electron_config}
                {inspectedElement.oxidation_states.length > 0 && (
                  <span className="ml-2 text-slate-500">
                    Ox: {inspectedElement.oxidation_states.slice(0, 5).join(', ')}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div>
              <div className="text-[10px] uppercase text-slate-500">EN (Pauling)</div>
              <div className="font-mono font-semibold text-slate-200">
                {inspectedElement.electronegativity ?? '—'}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-slate-500">MP / BP</div>
              <div className="font-mono font-semibold text-slate-200">
                {inspectedElement.melting_point ? `${inspectedElement.melting_point.toFixed(0)} K` : '—'} /{' '}
                {inspectedElement.boiling_point ? `${inspectedElement.boiling_point.toFixed(0)} K` : '—'}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-slate-500">IE₁</div>
              <div className="font-mono font-semibold text-slate-200">
                {inspectedElement.ionization_energy.toFixed(0)} kJ/mol
              </div>
            </div>
            {onInspectQuantum && (
              <button
                type="button"
                onClick={() => onInspectQuantum(inspectedElement)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-violet-500/20 hover:bg-violet-500/30 border border-violet-500/40 text-violet-200 text-xs font-medium transition-colors"
              >
                <Atom className="w-3.5 h-3.5" />
                Orbitals
              </button>
            )}
          </div>
        </div>
      )}

      {/* Full 18-Column IUPAC Periodic Table Grid */}
      <div className="overflow-x-auto pb-1">
        <div
          className="grid gap-1 min-w-[820px]"
          style={{
            gridTemplateColumns: 'repeat(18, minmax(0, 1fr))',
            gridTemplateRows: 'repeat(7, minmax(52px, auto)) 10px repeat(2, minmax(52px, auto))',
          }}
        >
          {/* f-block bridge markers in Period 6 & 7 Group 3 */}
          <div
            style={{ gridRow: 6, gridColumn: 3 }}
            className="rounded-md border border-dashed border-emerald-500/40 bg-emerald-950/20 flex flex-col items-center justify-center text-[9px] font-mono text-emerald-300/80 select-none"
          >
            <span>57–71</span>
            <span>La–Lu</span>
          </div>
          <div
            style={{ gridRow: 7, gridColumn: 3 }}
            className="rounded-md border border-dashed border-emerald-500/40 bg-emerald-950/20 flex flex-col items-center justify-center text-[9px] font-mono text-emerald-300/80 select-none"
          >
            <span>89–103</span>
            <span>Ac–Lr</span>
          </div>

          {/* Lanthanide / Actinide Row Labels */}
          <div
            style={{ gridRow: 9, gridColumn: '1 / span 3' }}
            className="flex items-center justify-end pr-2 text-[10px] font-semibold uppercase tracking-wider text-emerald-400/80 select-none"
          >
            Lanthanides →
          </div>
          <div
            style={{ gridRow: 10, gridColumn: '1 / span 3' }}
            className="flex items-center justify-end pr-2 text-[10px] font-semibold uppercase tracking-wider text-emerald-400/80 select-none"
          >
            Actinides →
          </div>

          {elements.map((element) => {
            const { row, col } = getElementPosition(element);
            const isSelected = selectedElements.includes(element.id);
            const isMatched = matchingIds.has(element.id);
            const dimmed = hasActiveFilter && !isMatched;

            return (
              <button
                key={element.id}
                type="button"
                onClick={() => onElementSelect(element)}
                onMouseEnter={() => setHoveredElement(element)}
                onFocus={() => setHoveredElement(element)}
                title={`${element.id} ${element.name} (${element.symbol}) — ${element.atomic_mass.toFixed(2)} u`}
                className={`
                  relative border rounded-md px-0.5 py-1 flex flex-col items-center justify-between
                  cursor-pointer transition-all duration-150 select-none
                  ${BLOCK_STYLES[element.group_block] ?? 'bg-slate-900/60 border-slate-700'}
                  ${
                    isSelected
                      ? 'ring-2 ring-cyan-300 border-cyan-300 scale-[1.04] z-20 shadow-lg shadow-cyan-500/30'
                      : 'z-0'
                  }
                  ${dimmed ? 'opacity-20 grayscale' : 'opacity-100'}
                `}
                style={{ gridRow: row, gridColumn: col }}
              >
                <div className="w-full flex items-center justify-between px-0.5">
                  <span className="text-[8px] font-mono text-slate-400 leading-none">{element.id}</span>
                  <span
                    className="w-2 h-2 rounded-full border border-white/20 flex-shrink-0"
                    style={{ backgroundColor: getElementColorRGB(element.color) }}
                  />
                </div>
                <span className={`text-sm font-extrabold leading-tight ${getPhaseTextClass(element.phase_at_stp)}`}>
                  {element.symbol}
                </span>
                <span className="text-[7px] text-slate-400 truncate max-w-full leading-none px-0.5">
                  {element.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[11px] text-slate-400">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-rose-950/70 border border-rose-500/50" />
            s-block
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-sky-950/70 border border-sky-500/50" />
            p-block
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-amber-950/70 border border-amber-500/50" />
            d-block
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-emerald-950/70 border border-emerald-500/50" />
            f-block
          </span>
        </div>
        <div className="flex items-center gap-3 font-mono text-[10px]">
          <span className="text-slate-200">Solid</span>
          <span className="text-sky-300">Liquid</span>
          <span className="text-emerald-300">Gas</span>
          <span className="text-cyan-300">Click element to add/remove</span>
        </div>
      </div>
    </div>
  );
}
