import {
  ArrowLeftRight,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  History,
  Minus,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Brother,
  Priest,
  ServiceAdjustment,
  ServiceCategoryKey,
  WeeklySchedule,
} from '../types/liturgy';
import {
  BrotherServiceEntry,
  BrotherServiceStat,
  computeBrotherServiceStats,
  normalizeLiturgyName,
  SERVICE_CATEGORY_LABELS,
  SERVICE_CATEGORY_ORDER,
  SERVICE_CATEGORY_SHORT_LABELS,
} from '../utils/serviceStats';

interface StatisticsViewProps {
  brothers: Brother[];
  priests: Priest[];
  savedSchedules: WeeklySchedule[];
  serviceAdjustments: ServiceAdjustment[];
  onAddAdjustment: (adjustment: Omit<ServiceAdjustment, 'id' | 'createdAtIso'>) => void;
  onAddSwapAdjustment: (params: {
    originalBrotherName: string;
    replacementBrotherName: string;
    category: ServiceCategoryKey;
    scheduleId?: string;
    priestName?: string;
    reason: string;
  }) => void;
  onRemoveAdjustment: (adjustmentId: string) => void;
}

type StatsFilter = 'all' | 'humanist' | 'novice' | 'never';
type SortKey = 'total' | 'name' | 'lastServed' | ServiceCategoryKey;

