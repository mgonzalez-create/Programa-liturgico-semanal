import {
  CalendarPlus,
  Check,
  Lock,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { FR_ANDREAS_ORDINARY_ACOLYTES } from '../data/officialData';
import {
  Brother,
  ChapelSlot,
  HomilyAssignment,
  LiturgicalRule,
  Priest,
  ServiceAdjustment,
  WeeklySchedule,
} from '../types/liturgy';
import { formatHomilyDateLabel } from '../utils/liturgicalCalendar';
import {
  findAssignmentConflict,
  isBrotherOrdinaryForPriest,
} from '../utils/schedulerEngine';
import { computePriestAcolyteStats, normalizeLiturgyName } from '../utils/serviceStats';

interface PriestsViewProps {
  priests: Priest[];
  brothers: Brother[];
  chapels: ChapelSlot[];
  rules: LiturgicalRule[];
  homilies: HomilyAssignment[];
  activeSchedule: WeeklySchedule;
  savedSchedules: WeeklySchedule[];
  serviceAdjustments: ServiceAdjustment[];
  isReadOnlySchedule: boolean;
  weekStartDate: string;
  weekEndDate: string;
  onToggleActive: (id: string) => void;
  onToggleNeedsAcolyte: (id: string) => void;
  onToggleHomilyEligible: (id: string) => void;
  onAddHomily: (date: string, priestName: string) => void;
  onRemoveHomily: (homilyId: string) => void;
  onAddPriest: (priest: Priest) => void;
  onDeletePriest: (id: string) => void;
  onResetPriests: () => void;
  onChangeMassAcolyte: (slotId: string, acolyteName: string) => void;
  onUpdatePriestOrdinaryAcolytes: (
    priestId: string,
    nextOrdinaries: string[],
  ) => void;
  onTogglePriestAllowOtherAcolytes: (priestId: string) => void;
  onUnlockScheduleEdit?: () => void;
}

type PriestsFilter = 'all' | 'active' | 'inactive' | 'acolyte' | 'homily';

export function PriestsView({
  priests,
  brothers,
  chapels,
  rules,
  homilies,
  activeSchedule,
  savedSchedules,
  serviceAdjustments,
  isReadOnlySchedule,
  weekStartDate,
  weekEndDate,
  onToggleActive,
  onToggleNeedsAcolyte,
  onToggleHomilyEligible,
  onAddHomily,
  onRemoveHomily,
  onAddPriest,
  onDeletePriest,
  onResetPriests,
  onChangeMassAcolyte,
  onUpdatePriestOrdinaryAcolytes,
  onTogglePriestAllowOtherAcolytes,
  onUnlockScheduleEdit,
}: PriestsViewProps) {
  const [filter, setFilter] = useState<PriestsFilter>('all');
  const [search, setSearch] = useState('');
  const [name, setName] = useState('');
  const [defaultChapel, setDefaultChapel] = useState('');
  const [rowDates, setRowDates] = useState<Record<string, string>>({});
  const [addingOrdinaryForPriestId, setAddingOrdinaryForPriestId] = useState<string | null>(
    null,
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return priests.filter((p) => {
      if (filter === 'active' && !p.active) return false;
      if (filter === 'inactive' && p.active) return false;
      if (filter === 'acolyte' && !p.active) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [priests, filter, search]);

  const activeCount = priests.filter((p) => p.active).length;
  const inactiveCount = priests.length - activeCount;
  const acolyteRequiredCount = priests.filter(
    (p) => p.active && p.needsAcolyte !== false,
  ).length;
  const homilyEligibleCount = priests.filter((p) => p.homilyEligible !== false).length;

  const sortedHomilies = useMemo(
    () => [...homilies].sort((a, b) => a.date.localeCompare(b.date)),
    [homilies],
  );

  const allSchedulesForStats = useMemo(() => {
    const map = new Map<string, WeeklySchedule>();
    for (const s of savedSchedules) map.set(s.id, s);
    return Array.from(map.values());
  }, [savedSchedules]);

  const activeBrothers = useMemo(
    () =>
      [...brothers.filter((b) => b.active)].sort((a, b) =>
        a.name.localeCompare(b.name, 'es'),
      ),
    [brothers],
  );

  const massRowByPriestNorm = useMemo(() => {
    const map = new Map<string, WeeklySchedule['massSchedule'][number]>();
    for (const row of activeSchedule.massSchedule) {
      const pNorm = normalizeLiturgyName(row.priest ?? '');
      if (pNorm && pNorm !== 'open' && !map.has(pNorm)) {
        map.set(pNorm, row);
      }
    }
    return map;
  }, [activeSchedule]);

  const specialOrdinaryPriests = useMemo(
    () =>
      priests.filter(
        (p) =>
          p.id === 'priest-andreas-kramarz' ||
          Boolean(p.ordinaryAcolytes && p.ordinaryAcolytes.length > 0),
      ),
    [priests],
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = name.trim();
    if (!clean) return;
    const formatted = clean.startsWith('Fr.') ? clean : `Fr. ${clean}`;
    onAddPriest({
      id: `custom-pr-${Date.now()}`,
      name: formatted,
      active: true,
      needsAcolyte: true,
      homilyEligible: true,
      defaultChapel: defaultChapel.trim() || undefined,
    });
    setName('');
    setDefaultChapel('');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-bold text-slate-900">
            Official Priests Roster
          </h1>
          <p className="text-sm text-slate-600">
            {activeCount} Active · {inactiveCount} Absent · {homilyEligibleCount} eligible for Homily. Manage priest availability, <strong>Acolyte</strong> assignments &amp; ordinary lists, and <strong>Homily</strong> dates.
          </p>
        </div>
        <button
          type="button"
          onClick={onResetPriests}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Restore Official Roster
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {/* Filter + Search */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: `All (${priests.length})` },
                  { id: 'active', label: `Active (${activeCount})` },
                  { id: 'inactive', label: `Absent (${inactiveCount})` },
                  { id: 'acolyte', label: `Acolyte (${acolyteRequiredCount})` },
                  { id: 'homily', label: `Homily (${homilyEligibleCount})` },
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
                placeholder="Search priest..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          {filter === 'acolyte' ? (
            <div className="space-y-5">
              {isReadOnlySchedule && (
                <div className="px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-100/80 text-xs text-slate-700 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    La semana activa ({activeSchedule.startDate}) está en modo solo lectura. Pulsa <strong>Editar</strong> si deseas cambiar el acólito asignado.
                  </span>
                  {onUnlockScheduleEdit && (
                    <button
                      type="button"
                      onClick={onUnlockScheduleEdit}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0"
                    >
                      <Pencil className="w-3 h-3" />
                      Editar
                    </button>
                  )}
                </div>
              )}

              {/* Ordinary Acolytes Box for Fr. Andreas Kramarz (and any configured priest) */}
              {specialOrdinaryPriests.map((ordPriest) => {
                const ordinaryList =
                  ordPriest.ordinaryAcolytes && ordPriest.ordinaryAcolytes.length > 0
                    ? ordPriest.ordinaryAcolytes
                    : ordPriest.id === 'priest-andreas-kramarz'
                      ? FR_ANDREAS_ORDINARY_ACOLYTES
                      : [];
                const priestStats = computePriestAcolyteStats(
                  allSchedulesForStats,
                  ordPriest.name,
                  brothers,
                  serviceAdjustments,
                );
                const massRow = massRowByPriestNorm.get(normalizeLiturgyName(ordPriest.name));
                const currentAssigned = massRow?.acolyte ?? '';
                const allowOthers = Boolean(ordPriest.allowOtherAcolytes);
                const isAddingHere = addingOrdinaryForPriestId === ordPriest.id;
                const ordNormSet = new Set(ordinaryList.map(normalizeLiturgyName));
                const availableToAdd = activeBrothers.filter(
                  (b) => !ordNormSet.has(normalizeLiturgyName(b.name)),
                );

                // History-balanced recommendation for Fr. Andreas: least times with him first, then active & non-conflicting
                const sortedRecommended = ordinaryList
                  .map((broName) => {
                    const broObj = brothers.find(
                      (b) => normalizeLiturgyName(b.name) === normalizeLiturgyName(broName),
                    );
                    const stat = priestStats.get(broObj?.name ?? broName) ?? {
                      count: 0,
                      lastDate: null,
                    };
                    const conflict =
                      massRow && broObj?.active
                        ? findAssignmentConflict(
                            activeSchedule,
                            { section: 'acolyte', slotId: massRow.slotId },
                            broObj.name,
                            rules,
                            brothers,
                            chapels,
                            false,
                            priests,
                          )
                        : null;
                    return {
                      broName: broObj?.name ?? broName,
                      broObj,
                      stat,
                      conflict,
                    };
                  })
                  .sort((a, b) => {
                    if (a.stat.count !== b.stat.count) return a.stat.count - b.stat.count;
                    const dA = a.stat.lastDate ?? '';
                    const dB = b.stat.lastDate ?? '';
                    return dA.localeCompare(dB);
                  });

                const bestAutoPick = sortedRecommended.find(
                  (item) =>
                    item.broObj?.active &&
                    !item.conflict &&
                    normalizeLiturgyName(item.broName) !== normalizeLiturgyName(currentAssigned),
                ) ?? sortedRecommended.find((item) => item.broObj?.active && !item.conflict);

                return (
                  <div
                    key={ordPriest.id}
                    className="bg-white border border-slate-200 rounded-lg overflow-hidden"
                  >
                    <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-indigo-700 shrink-0" />
                          <h2 className="text-sm font-semibold text-slate-900">
                            {ordPriest.name} — Acólitos ordinarios ({ordinaryList.length})
                          </h2>
                        </div>
                        <p className="text-xs text-slate-600">
                          {ordPriest.defaultChapel || 'Misa diaria'} ·{' '}
                          {allowOthers
                            ? 'Modo abierto: puede elegirse cualquier hermano activo además de sus ordinarios.'
                            : 'Por defecto solo se rota entre estos acólitos ordinarios (usando todo el historial).'}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          aria-pressed={allowOthers}
                          onClick={() => onTogglePriestAllowOtherAcolytes(ordPriest.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                            allowOthers
                              ? 'bg-indigo-700 border-indigo-700 text-white hover:bg-indigo-800'
                              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          {allowOthers ? 'Otro hermano permitido' : 'Elegir otro hermano'}
                        </button>

                        {massRow && bestAutoPick && (
                          <button
                            type="button"
                            disabled={isReadOnlySchedule}
                            title={`Sugerencia equilibrada según historial: ${bestAutoPick.broName} (${bestAutoPick.stat.count}×)`}
                            onClick={() =>
                              onChangeMassAcolyte(massRow.slotId, bestAutoPick.broName)
                            }
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            Auto-elegir ({bestAutoPick.broName.replace(/^Br\.\s*/i, '')})
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="divide-y divide-slate-100">
                      {sortedRecommended.map(({ broName, broObj, stat, conflict }) => {
                        const isAssignedThisWeek =
                          Boolean(currentAssigned) &&
                          normalizeLiturgyName(currentAssigned) === normalizeLiturgyName(broName);
                        const isAbsent = broObj ? !broObj.active : false;
                        return (
                          <div
                            key={broName}
                            className={`px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-sm ${
                              isAssignedThisWeek ? 'bg-indigo-50/50' : 'hover:bg-slate-50/70'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-medium text-slate-900">{broName}</span>
                                {broObj?.excludeFromAcolyte && (
                                  <span className="text-[11px] text-slate-500">
                                    (Sacristán · habilitado aquí)
                                  </span>
                                )}
                                {isAbsent && (
                                  <span className="text-[11px] text-rose-600">(Ausente)</span>
                                )}
                              </div>
                              <div className="text-xs text-slate-500">
                                {broObj
                                  ? `${broObj.group === 'novice' ? 'Novice' : 'Humanist'} · ${broObj.year}`
                                  : 'Hermano registrado'}
                                {conflict && !isAssignedThisWeek ? ` · ${conflict}` : ''}
                              </div>
                            </div>

                            <div className="flex items-center gap-3 shrink-0">
                              <div className="text-right">
                                <div className="text-xs font-semibold text-slate-800 tabular-nums">
                                  {stat.count} {stat.count === 1 ? 'vez' : 'veces'}
                                </div>
                                <div className="text-[11px] text-slate-400 tabular-nums">
                                  {stat.lastDate ? `Última: ${stat.lastDate}` : 'Sin historial aún'}
                                </div>
                              </div>

                              {massRow && (
                                <button
                                  type="button"
                                  disabled={isReadOnlySchedule || isAbsent}
                                  onClick={() =>
                                    onChangeMassAcolyte(
                                      massRow.slotId,
                                      isAssignedThisWeek ? '' : broName,
                                    )
                                  }
                                  className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed ${
                                    isAssignedThisWeek
                                      ? 'bg-indigo-700 border-indigo-700 text-white hover:bg-indigo-800'
                                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                  }`}
                                >
                                  {isAssignedThisWeek ? 'Asignado' : 'Elegir'}
                                </button>
                              )}

                              <button
                                type="button"
                                aria-label={`Quitar a ${broName} de ordinarios de ${ordPriest.name}`}
                                onClick={() =>
                                  onUpdatePriestOrdinaryAcolytes(
                                    ordPriest.id,
                                    ordinaryList.filter(
                                      (n) =>
                                        normalizeLiturgyName(n) !==
                                        normalizeLiturgyName(broName),
                                    ),
                                  )
                                }
                                className="p-1 text-slate-400 hover:text-rose-600 transition-colors shrink-0"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      {isAddingHere ? (
                        <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                          <select
                            aria-label={`Añadir acólito ordinario a ${ordPriest.name}`}
                            defaultValue=""
                            onChange={(e) => {
                              const picked = e.target.value;
                              if (!picked) return;
                              onUpdatePriestOrdinaryAcolytes(ordPriest.id, [
                                ...ordinaryList,
                                picked,
                              ]);
                              setAddingOrdinaryForPriestId(null);
                            }}
                            className="w-full max-w-xs bg-white border border-slate-300 rounded-md px-2.5 py-1 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                          >
                            <option value="">Seleccionar hermano...</option>
                            {availableToAdd.map((b) => (
                              <option key={b.id} value={b.name}>
                                {b.name} ({b.group === 'novice' ? 'Novice' : 'Humanist'} · {b.year})
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={() => setAddingOrdinaryForPriestId(null)}
                            className="text-xs text-slate-500 hover:text-slate-800 px-2 py-1"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAddingOrdinaryForPriestId(ordPriest.id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:text-indigo-900"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Agregar acólito ordinario
                        </button>
                      )}

                      {ordPriest.id === 'priest-andreas-kramarz' && (
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePriestOrdinaryAcolytes(
                              ordPriest.id,
                              FR_ANDREAS_ORDINARY_ACOLYTES,
                            )
                          }
                          className="text-xs text-slate-500 hover:text-slate-800 whitespace-nowrap"
                        >
                          Restaurar lista base (6)
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Per-Priest Acolyte Selection Table for the Active Week */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Elegir acólito por padre — {activeSchedule.liturgicalWeekEn || activeSchedule.startDate}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Asigna o cambia directamente el acólito de cada padre para la semana activa. Los padres con acólitos ordinarios usan su lista propia salvo que actives <strong>Elegir otro hermano</strong>.
                  </p>
                </div>

                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50/60 border-b border-slate-200 text-xs font-semibold text-slate-700">
                      <th className="py-2.5 px-4">Priest &amp; Mass Slot</th>
                      <th className="py-2.5 px-3 text-center">Needs Acolyte</th>
                      <th className="py-2.5 px-4 text-right">Assigned Acolyte</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((p) => {
                      const needsAcolyte = p.needsAcolyte !== false;
                      const massRow = massRowByPriestNorm.get(normalizeLiturgyName(p.name));
                      const pStats = computePriestAcolyteStats(
                        allSchedulesForStats,
                        p.name,
                        brothers,
                        serviceAdjustments,
                      );
                      const hasOrdinaries = Boolean(p.ordinaryAcolytes?.length);
                      const strictOrdinaryOnly = hasOrdinaries && !p.allowOtherAcolytes;
                      const currentVal = massRow?.acolyte ?? '';

                      const candidatePool = strictOrdinaryOnly
                        ? activeBrothers.filter(
                            (b) =>
                              b.name === currentVal || isBrotherOrdinaryForPriest(b.name, p),
                          )
                        : activeBrothers;

                      const validOptions = massRow
                        ? candidatePool.filter((b) => {
                            if (b.name === currentVal) return true;
                            return (
                              findAssignmentConflict(
                                activeSchedule,
                                { section: 'acolyte', slotId: massRow.slotId },
                                b.name,
                                rules,
                                brothers,
                                chapels,
                                false,
                                priests,
                              ) === null
                            );
                          })
                        : [];

                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-2.5 px-4">
                            <div className="font-medium text-slate-900">{p.name}</div>
                            <div className="text-xs text-slate-500">
                              {massRow
                                ? `${massRow.place.trim() || 'Oratory'} · ${massRow.time.trim()}`
                                : p.defaultChapel || 'Not assigned to a Mass slot this week'}
                            </div>
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              aria-pressed={needsAcolyte}
                              onClick={() => onToggleNeedsAcolyte(p.id)}
                              className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded border transition-colors ${
                                needsAcolyte
                                  ? 'bg-indigo-50 border-indigo-200 text-indigo-800 hover:bg-indigo-100'
                                  : 'bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200/70'
                              }`}
                            >
                              {needsAcolyte ? (
                                <Check className="w-3 h-3" />
                              ) : (
                                <Minus className="w-3 h-3" />
                              )}
                              {needsAcolyte ? 'Yes' : 'Blank'}
                            </button>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            {!massRow ? (
                              <span className="text-xs text-slate-400">—</span>
                            ) : !needsAcolyte ? (
                              <span className="text-xs text-slate-400 italic">Left blank</span>
                            ) : (
                              <select
                                aria-label={`Acolyte for ${p.name}`}
                                value={currentVal}
                                disabled={isReadOnlySchedule}
                                onChange={(e) =>
                                  onChangeMassAcolyte(massRow.slotId, e.target.value)
                                }
                                className="w-full max-w-[230px] bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 disabled:bg-slate-100 disabled:text-slate-500"
                              >
                                <option value="">— Sin asignar —</option>
                                {currentVal &&
                                  !validOptions.some((b) => b.name === currentVal) && (
                                    <option value={currentVal}>{currentVal}</option>
                                  )}
                                {validOptions.map((b) => {
                                  const cnt = pStats.get(b.name)?.count ?? 0;
                                  return (
                                    <option key={b.id} value={b.name}>
                                      {b.name} ({cnt}×)
                                    </option>
                                  );
                                })}
                              </select>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : filter === 'homily' ? (
            <div className="space-y-5">
              {/* Active week homilies summary */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">
                      Assigned Homilies This Week ({sortedHomilies.length})
                    </h2>
                    <p className="text-xs text-slate-500">
                      Shown under <strong>Homilies</strong> below Mass Schedule. The same priest can be selected multiple times.
                    </p>
                  </div>
                </div>
                {sortedHomilies.length === 0 ? (
                  <div className="px-4 py-4 text-xs text-slate-500">
                    No homilies assigned for this week yet. Check an eligible priest, choose a date, and click <strong>Select</strong>.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {sortedHomilies.map((h) => (
                      <div
                        key={h.id}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="font-mono text-xs tabular-nums text-slate-600 shrink-0">
                            {formatHomilyDateLabel(h.date)} ({h.date})
                          </span>
                          <span className="font-medium text-slate-900 truncate">{h.priest}</span>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove homily by ${h.priest}`}
                          onClick={() => onRemoveHomily(h.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Homily Eligibility + Date Table */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Homily · Eligible Priests &amp; Date
                  </h2>
                  <p className="text-xs text-slate-500">
                    Check the box to mark a priest as eligible (unlimited reuse) and pick the date of the homily.
                  </p>
                </div>
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50/60 border-b border-slate-200 text-xs font-semibold text-slate-700">
                      <th className="py-2.5 px-4">Priest</th>
                      <th className="py-2.5 px-3 text-center">Eligible</th>
                      <th className="py-2.5 px-4 text-right">Date &amp; Assignment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((p) => {
                      const eligible = p.homilyEligible !== false;
                      const dateVal = rowDates[p.id] ?? weekStartDate;
                      const priestHomilies = sortedHomilies.filter((h) => h.priest === p.name);
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-2.5 px-4">
                            <div className="font-medium text-slate-900">
                              {p.name}
                              {!p.active && (
                                <span className="ml-2 text-xs font-normal text-slate-400">
                                  (Absent)
                                </span>
                              )}
                            </div>
                            {priestHomilies.length > 0 && (
                              <div className="text-xs text-indigo-700 mt-0.5">
                                Assigned: {priestHomilies.map((h) => formatHomilyDateLabel(h.date)).join(', ')}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <label className="inline-flex items-center justify-center cursor-pointer">
                              <input
                                type="checkbox"
                                aria-label={`Eligible for homily ${p.name}`}
                                checked={eligible}
                                onChange={() => onToggleHomilyEligible(p.id)}
                                className="h-4 w-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600 cursor-pointer"
                              />
                            </label>
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <input
                                type="date"
                                aria-label={`Homily date for ${p.name}`}
                                value={dateVal}
                                min={weekStartDate}
                                max={weekEndDate}
                                disabled={!eligible || !p.active}
                                onChange={(e) =>
                                  setRowDates((prev) => ({ ...prev, [p.id]: e.target.value }))
                                }
                                className="bg-white border border-slate-200 rounded-md px-2 py-1 text-xs font-mono tabular-nums text-slate-800 focus:outline-none focus:border-indigo-600 disabled:bg-slate-100 disabled:text-slate-400"
                              />
                              <button
                                type="button"
                                disabled={!eligible || !p.active || !dateVal}
                                onClick={() => onAddHomily(dateVal, p.name)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                              >
                                <CalendarPlus className="w-3.5 h-3.5" />
                                Select
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={3} className="py-8 text-center text-sm text-slate-500">
                          No priests match the current filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Standard Priests Table */
            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                    <th className="py-2.5 px-4">Priest</th>
                    <th className="py-2.5 px-3">Usual Chapel / Oratory</th>
                    <th className="py-2.5 px-4 text-right">Status &amp; Acolyte</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((p) => {
                    const needsAcolyte = p.needsAcolyte !== false;
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-2.5 px-4">
                          <div className="font-medium text-slate-900">{p.name}</div>
                          {p.ordinaryAcolytes && p.ordinaryAcolytes.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setFilter('acolyte')}
                              className="text-[11px] font-medium text-indigo-700 hover:underline"
                            >
                              {p.ordinaryAcolytes.length} acólitos ordinarios →
                            </button>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-xs text-slate-600">
                          {p.defaultChapel || '—'}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-2">
                          <button
                            type="button"
                            aria-pressed={needsAcolyte}
                            title={
                              needsAcolyte
                                ? 'Requires acolyte (click to leave acolyte blank)'
                                : 'Active without acolyte (left blank)'
                            }
                            onClick={() => onToggleNeedsAcolyte(p.id)}
                            className={`inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded border transition-colors ${
                              needsAcolyte
                                ? 'bg-indigo-50 border-indigo-200 text-indigo-800 hover:bg-indigo-100'
                                : 'bg-slate-100 border-slate-200 text-slate-500 hover:bg-slate-200/70'
                            }`}
                          >
                            {needsAcolyte ? (
                              <Check className="w-3 h-3" />
                            ) : (
                              <Minus className="w-3 h-3" />
                            )}
                            Acolyte
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleActive(p.id)}
                            className={`text-xs font-medium px-2.5 py-1 rounded border transition-colors ${
                              p.active
                                ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                : 'bg-slate-100 border-slate-200 text-slate-400'
                            }`}
                          >
                            {p.active ? 'Active' : 'Absent'}
                          </button>
                          {p.id.startsWith('custom-pr-') && (
                            <button
                              type="button"
                              aria-label={`Delete ${p.name}`}
                              onClick={() => onDeletePriest(p.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 align-middle"
                            >
                              <Trash2 className="w-3.5 h-3.5 inline" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-sm text-slate-500">
                        No priests match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right: Add Priest Form */}
        <form
          onSubmit={handleAdd}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <div className="border-b border-slate-100 pb-3 space-y-1">
            <h2 className="text-base font-semibold text-slate-900">Add Priest</h2>
            <p className="text-xs text-slate-500">
              Add new or visiting priests and manage whether they are active or absent this week.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Fr. Carlos Méndez"
              maxLength={90}
              className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">
              Usual Chapel or Oratory (optional)
            </label>
            <input
              type="text"
              value={defaultChapel}
              onChange={(e) => setDefaultChapel(e.target.value)}
              placeholder="e.g. Oratory IV (6:35)"
              maxLength={90}
              className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-indigo-600"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors"
          >
            <Plus className="w-4 h-4" />
            Add to Roster
          </button>
        </form>
      </div>
    </div>
  );
}
