import {
  CalendarPlus,
  Lock,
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
  AcolytePolicy,
  Brother,
  ChapelSlot,
  HomilyAssignment,
  LiturgicalRule,
  Priest,
  PriestCohortMode,
  ServiceAdjustment,
  WeeklySchedule,
} from '../types/liturgy';
import { useI18n } from '../i18n/I18nContext';
import { EXTRA_UI_STRINGS } from '../i18n/extraStrings';
import { formatHomilyDateLabel } from '../utils/liturgicalCalendar';
import {
  findAssignmentConflict,
  getEffectivePriestCohortMode,
  getExcludedNames,
  isBrotherOrdinaryForPriest,
} from '../utils/schedulerEngine';
import {
  computeBrotherServiceStats,
  computePriestAcolyteStats,
  normalizeLiturgyName,
  resolveCanonicalBrotherName,
} from '../utils/serviceStats';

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
  isGuestMode?: boolean;
  weekStartDate: string;
  weekEndDate: string;
  onToggleActive: (id: string) => void;
  onToggleNeedsAcolyte: (id: string) => void;
  onSetPriestAcolytePolicy?: (id: string, policy: AcolytePolicy) => void;
  onToggleHomilyEligible: (id: string) => void;
  onAddHomily: (date: string, priestName: string) => void;
  onRemoveHomily: (homilyId: string) => void;
  onAddPriest: (priest: Priest) => void;
  onDeletePriest: (id: string) => void;
  onResetPriests: () => void;
  onChangeMassAcolyte: (slotId: string, acolyteName: string) => void;
  onSelectOtherAcolyteForPriest: (
    priestId: string,
    slotId: string,
    acolyteName: string,
  ) => void;
  onUpdatePriestOrdinaryAcolytes: (
    priestId: string,
    nextOrdinaries: string[],
  ) => void;
  onTogglePriestAllowOtherAcolytes: (priestId: string) => void;
  onSetPriestCohort: (priestId: string, cohort: PriestCohortMode | null) => void;
  onUnlockScheduleEdit?: () => void;
}

type PriestsFilter = 'all' | 'active' | 'inactive' | 'acolyte' | 'homily';