export function StatisticsView({
  brothers,
  priests,
  savedSchedules,
  serviceAdjustments,
  onAddAdjustment,
  onAddSwapAdjustment,
  onRemoveAdjustment,
}: StatisticsViewProps) {
  const [filter, setFilter] = useState<StatsFilter>('all');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('total');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [expandedBrother, setExpandedBrother] = useState<string | null>(null);

  // Swap & manual adjustment drafts inside expanded panel
  const [swapEntryKey, setSwapEntryKey] = useState<string | null>(null);
  const [swapReplacement, setSwapReplacement] = useState<string>('');
  const [swapReason, setSwapReason] = useState<string>('');

  const [manualCategory, setManualCategory] = useState<ServiceCategoryKey>('massAcolyte');
  const [manualPriest, setManualPriest] = useState<string>('');
  const [manualWeekId, setManualWeekId] = useState<string>('');
  const [manualReason, setManualReason] = useState<string>('');

  const statsList = useMemo(
    () => computeBrotherServiceStats(savedSchedules, brothers, serviceAdjustments),
    [savedSchedules, brothers, serviceAdjustments],
  );

  const sortedActiveBrothers = useMemo(
    () =>
      [...brothers.filter((b) => b.active)].sort((a, b) =>
        a.name.localeCompare(b.name, 'es'),
      ),
    [brothers],
  );

  const countsSummary = useMemo(() => {
    const totalServices = statsList.reduce((acc, s) => acc + s.total, 0);
    const neverServed = statsList.filter((s) => s.active && s.total === 0).length;
    return {
      totalServices,
      neverServed,
      weeksCount: savedSchedules.length,
    };
  }, [statsList, savedSchedules.length]);

  const filteredSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = statsList.filter((s) => {
      if (filter === 'humanist' && s.group !== 'humanist') return false;
      if (filter === 'novice' && s.group !== 'novice') return false;
      if (filter === 'never' && s.total > 0) return false;
      if (q && !s.brotherName.toLowerCase().includes(q)) return false;
      return true;
    });

    list.sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') {
        cmp = a.brotherName.localeCompare(b.brotherName, 'es');
      } else if (sortKey === 'total') {
        cmp = a.total - b.total;
      } else if (sortKey === 'lastServed') {
        cmp = (a.lastServedDate ?? '').localeCompare(b.lastServedDate ?? '');
      } else {
        cmp = a.counts[sortKey] - b.counts[sortKey];
      }
      if (cmp === 0) {
        return a.brotherName.localeCompare(b.brotherName, 'es');
      }
      return sortAsc ? cmp : -cmp;
    });

    return list;
  }, [statsList, filter, search, sortKey, sortAsc]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === 'name');
    }
  };

  const handleToggleExpand = (brotherName: string) => {
    if (expandedBrother === brotherName) {
      setExpandedBrother(null);
      setSwapEntryKey(null);
      return;
    }
    setExpandedBrother(brotherName);
    setSwapEntryKey(null);
    setSwapReplacement('');
    setSwapReason('');
    setManualCategory('massAcolyte');
    setManualPriest('');
    setManualWeekId(savedSchedules[0]?.id ?? '');
    setManualReason('');
  };

  const handleMarkMissed = (stat: BrotherServiceStat, entry: BrotherServiceEntry) => {
    onAddAdjustment({
      brotherName: stat.brotherName,
      category: entry.category,
      delta: -1,
      scheduleId: entry.scheduleId,
      priestName: entry.priestName,
      reason: `No sirvió (${entry.startDate} · ${entry.detailLabel})`,
    });
  };

  const handleConfirmSwap = (stat: BrotherServiceStat, entry: BrotherServiceEntry) => {
    if (!swapReplacement) return;
    const note =
      swapReason.trim() ||
      `Cambio (${entry.startDate} · ${entry.detailLabel})`;
    onAddSwapAdjustment({
      originalBrotherName: stat.brotherName,
      replacementBrotherName: swapReplacement,
      category: entry.category,
      scheduleId: entry.scheduleId,
      priestName: entry.priestName,
      reason: note,
    });
    setSwapEntryKey(null);
    setSwapReplacement('');
    setSwapReason('');
  };

  const handleManualDelta = (brotherName: string, delta: 1 | -1) => {
    onAddAdjustment({
      brotherName,
      category: manualCategory,
      delta,
      scheduleId: manualWeekId || undefined,
      priestName:
        manualCategory === 'massAcolyte' && manualPriest.trim()
          ? manualPriest.trim()
          : undefined,
      reason:
        manualReason.trim() ||
        `Ajuste manual (${delta > 0 ? '+1' : '-1'} ${SERVICE_CATEGORY_LABELS[manualCategory]})`,
    });
    setManualReason('');
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="w-3 h-3 text-slate-400 inline ml-1" />;
    }
    return sortAsc ? (
      <ChevronUp className="w-3 h-3 text-indigo-700 inline ml-1" />
    ) : (
      <ChevronDown className="w-3 h-3 text-indigo-700 inline ml-1" />
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-bold text-slate-900">
            Service Statistics
          </h1>
          <p className="text-sm text-slate-600 tabular-nums">
            {countsSummary.weeksCount} semanas analizadas · {countsSummary.totalServices} servicios contabilizados · {countsSummary.neverServed} hermanos activos sin servicios aún. Haz clic en cualquier hermano para registrar cambios, sustituciones o ajustes sin alterar los documentos bloqueados.
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {(
            [
              { id: 'all', label: `All (${statsList.length})` },
              {
                id: 'humanist',
                label: `Humanists (${statsList.filter((s) => s.group === 'humanist').length})`,
              },
              {
                id: 'novice',
                label: `Novices (${statsList.filter((s) => s.group === 'novice').length})`,
              },
              { id: 'never', label: `Sin servicios (${statsList.filter((s) => s.total === 0).length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search brother..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
          />
        </div>
      </div>

      {/* Main Statistics Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                <th className="py-2.5 px-4">
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="inline-flex items-center hover:text-slate-900"
                  >
                    Brother {renderSortIcon('name')}
                  </button>
                </th>
                {SERVICE_CATEGORY_ORDER.map((cat) => (
                  <th key={cat} className="py-2.5 px-2.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort(cat)}
                      className="inline-flex items-center hover:text-slate-900"
                      title={SERVICE_CATEGORY_LABELS[cat]}
                    >
                      {SERVICE_CATEGORY_SHORT_LABELS[cat]}
                      {renderSortIcon(cat)}
                    </button>
                  </th>
                ))}
                <th className="py-2.5 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('total')}
                    className="inline-flex items-center hover:text-slate-900"
                  >
                    Total {renderSortIcon('total')}
                  </button>
                </th>
                <th className="py-2.5 px-3 text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => handleSort('lastServed')}
                    className="inline-flex items-center hover:text-slate-900"
                  >
                    Last {renderSortIcon('lastServed')}
                  </button>
                </th>
                <th className="py-2.5 px-4 text-right">Edit / Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredSorted.map((stat) => {
                const isExpanded = expandedBrother === stat.brotherName;
                return (
                  <FragmentRow
                    key={stat.brotherName}
                    stat={stat}
                    isExpanded={isExpanded}
                    onToggleExpand={() => handleToggleExpand(stat.brotherName)}
                    sortedActiveBrothers={sortedActiveBrothers}
                    priests={priests}
                    savedSchedules={savedSchedules}
                    swapEntryKey={swapEntryKey}
                    setSwapEntryKey={setSwapEntryKey}
                    swapReplacement={swapReplacement}
                    setSwapReplacement={setSwapReplacement}
                    swapReason={swapReason}
                    setSwapReason={setSwapReason}
                    manualCategory={manualCategory}
                    setManualCategory={setManualCategory}
                    manualPriest={manualPriest}
                    setManualPriest={setManualPriest}
                    manualWeekId={manualWeekId}
                    setManualWeekId={setManualWeekId}
                    manualReason={manualReason}
                    setManualReason={setManualReason}
                    onMarkMissed={(entry) => handleMarkMissed(stat, entry)}
                    onConfirmSwap={(entry) => handleConfirmSwap(stat, entry)}
                    onManualDelta={(delta) => handleManualDelta(stat.brotherName, delta)}
                    onRemoveAdjustment={onRemoveAdjustment}
                  />
                );
              })}
              {filteredSorted.length === 0 && (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-sm text-slate-500">
                    No brothers match the current filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Log of Recorded Changes / Swaps */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-indigo-700" />
            <h2 className="text-sm font-semibold text-slate-900">
              Cambios y ajustes registrados ({serviceAdjustments.length})
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Se aplican automáticamente a las estadísticas y al cálculo de rotación.
          </span>
        </div>
        {serviceAdjustments.length === 0 ? (
          <div className="px-4 py-4 text-xs text-slate-500">
            No hay cambios o ajustes manuales registrados todavía. Expande cualquier hermano arriba para marcar que no sirvió en una semana o registrar un cambio con otro hermano.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
            {serviceAdjustments.map((adj) => (
              <div
                key={adj.id}
                className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-slate-900">{adj.brotherName}</span>
                    <span
                      className={`font-mono font-semibold tabular-nums ${
                        adj.delta >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {adj.delta > 0 ? `+${adj.delta}` : adj.delta}
                    </span>
                    <span className="text-slate-600">
                      {SERVICE_CATEGORY_LABELS[adj.category]}
                    </span>
                    {adj.priestName && (
                      <span className="text-slate-500">· {adj.priestName}</span>
                    )}
                    {adj.replacementBrotherName && (
                      <span className="text-indigo-700">
                        · Cambio con {adj.replacementBrotherName}
                      </span>
                    )}
                  </div>
                  {(adj.reason || adj.scheduleId) && (
                    <div className="text-slate-500">
                      {adj.scheduleId ? `Semana ${adj.scheduleId}` : ''}
                      {adj.scheduleId && adj.reason ? ' · ' : ''}
                      {adj.reason || ''}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  aria-label={`Eliminar ajuste de ${adj.brotherName}`}
                  onClick={() => onRemoveAdjustment(adj.id)}
                  className="p-1 text-slate-400 hover:text-rose-600 transition-colors shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface FragmentRowProps {
  stat: BrotherServiceStat;
  isExpanded: boolean;
  onToggleExpand: () => void;
  sortedActiveBrothers: Brother[];
  priests: Priest[];
  savedSchedules: WeeklySchedule[];
  swapEntryKey: string | null;
  setSwapEntryKey: (key: string | null) => void;
  swapReplacement: string;
  setSwapReplacement: (name: string) => void;
  swapReason: string;
  setSwapReason: (reason: string) => void;
  manualCategory: ServiceCategoryKey;
  setManualCategory: (cat: ServiceCategoryKey) => void;
  manualPriest: string;
  setManualPriest: (name: string) => void;
  manualWeekId: string;
  setManualWeekId: (id: string) => void;
  manualReason: string;
  setManualReason: (reason: string) => void;
  onMarkMissed: (entry: BrotherServiceEntry) => void;
  onConfirmSwap: (entry: BrotherServiceEntry) => void;
  onManualDelta: (delta: 1 | -1) => void;
  onRemoveAdjustment: (id: string) => void;
}

function FragmentRow({
  stat,
  isExpanded,
  onToggleExpand,
  sortedActiveBrothers,
  priests,
  savedSchedules,
  swapEntryKey,
  setSwapEntryKey,
  swapReplacement,
  setSwapReplacement,
  swapReason,
  setSwapReason,
  manualCategory,
  setManualCategory,
  manualPriest,
  setManualPriest,
  manualWeekId,
  setManualWeekId,
  manualReason,
  setManualReason,
  onMarkMissed,
  onConfirmSwap,
  onManualDelta,
  onRemoveAdjustment,
}: FragmentRowProps) {
  return (
    <>
      <tr
        onClick={onToggleExpand}
        className={`cursor-pointer transition-colors ${
          isExpanded ? 'bg-indigo-50/40' : 'hover:bg-slate-50/70'
        }`}
      >
        <td className="py-2.5 px-4">
          <div className="font-medium text-slate-900">
            {stat.brotherName}
            {!stat.active && (
              <span className="ml-1.5 text-[11px] font-normal text-slate-400">
                (Ausente)
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-500">
            {stat.group ? (stat.group === 'novice' ? 'Novice' : 'Humanist') : 'Brother'}
            {stat.year ? ` · ${stat.year}` : ''}
            {stat.excluded ? ' · Sacristán/Excluido' : ''}
          </div>
        </td>
        {SERVICE_CATEGORY_ORDER.map((cat) => (
          <td
            key={cat}
            className={`py-2.5 px-2.5 text-right font-mono text-xs tabular-nums ${
              stat.counts[cat] > 0 ? 'text-slate-800' : 'text-slate-300'
            }`}
          >
            {stat.counts[cat]}
          </td>
        ))}
        <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
          {stat.total}
          {stat.adjustmentTotal !== 0 && (
            <span
              className={`ml-1 text-[10px] ${
                stat.adjustmentTotal > 0 ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              ({stat.adjustmentTotal > 0 ? `+${stat.adjustmentTotal}` : stat.adjustmentTotal})
            </span>
          )}
        </td>
        <td className="py-2.5 px-3 text-right font-mono text-[11px] tabular-nums text-slate-500 whitespace-nowrap">
          {stat.lastServedDate || '—'}
        </td>
        <td className="py-2.5 px-4 text-right whitespace-nowrap">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleExpand();
            }}
            className="text-xs font-medium text-indigo-700 hover:text-indigo-900"
          >
            {isExpanded ? 'Ocultar' : 'Cambios / Detalle'}
          </button>
        </td>
      </tr>

      {isExpanded && (
        <tr className="bg-slate-50/70">
          <td colSpan={11} className="p-4 border-t border-slate-200">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Left: Scheduled History Entries with Missed (-1) & Swap */}
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-md overflow-hidden">
                <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-800">
                    Servicios en programas guardados ({stat.entries.length})
                  </span>
                  <span className="text-[11px] text-slate-500">
                    No altera los PDFs archivados
                  </span>
                </div>
                {stat.entries.length === 0 ? (
                  <div className="px-3.5 py-4 text-xs text-slate-500">
                    Este hermano no aparece asignado en ningún programa guardado todavía.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                    {stat.entries.map((entry) => {
                      const isSwapping = swapEntryKey === entry.key;
                      return (
                        <div key={entry.key} className="px-3.5 py-2.5 space-y-2 text-xs">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-medium text-slate-900">
                                {SERVICE_CATEGORY_LABELS[entry.category]} · {entry.detailLabel}
                              </div>
                              <div className="text-[11px] text-slate-500 tabular-nums">
                                {entry.startDate} · {entry.liturgicalWeekEn}
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onMarkMissed(entry)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 whitespace-nowrap"
                              >
                                <Minus className="w-3 h-3" />
                                No sirvió (-1)
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isSwapping) {
                                    setSwapEntryKey(null);
                                  } else {
                                    setSwapEntryKey(entry.key);
                                    setSwapReplacement('');
                                    setSwapReason('');
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                              >
                                <ArrowLeftRight className="w-3 h-3" />
                                Cambió con...
                              </button>
                            </div>
                          </div>

                          {isSwapping && (
                            <div className="p-2.5 rounded border border-slate-200 bg-slate-50 flex flex-wrap items-center gap-2">
                              <select
                                aria-label="Hermano que cubrió el servicio"
                                value={swapReplacement}
                                onChange={(e) => setSwapReplacement(e.target.value)}
                                className="bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                              >
                                <option value="">¿Quién hizo este servicio?</option>
                                {sortedActiveBrothers
                                  .filter(
                                    (b) =>
                                      normalizeLiturgyName(b.name) !==
                                      normalizeLiturgyName(stat.brotherName),
                                  )
                                  .map((b) => (
                                    <option key={b.id} value={b.name}>
                                      {b.name}
                                    </option>
                                  ))}
                              </select>
                              <input
                                type="text"
                                value={swapReason}
                                onChange={(e) => setSwapReason(e.target.value)}
                                placeholder="Nota opcional (ej. cambió por enfermedad)"
                                maxLength={120}
                                className="flex-1 min-w-[160px] bg-white border border-slate-300 rounded px-2 py-1 text-xs focus:outline-none focus:border-indigo-600"
                              />
                              <button
                                type="button"
                                disabled={!swapReplacement}
                                onClick={() => onConfirmSwap(entry)}
                                className="px-2.5 py-1 text-xs font-medium rounded bg-indigo-700 text-white hover:bg-indigo-800 disabled:opacity-45 whitespace-nowrap"
                              >
                                Guardar cambio
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Right: Manual adjustment + Active Adjustments for this Brother */}
              <div className="lg:col-span-5 space-y-3">
                <div className="bg-white border border-slate-200 rounded-md p-3.5 space-y-2.5 text-xs">
                  <div className="font-semibold text-slate-800">
                    Ajuste manual para {stat.brotherName}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="block text-[11px] text-slate-600">Servicio</label>
                      <select
                        value={manualCategory}
                        onChange={(e) =>
                          setManualCategory(e.target.value as ServiceCategoryKey)
                        }
                        className="w-full bg-white border border-slate-200 rounded px-2 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                      >
                        {SERVICE_CATEGORY_ORDER.map((cat) => (
                          <option key={cat} value={cat}>
                            {SERVICE_CATEGORY_LABELS[cat]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] text-slate-600">
                        Semana (opcional)
                      </label>
                      <select
                        value={manualWeekId}
                        onChange={(e) => setManualWeekId(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded px-2 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                      >
                        <option value="">General</option>
                        {savedSchedules.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.startDate}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {manualCategory === 'massAcolyte' && (
                    <div className="space-y-1">
                      <label className="block text-[11px] text-slate-600">
                        Padre (opcional — útil para P. Andreas)
                      </label>
                      <select
                        value={manualPriest}
                        onChange={(e) => setManualPriest(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded px-2 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                      >
                        <option value="">Cualquier padre</option>
                        {priests.map((p) => (
                          <option key={p.id} value={p.name}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <input
                    type="text"
                    value={manualReason}
                    onChange={(e) => setManualReason(e.target.value)}
                    placeholder="Motivo (ej. sustituyó en misa del miércoles)"
                    maxLength={120}
                    className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                  />

                  <div className="flex items-center gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onManualDelta(-1)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100"
                    >
                      <Minus className="w-3.5 h-3.5" />
                      Restar (-1)
                    </button>
                    <button
                      type="button"
                      onClick={() => onManualDelta(1)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Sumar (+1)
                    </button>
                  </div>
                </div>

                {stat.adjustments.length > 0 && (
                  <div className="bg-white border border-slate-200 rounded-md overflow-hidden text-xs">
                    <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 font-semibold text-slate-700">
                      Ajustes aplicados ({stat.adjustments.length})
                    </div>
                    <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto">
                      {stat.adjustments.map((adj) => (
                        <div
                          key={adj.id}
                          className="px-3 py-2 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <span
                              className={`font-mono font-semibold mr-1.5 ${
                                adj.delta >= 0 ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              {adj.delta > 0 ? `+${adj.delta}` : adj.delta}
                            </span>
                            <span className="text-slate-800">
                              {SERVICE_CATEGORY_LABELS[adj.category]}
                            </span>
                            {adj.reason && (
                              <div className="text-[11px] text-slate-500 truncate">
                                {adj.reason}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveAdjustment(adj.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                            aria-label="Revertir ajuste"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