function isAndreasPriest(p: Priest): boolean {
  return (
    p.id === 'priest-andreas-kramarz' ||
    p.name.toLowerCase().includes('andreas kramarz')
  );
}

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
  isGuestMode = false,
  weekStartDate,
  weekEndDate,
  onToggleActive,
  onToggleNeedsAcolyte,
  onSetPriestAcolytePolicy,
  onToggleHomilyEligible,
  onAddHomily,
  onRemoveHomily,
  onAddPriest,
  onDeletePriest,
  onResetPriests,
  onChangeMassAcolyte,
  onSelectOtherAcolyteForPriest,
  onUpdatePriestOrdinaryAcolytes,
  onTogglePriestAllowOtherAcolytes: _onTogglePriestAllowOtherAcolytes,
  onSetPriestCohort,
  onUnlockScheduleEdit,
}: PriestsViewProps) {
  const { language, t } = useI18n();
  const vTxt = EXTRA_UI_STRINGS[language].views;
  const pTxt = EXTRA_UI_STRINGS[language].acolytePolicy;
  const getPolicy = (p: Priest): AcolytePolicy => {
    if (p.acolytePolicy === 'always' || p.acolytePolicy === 'assign' || p.acolytePolicy === 'none') {
      return p.acolytePolicy;
    }
    return p.needsAcolyte === false ? 'none' : 'assign';
  };
  const mainChapelSlotIds = useMemo(
    () => new Set(chapels.filter((c) => c.isMainChapel).map((c) => c.id)),
    [chapels],
  );
  const mainSlotObj = useMemo(
    () => chapels.find((c) => c.isMainChapel || c.id === 'main-chapel-730'),
    [chapels],
  );
  const mainSlotIsNoAcolyte = Boolean(
    mainSlotObj &&
      (mainSlotObj.acolytePolicy === 'none' ||
        (!mainSlotObj.acolytePolicy && !mainSlotObj.needsAcolyte)),
  );
  const activeMainPriestNorm = useMemo(() => {
    const mainRow = activeSchedule.massSchedule.find(
      (r) => mainChapelSlotIds.has(r.slotId) || r.slotId === 'main-chapel-730',
    );
    const n = normalizeLiturgyName(mainRow?.priest ?? '');
    return n && n !== 'open' ? n : '';
  }, [activeSchedule, mainChapelSlotIds]);

  const renderAcolytePolicyButtons = (p: Priest) => {
    const isInMainThisWeek =
      Boolean(activeMainPriestNorm) &&
      normalizeLiturgyName(p.name) === activeMainPriestNorm;
    const effectiveDisabledByMain = isInMainThisWeek && mainSlotIsNoAcolyte;
    const current: AcolytePolicy = effectiveDisabledByMain ? 'none' : getPolicy(p);
    return (
      <div className="inline-flex flex-col items-end gap-1 align-middle">
        <div
          className="inline-flex items-center rounded-md border border-slate-200 overflow-hidden bg-white align-middle"
          role="group"
          aria-label={`${p.name} — acolyte policy`}
          title={effectiveDisabledByMain ? pTxt.mainChapelNote : undefined}
        >
          {(
            [
              { value: 'always' as const, label: pTxt.always },
              { value: 'assign' as const, label: pTxt.assign },
              { value: 'none' as const, label: pTxt.none },
            ]
          ).map((opt) => {
            const active = current === opt.value;
            const activeTone =
              opt.value === 'none'
                ? 'bg-slate-700 text-white'
                : opt.value === 'always'
                  ? 'bg-indigo-700 text-white'
                  : 'bg-indigo-100 text-indigo-900 font-semibold';
            return (
              <button
                key={opt.value}
                type="button"
                disabled={isGuestMode || effectiveDisabledByMain}
                aria-pressed={active}
                onClick={() => {
                  if (onSetPriestAcolytePolicy) {
                    onSetPriestAcolytePolicy(p.id, opt.value);
                  } else if ((opt.value === 'none') !== (current === 'none')) {
                    onToggleNeedsAcolyte(p.id);
                  }
                }}
                className={`px-2 py-1 text-[11px] font-medium transition-colors border-r last:border-r-0 border-slate-200 disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap ${
                  active ? activeTone : 'bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
        {effectiveDisabledByMain && (
          <span className="text-[10px] leading-tight text-slate-500 italic">
            Main Chapel ({pTxt.none})
          </span>
        )}
      </div>
    );
  };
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

  const overallTotalByBrother = useMemo(() => {
    const stats = computeBrotherServiceStats(
      allSchedulesForStats,
      brothers,
      serviceAdjustments,
    );
    const map = new Map<string, number>();
    for (const st of stats) {
      map.set(normalizeLiturgyName(st.brotherName), st.total);
    }
    return map;
  }, [allSchedulesForStats, brothers, serviceAdjustments]);

  const excludedNames = useMemo(
    () => getExcludedNames(brothers, rules),
    [brothers, rules],
  );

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

  const renderCohortButtons = (p: Priest) => {
    const isAndreas = isAndreasPriest(p);
    const activeCohort: PriestCohortMode | null =
      p.acolyteCohort === undefined ? null : p.acolyteCohort;
    const options: { value: PriestCohortMode; label: string }[] = isAndreas
      ? [
          { value: 'novice', label: 'Novicio' },
          { value: 'humanist', label: 'Humanista' },
          { value: 'currents', label: 'Currents' },
        ]
      : [
          { value: 'novice', label: 'Novicio' },
          { value: 'humanist', label: 'Humanista' },
          { value: 'both', label: 'Novicios / Humanistas' },
        ];

    return (
      <div className="inline-flex flex-wrap items-center gap-1" role="group" aria-label={`Tipo de acólito para ${p.name}`}>
        {options.map((opt) => {
          const isSelected = activeCohort === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              disabled={isGuestMode}
              aria-pressed={isSelected}
              onClick={() => onSetPriestCohort(p.id, isSelected ? null : opt.value)}
              className={`px-2 py-0.5 text-[11px] font-medium rounded border transition-colors whitespace-nowrap disabled:opacity-55 disabled:cursor-not-allowed ${
                isSelected
                  ? 'bg-indigo-700 border-indigo-700 text-white'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    );
  };

  const renderPriestAcolyteSelect = (p: Priest, compact = false) => {
    const needsAcolyte = p.needsAcolyte !== false;
    const massRow = massRowByPriestNorm.get(normalizeLiturgyName(p.name));
    const isMainCelebrantRow = Boolean(
      massRow && (mainChapelSlotIds.has(massRow.slotId) || massRow.slotId === 'main-chapel-730'),
    );
    const mainSlot = chapels.find((c) => c.isMainChapel || c.id === 'main-chapel-730');
    const mainDisabled = Boolean(
      isMainCelebrantRow &&
        mainSlot &&
        (mainSlot.acolytePolicy === 'none' || (!mainSlot.acolytePolicy && !mainSlot.needsAcolyte)),
    );
    if (!p.active || !needsAcolyte) {
      return (
        <span className="text-xs text-slate-400 italic">
          {!p.active ? 'Ausente' : pTxt.none}
        </span>
      );
    }
    if (!massRow) {
      return <span className="text-xs text-slate-400">Sin capilla esta semana</span>;
    }
    if (mainDisabled) {
      return (
        <span className="text-[11px] text-slate-500 italic block max-w-[230px]">
          {pTxt.mainChapelNote}
        </span>
      );
    }

    const chosenCohort: PriestCohortMode | null =
      p.acolyteCohort === undefined ? null : p.acolyteCohort;

    const pStats = computePriestAcolyteStats(
      allSchedulesForStats,
      p.name,
      brothers,
      serviceAdjustments,
    );
    const rawCurrentVal = massRow.acolyte ?? '';
    const canonicalCurrent =
      (rawCurrentVal
        ? resolveCanonicalBrotherName(rawCurrentVal, brothers) ?? rawCurrentVal
        : '') || '';
    const currentNorm = normalizeLiturgyName(canonicalCurrent);

    // Locked until the user explicitly chooses Novicio / Humanista / Novicios-Humanistas (or Currents for Fr. Andreas)
    if (!chosenCohort) {
      return (
        <div className="space-y-1 inline-flex flex-col items-end w-full">
          {renderCohortButtons(p)}
          <select
            aria-label={`Lista bloqueada de acólito para ${p.name}`}
            value={canonicalCurrent}
            disabled
            className={`${
              compact ? 'w-full max-w-[235px]' : 'w-full max-w-[260px]'
            } bg-slate-100 border border-slate-200 rounded-md px-2.5 py-1 text-xs text-slate-500 cursor-not-allowed`}
          >
            <option value={canonicalCurrent}>
              {canonicalCurrent
                ? `🔒 ${canonicalCurrent} (elige grupo para habilitar)`
                : '🔒 Bloqueada: elige grupo arriba'}
            </option>
          </select>
        </div>
      );
    }

    const candidatePool =
      chosenCohort === 'currents'
        ? activeBrothers.filter(
            (b) =>
              normalizeLiturgyName(b.name) === currentNorm ||
              isBrotherOrdinaryForPriest(b.name, p),
          )
        : chosenCohort === 'novice'
          ? activeBrothers.filter(
              (b) =>
                normalizeLiturgyName(b.name) === currentNorm ||
                b.group === 'novice',
            )
          : chosenCohort === 'humanist'
            ? activeBrothers.filter(
                (b) =>
                  normalizeLiturgyName(b.name) === currentNorm ||
                  b.group === 'humanist',
              )
            : activeBrothers;

    const validOptions = candidatePool.filter((b) => {
      if (normalizeLiturgyName(b.name) === currentNorm) return true;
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
    });

    const selectValue =
      validOptions.find((b) => normalizeLiturgyName(b.name) === currentNorm)?.name ??
      canonicalCurrent;

    return (
      <div className="space-y-1 inline-flex flex-col items-end w-full">
        {renderCohortButtons(p)}
        <select
          aria-label={`Acolyte for ${p.name}`}
          value={selectValue}
          disabled={isReadOnlySchedule || isGuestMode}
          onChange={(e) => onChangeMassAcolyte(massRow.slotId, e.target.value)}
          className={`${
            compact ? 'w-full max-w-[235px]' : 'w-full max-w-[260px]'
          } bg-white border border-slate-200 rounded-md px-2.5 py-1 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 disabled:bg-slate-100 disabled:text-slate-500`}
        >
          <option value="">— Sin asignar —</option>
          {selectValue &&
            !validOptions.some(
              (b) => normalizeLiturgyName(b.name) === normalizeLiturgyName(selectValue),
            ) && <option value={selectValue}>{selectValue}</option>}
          {validOptions.map((b) => {
            const cnt = pStats.get(b.name)?.count ?? 0;
            return (
              <option key={b.id} value={b.name}>
                {b.name} ({cnt}×)
              </option>
            );
          })}
        </select>
      </div>
    );
  };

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
            {vTxt.priestsTitle}
          </h1>
          <p className="text-sm text-slate-600">
            {vTxt.priestsSubtitle} ({activeCount} / {priests.length})
          </p>
        </div>
        <button
          type="button"
          onClick={onResetPriests}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {t.common.reset}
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

              {/* Fr. Andreas Kramarz: Novicio | Humanista | Currents selector + unlocked brothers/Currents list */}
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
                const currentAssignedCanon = currentAssigned
                  ? resolveCanonicalBrotherName(currentAssigned, brothers) ?? currentAssigned
                  : '';
                const activeMode = getEffectivePriestCohortMode(ordPriest);
                const isAddingHere = addingOrdinaryForPriestId === ordPriest.id;
                const ordNormSet = new Set(ordinaryList.map(normalizeLiturgyName));
                const availableToAdd = activeBrothers.filter(
                  (b) => !ordNormSet.has(normalizeLiturgyName(b.name)),
                );

                // Most recent prior schedule before activeSchedule (avoid immediate back-to-back acolyte)
                const priorSchedules = allSchedulesForStats
                  .filter((s) => s.startDate < activeSchedule.startDate)
                  .sort((a, b) => b.startDate.localeCompare(a.startDate));
                const lastWeekAcolyteRaw =
                  priorSchedules[0]?.massSchedule.find(
                    (r) =>
                      normalizeLiturgyName(r.priest ?? '') ===
                      normalizeLiturgyName(ordPriest.name),
                  )?.acolyte ?? '';
                const lastWeekAcolyteCanon = lastWeekAcolyteRaw
                  ? resolveCanonicalBrotherName(lastWeekAcolyteRaw, brothers) ?? lastWeekAcolyteRaw
                  : '';
                const lastWeekAcolyteNorm = normalizeLiturgyName(lastWeekAcolyteCanon);

                // Currents list ranked fairly across all history + adjustments
                const sortedRecommended = ordinaryList
                  .map((broName) => {
                    const broObj = brothers.find(
                      (b) => normalizeLiturgyName(b.name) === normalizeLiturgyName(broName),
                    );
                    const canonName = broObj?.name ?? broName;
                    const stat = priestStats.get(canonName) ?? {
                      count: 0,
                      lastDate: null,
                    };
                    const conflict =
                      massRow && broObj?.active
                        ? findAssignmentConflict(
                            activeSchedule,
                            { section: 'acolyte', slotId: massRow.slotId },
                            canonName,
                            rules,
                            brothers,
                            chapels,
                            false,
                            priests,
                          )
                        : null;
                    const servedLastWeek =
                      Boolean(lastWeekAcolyteNorm) &&
                      normalizeLiturgyName(canonName) === lastWeekAcolyteNorm;
                    const totalServices =
                      overallTotalByBrother.get(normalizeLiturgyName(canonName)) ?? 0;
                    return {
                      broName: canonName,
                      broObj,
                      stat,
                      conflict,
                      servedLastWeek,
                      totalServices,
                    };
                  })
                  .sort((a, b) => {
                    if (a.stat.count !== b.stat.count) return a.stat.count - b.stat.count;
                    if (a.servedLastWeek !== b.servedLastWeek) return a.servedLastWeek ? 1 : -1;
                    const dA = a.stat.lastDate ?? '';
                    const dB = b.stat.lastDate ?? '';
                    if (dA !== dB) return dA.localeCompare(dB);
                    return a.totalServices - b.totalServices;
                  });

                const bestAutoPick =
                  sortedRecommended.find(
                    (item) =>
                      item.broObj?.active &&
                      !item.conflict &&
                      normalizeLiturgyName(item.broName) !==
                        normalizeLiturgyName(currentAssignedCanon),
                  ) ?? sortedRecommended.find((item) => item.broObj?.active && !item.conflict);

                const simulatedPriestsOpen = priests.map((pr) =>
                  pr.id === ordPriest.id
                    ? {
                        ...pr,
                        acolyteCohort: activeMode ?? 'both',
                        allowOtherAcolytes: activeMode !== 'currents',
                      }
                    : pr,
                );

                const evaluateCohortBrothers = (grp: 'humanist' | 'novice') => {
                  return activeBrothers
                    .filter((b) => b.group === grp)
                    .map((b) => {
                      const isOrd = ordNormSet.has(normalizeLiturgyName(b.name));
                      const stat = priestStats.get(b.name) ?? { count: 0, lastDate: null };
                      const isAssignedHere =
                        Boolean(currentAssignedCanon) &&
                        normalizeLiturgyName(currentAssignedCanon) ===
                          normalizeLiturgyName(b.name);

                      let blockReason: string | null = null;
                      if (massRow) {
                        if (!isAssignedHere) {
                          blockReason = findAssignmentConflict(
                            activeSchedule,
                            { section: 'acolyte', slotId: massRow.slotId },
                            b.name,
                            rules,
                            brothers,
                            chapels,
                            false,
                            simulatedPriestsOpen,
                          );
                        }
                      } else {
                        const canonNorm = normalizeLiturgyName(b.name);
                        const isExcl =
                          !isOrd &&
                          (b.excludeFromAcolyte ||
                            Array.from(excludedNames).some(
                              (ex) => normalizeLiturgyName(ex) === canonNorm,
                            ));
                        if (isExcl) {
                          blockReason = 'Excluido de acólito (Sacristán / Organista).';
                        } else if (
                          (activeSchedule.readers ?? []).some(
                            (r) =>
                              normalizeLiturgyName(
                                resolveCanonicalBrotherName(r, brothers) ?? r,
                              ) === canonNorm,
                          )
                        ) {
                          blockReason = 'Ya es Lector esta semana.';
                        } else if (
                          [
                            activeSchedule.altarServers.server1,
                            activeSchedule.altarServers.server2,
                            activeSchedule.altarServers.thurifer,
                            ...activeSchedule.gifts,
                          ].some(
                            (x) =>
                              normalizeLiturgyName(
                                resolveCanonicalBrotherName(x, brothers) ?? x,
                              ) === canonNorm,
                          )
                        ) {
                          blockReason = 'Ya sirve en Misa conventual esta semana.';
                        } else if (
                          activeSchedule.massSchedule.some(
                            (r) =>
                              normalizeLiturgyName(
                                resolveCanonicalBrotherName(r.acolyte, brothers) ?? r.acolyte,
                              ) === canonNorm,
                          )
                        ) {
                          blockReason = 'Ya acolita en otra Misa esta semana.';
                        }
                      }

                      const totalServices =
                        overallTotalByBrother.get(normalizeLiturgyName(b.name)) ?? 0;

                      return {
                        brother: b,
                        isOrd,
                        stat,
                        isAssignedHere,
                        blockReason,
                        eligible: !blockReason,
                        totalServices,
                      };
                    })
                    .sort((a, b) => {
                      if (a.isAssignedHere !== b.isAssignedHere)
                        return a.isAssignedHere ? -1 : 1;
                      if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
                      if (a.stat.count !== b.stat.count) return a.stat.count - b.stat.count;
                      return a.totalServices - b.totalServices;
                    });
                };

                const displayedGroupRows =
                  activeMode === 'humanist'
                    ? evaluateCohortBrothers('humanist')
                    : activeMode === 'novice'
                      ? evaluateCohortBrothers('novice')
                      : [];

                return (
                  <div key={ordPriest.id} className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                    <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-indigo-700 shrink-0" />
                          <h2 className="text-sm font-semibold text-slate-900">
                            {ordPriest.name} · Acólitos y cantantes ordinarios (Currents)
                          </h2>
                        </div>
                        <p className="text-xs text-slate-600">
                          {massRow
                            ? `${massRow.place.trim() || ordPriest.defaultChapel || 'Misa diaria'} · ${massRow.time}`
                            : ordPriest.defaultChapel || 'Misa diaria'}{' '}
                          · Selecciona <strong>Novicio</strong>, <strong>Humanista</strong> o <strong>Currents</strong> para habilitar la lista correspondiente.
                        </p>
                      </div>

                      {currentAssignedCanon && (
                        <span className="text-xs text-slate-600">
                          Actual: <strong className="text-slate-900">{currentAssignedCanon}</strong>
                        </span>
                      )}
                    </div>

                    {/* Selector obligatorio: Novicio | Humanista | Currents */}
                    <div className="px-4 py-3 border-b border-slate-100 bg-white flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-slate-700">
                          Modo para {ordPriest.name.replace(/^Fr\.\s*/i, 'P. ')}:
                        </span>
                        {(
                          [
                            { mode: 'novice', label: 'Novicio' },
                            { mode: 'humanist', label: 'Humanista' },
                            { mode: 'currents', label: `Currents (${ordinaryList.length})` },
                          ] as const
                        ).map((opt) => {
                          const isSelected = activeMode === opt.mode;
                          return (
                            <button
                              key={opt.mode}
                              type="button"
                              disabled={isGuestMode}
                              aria-pressed={isSelected}
                              onClick={() =>
                                onSetPriestCohort(ordPriest.id, isSelected ? null : opt.mode)
                              }
                              className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap disabled:opacity-55 disabled:cursor-not-allowed ${
                                isSelected
                                  ? 'bg-indigo-700 border-indigo-700 text-white'
                                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                              }`}
                            >
                              {opt.label}
                            </button>
                          );
                        })}
                      </div>

                      {activeMode === 'currents' && massRow && bestAutoPick && !isGuestMode && (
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

                    {!activeMode ? (
                      <div className="px-4 py-6 bg-slate-50/70 text-xs text-slate-600 flex items-center gap-2">
                        <Lock className="w-4 h-4 text-slate-500 shrink-0" />
                        <span>
                          <strong>Lista bloqueada:</strong> elige <strong>Novicio</strong>, <strong>Humanista</strong> o <strong>Currents</strong> arriba para habilitar la selección de hermanos (y en Currents podrás agregar o eliminar cantantes ordinarios).
                        </span>
                      </div>
                    ) : activeMode === 'currents' ? (
                      <>
                        <div className="divide-y divide-slate-100">
                          {sortedRecommended.map(({ broName, broObj, stat, conflict }) => {
                            const isAssignedThisWeek =
                              Boolean(currentAssignedCanon) &&
                              normalizeLiturgyName(currentAssignedCanon) ===
                                normalizeLiturgyName(broName);
                            const isAbsent = broObj ? !broObj.active : false;
                            const hasConflict = Boolean(conflict) && !isAssignedThisWeek;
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
                                        (Sacristán · ordinario habilitado)
                                      </span>
                                    )}
                                    {isAbsent && (
                                      <span className="text-[11px] text-rose-600">(Ausente)</span>
                                    )}
                                  </div>
                                  <div className="text-xs text-slate-500">
                                    {broObj
                                      ? `${broObj.group === 'novice' ? 'Novicio' : 'Humanista'} · ${broObj.year}`
                                      : 'Hermano registrado'}
                                    {hasConflict ? (
                                      <span className="text-rose-700"> · No disponible: {conflict}</span>
                                    ) : null}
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
                                      disabled={isReadOnlySchedule || isGuestMode || isAbsent || hasConflict}
                                      title={hasConflict ? conflict ?? undefined : undefined}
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

                                  {!isGuestMode && (
                                    <button
                                      type="button"
                                      aria-label={`Quitar a ${broName} de Currents de ${ordPriest.name}`}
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
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {!isGuestMode && (
                          <div className="px-4 py-2.5 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                            {isAddingHere ? (
                              <div className="flex items-center gap-2 flex-1 min-w-[220px]">
                                <select
                                  aria-label={`Añadir cantante u ordinario a ${ordPriest.name}`}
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
                                      {b.name} ({b.group === 'novice' ? 'Novicio' : 'Humanista'} · {b.year})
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
                                Agregar hermano a Currents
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
                        )}
                      </>
                    ) : (
                      <div className="overflow-x-auto">
                        {!massRow && (
                          <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-800">
                            {ordPriest.name} no tiene una Misa asignada en la semana activa ({activeSchedule.startDate}).
                          </div>
                        )}
                        <table className="w-full text-left border-collapse text-sm">
                          <thead>
                            <tr className="bg-slate-50/70 border-b border-slate-200 text-xs font-semibold text-slate-700">
                              <th className="py-2 px-4">
                                Hermano ({activeMode === 'humanist' ? 'Humanistas' : 'Novicios'})
                              </th>
                              <th className="py-2 px-3 text-right">Con {ordPriest.name.replace(/^Fr\.\s*/i, 'P. ')}</th>
                              <th className="py-2 px-3">Estado / Reglas</th>
                              <th className="py-2 px-4 text-right">Acción</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {displayedGroupRows.map(
                              ({
                                brother,
                                isOrd,
                                stat,
                                isAssignedHere,
                                blockReason,
                                eligible,
                              }) => (
                                <tr
                                  key={brother.id}
                                  className={
                                    isAssignedHere
                                      ? 'bg-indigo-50/50'
                                      : eligible
                                        ? 'hover:bg-slate-50/70'
                                        : 'bg-slate-50/40 text-slate-500'
                                  }
                                >
                                  <td className="py-2 px-4">
                                    <div className="font-medium text-slate-900">
                                      {brother.name}
                                    </div>
                                    <div className="text-[11px] text-slate-500">
                                      {brother.year}
                                      {isOrd ? ' · Currents' : ''}
                                    </div>
                                  </td>
                                  <td className="py-2 px-3 text-right tabular-nums">
                                    <div className="text-xs font-semibold text-slate-800">
                                      {stat.count}×
                                    </div>
                                    <div className="text-[11px] text-slate-400">
                                      {stat.lastDate ?? '—'}
                                    </div>
                                  </td>
                                  <td className="py-2 px-3 text-xs">
                                    {isAssignedHere ? (
                                      <span className="font-medium text-indigo-700">
                                        Asignado esta semana
                                      </span>
                                    ) : eligible ? (
                                      <span className="font-medium text-emerald-700">
                                        Elegible
                                      </span>
                                    ) : (
                                      <span className="text-rose-700">{blockReason}</span>
                                    )}
                                  </td>
                                  <td className="py-2 px-4 text-right whitespace-nowrap">
                                    {massRow ? (
                                      <button
                                        type="button"
                                        disabled={
                                          isReadOnlySchedule || isGuestMode || (!eligible && !isAssignedHere)
                                        }
                                        onClick={() =>
                                          onSelectOtherAcolyteForPriest(
                                            ordPriest.id,
                                            massRow.slotId,
                                            isAssignedHere ? '' : brother.name,
                                          )
                                        }
                                        className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed ${
                                          isAssignedHere
                                            ? 'bg-indigo-700 border-indigo-700 text-white hover:bg-indigo-800'
                                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                        }`}
                                      >
                                        {isAssignedHere ? 'Asignado' : 'Elegir'}
                                      </button>
                                    ) : (
                                      <span className="text-xs text-slate-400">—</span>
                                    )}
                                  </td>
                                </tr>
                              ),
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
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
                    Asigna o cambia directamente el acólito de cualquier padre que tenga <strong>Acólito = Sí</strong>. Los padres con acólitos ordinarios usan su lista propia salvo que actives el modo abierto en su cuadro.
                  </p>
                </div>

                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50/60 border-b border-slate-200 text-xs font-semibold text-slate-700">
                      <th className="py-2.5 px-4">Priest &amp; Mass Slot</th>
                      <th className="py-2.5 px-3 text-center">Acolyte</th>
                      <th className="py-2.5 px-4 text-right">Assigned Acolyte</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((p) => {
                      const needsAcolyte = p.needsAcolyte !== false;
                      const massRow = massRowByPriestNorm.get(normalizeLiturgyName(p.name));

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
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            {renderAcolytePolicyButtons(p)}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            {renderPriestAcolyteSelect(p)}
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
            /* Standard Priests Table with inline Acolyte selector whenever Acolyte is Yes */
            <div className="space-y-3">
              {isReadOnlySchedule && (
                <div className="px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-100/80 text-xs text-slate-700 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    La semana activa ({activeSchedule.startDate}) está en modo solo lectura. Pulsa <strong>Editar</strong> para cambiar el acólito asignado.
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
              <div className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-700">
                      <th className="py-2.5 px-4">Priest</th>
                      <th className="py-2.5 px-3">Capilla</th>
                      <th className="py-2.5 px-3">Acólito esta semana</th>
                      <th className="py-2.5 px-4 text-right">Status &amp; Acolyte</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((p) => {
                      const needsAcolyte = p.needsAcolyte !== false;
                      const massRow = massRowByPriestNorm.get(normalizeLiturgyName(p.name));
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
                                {p.ordinaryAcolytes.length} acólitos ordinarios (abrir cuadros) →
                              </button>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-slate-600">
                            {massRow
                              ? `${massRow.place.trim() || 'Oratory'} · ${massRow.time}`
                              : p.defaultChapel || '—'}
                          </td>
                          <td className="py-2.5 px-3">
                            {renderPriestAcolyteSelect(p, true)}
                          </td>
                          <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-2">
                            {renderAcolytePolicyButtons(p)}
                            <button
                              type="button"
                              disabled={isGuestMode}
                              onClick={() => onToggleActive(p.id)}
                              className={`text-xs font-medium px-2.5 py-1 rounded border transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
                                p.active
                                  ? 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                                  : 'bg-slate-100 border-slate-200 text-slate-400'
                              }`}
                            >
                              {p.active ? 'Active' : 'Absent'}
                            </button>
                            {p.id.startsWith('custom-pr-') && !isGuestMode && (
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
                        <td colSpan={4} className="py-8 text-center text-sm text-slate-500">
                          No priests match the current filter.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        {/* Right: Add Priest Form */}
        {!isGuestMode ? (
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
        ) : (
          <div className="lg:col-span-4 bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-2 text-xs text-slate-600">
            <div className="flex items-center gap-2 font-semibold text-slate-800">
              <Lock className="w-4 h-4 text-indigo-700" />
              <span>Modo invitado (solo lectura)</span>
            </div>
            <p className="leading-relaxed">
              Puedes consultar los padres, sus grupos configurados y los horarios, pero solo un Editor con clave puede modificar las listas compartidas.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
