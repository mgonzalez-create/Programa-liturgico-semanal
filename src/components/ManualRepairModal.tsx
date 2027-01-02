import { AlertTriangle, CheckCircle2, Sparkles, UserCheck, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { translateViolationMessage, translateViolationSection } from '../i18n/dynamicDisplayTranslate';
import { EXTRA_UI_STRINGS } from '../i18n/extraStrings';
import { useI18n } from '../i18n/I18nContext';
import {
  AssignmentTarget,
  Brother,
  ChapelSlot,
  LiturgicalRule,
  Priest,
  RuleViolation,
  WeeklySchedule,
} from '../types/liturgy';
import {
  applyWeeklyTargetValue,
  findWeeklyBrotherUsages,
  formatSheetName,
  formatWeeklyTargetLabel,
  getExcludedNames,
  getSlotAcolytePolicy,
  getWeeklySlotReplacementOptions,
  validateSchedule,
} from '../utils/schedulerEngine';

interface ManualRepairModalProps {
  schedule: WeeklySchedule;
  brothers: Brother[];
  chapels: ChapelSlot[];
  rules: LiturgicalRule[];
  priests: Priest[];
  onApplySchedule: (nextSchedule: WeeklySchedule) => void;
  onAutoRepair: () => void;
  onInsist: () => void;
  onCancel: () => void;
}

const norm = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

function parseBrotherTarget(violationId: string): AssignmentTarget | null {
  const prefixes: Array<{
    prefix: string;
    make: (suffix: string) => AssignmentTarget | null;
  }> = [
    { prefix: 'v-missing-', make: (s) => ({ section: 'acolyte', slotId: s }) },
    { prefix: 'v-excl-', make: (s) => ({ section: 'acolyte', slotId: s }) },
    { prefix: 'v-ord-', make: (s) => ({ section: 'acolyte', slotId: s }) },
    { prefix: 'v-priest-cohort-', make: (s) => ({ section: 'acolyte', slotId: s }) },
    { prefix: 'v-grp-', make: (s) => ({ section: 'acolyte', slotId: s }) },
    { prefix: 'v-pin-', make: (s) => ({ section: 'acolyte', slotId: s }) },
    {
      prefix: 'v-altar-empty-',
      make: (s) =>
        s === 'server1' || s === 'server2' || s === 'thurifer'
          ? { section: 'altarServer', field: s }
          : null,
    },
    {
      prefix: 'v-altar-excl-',
      make: (s) =>
        s === 'server1' || s === 'server2' || s === 'thurifer'
          ? { section: 'altarServer', field: s }
          : null,
    },
    {
      prefix: 'v-altar-grp-',
      make: (s) =>
        s === 'server1' || s === 'server2' || s === 'thurifer'
          ? { section: 'altarServer', field: s }
          : null,
    },
    {
      prefix: 'v-gifts-empty-',
      make: (s) => {
        const i = Number(s);
        return i === 0 || i === 1 ? { section: 'gifts', index: i } : null;
      },
    },
    {
      prefix: 'v-gifts-excl-',
      make: (s) => {
        const i = Number(s);
        return i === 0 || i === 1 ? { section: 'gifts', index: i } : null;
      },
    },
    {
      prefix: 'v-gifts-grp-',
      make: (s) => {
        const i = Number(s);
        return i === 0 || i === 1 ? { section: 'gifts', index: i } : null;
      },
    },
    {
      prefix: 'v-eh-excl-',
      make: (s) => {
        const i = Number(s);
        return i === 0 || i === 1 ? { section: 'eucharisticHour', index: i } : null;
      },
    },
    {
      prefix: 'v-eh-group-',
      make: (s) => {
        const i = Number(s);
        return i === 0 || i === 1 ? { section: 'eucharisticHour', index: i } : null;
      },
    },
    {
      prefix: 'v-cross-excl-',
      make: (s) => {
        const i = Number(s);
        return i === 0 || i === 1 ? { section: 'crossBearer', index: i } : null;
      },
    },
    {
      prefix: 'v-cross-grp-',
      make: (s) => {
        const i = Number(s);
        return i === 0 || i === 1 ? { section: 'crossBearer', index: i } : null;
      },
    },
    {
      prefix: 'v-cross-height-',
      make: (s) => {
        const i = Number(s);
        return i === 0 || i === 1 ? { section: 'crossBearer', index: i } : null;
      },
    },
    {
      prefix: 'v-reader-empty-',
      make: (s) => {
        const i = Number(s);
        return Number.isInteger(i) && i >= 0 && i < 8 ? { section: 'reader', dayIndex: i } : null;
      },
    },
    {
      prefix: 'v-reader-elig-',
      make: (s) => {
        const i = Number(s);
        return Number.isInteger(i) && i >= 0 && i < 8 ? { section: 'reader', dayIndex: i } : null;
      },
    },
    {
      prefix: 'v-next-reader-empty-',
      make: (s) => {
        const i = Number(s);
        return Number.isInteger(i) && i >= 0 && i < 8
          ? { section: 'prayersOfTheFaithful', dayIndex: i }
          : null;
      },
    },
    {
      prefix: 'v-next-reader-elig-',
      make: (s) => {
        const i = Number(s);
        return Number.isInteger(i) && i >= 0 && i < 8
          ? { section: 'prayersOfTheFaithful', dayIndex: i }
          : null;
      },
    },
  ];

  for (const { prefix, make } of prefixes) {
    if (violationId.startsWith(prefix)) {
      return make(violationId.slice(prefix.length));
    }
  }
  return null;
}

export function ManualRepairModal({
  schedule,
  brothers,
  chapels,
  rules,
  priests,
  onApplySchedule,
  onAutoRepair,
  onInsist,
  onCancel,
}: ManualRepairModalProps) {
  const { language } = useI18n();
  const m = EXTRA_UI_STRINGS[language].manualRepair;

  const [draft, setDraft] = useState<WeeklySchedule>(() => ({
    ...schedule,
    massSchedule: schedule.massSchedule.map((r) => ({ ...r })),
    altarServers: { ...schedule.altarServers },
    gifts: [schedule.gifts[0] ?? '', schedule.gifts[1] ?? ''],
    readers: schedule.readers ? [...schedule.readers] : Array(8).fill(''),
    prayersOfTheFaithful: schedule.prayersOfTheFaithful
      ? [...schedule.prayersOfTheFaithful]
      : Array(8).fill(''),
    crossBearer: schedule.crossBearer
      ? [schedule.crossBearer[0] ?? '', schedule.crossBearer[1] ?? '']
      : ['', ''],
    extraCrossBearers: schedule.extraCrossBearers
      ? schedule.extraCrossBearers.map((e) => ({ ...e }))
      : undefined,
    eucharisticHour: schedule.eucharisticHour
      ? [schedule.eucharisticHour[0] ?? '', schedule.eucharisticHour[1] ?? '']
      : ['', ''],
    homilies: schedule.homilies ? schedule.homilies.map((h) => ({ ...h })) : undefined,
  }));
  const [hasChanges, setHasChanges] = useState(false);

  const liveViolations = useMemo(
    () => validateSchedule(draft, brothers, chapels, rules, priests),
    [draft, brothers, chapels, rules, priests],
  );
  const errorCount = liveViolations.filter((v) => v.severity === 'error').length;
  const warningCount = liveViolations.length - errorCount;

  const activePriests = useMemo(() => priests.filter((p) => p.active), [priests]);
  const homilyEligiblePriests = useMemo(
    () => priests.filter((p) => p.active && p.homilyEligible !== false),
    [priests],
  );
  const excludedNorms = useMemo(() => {
    const names = getExcludedNames(brothers, rules);
    return new Set(Array.from(names).map(norm));
  }, [brothers, rules]);

  const updateDraft = (updater: (prev: WeeklySchedule) => WeeklySchedule) => {
    setDraft((prev) => updater(prev));
    setHasChanges(true);
  };

  const setMassPriest = (slotId: string, newPriest: string) => {
    updateDraft((prev) => {
      const slot = chapels.find((c) => c.id === slotId);
      const isMain = Boolean(slot?.isMainChapel || slotId === 'main-chapel-730');
      const isOpen = !newPriest || newPriest.toLowerCase() === 'open';
      const newNorm = norm(newPriest);
      const mainSlotIsNoAcolyte = slot ? getSlotAcolytePolicy(slot) === 'none' : true;

      return {
        ...prev,
        massSchedule: prev.massSchedule.map((r) => {
          if (r.slotId === slotId) {
            if (isOpen) {
              return { ...r, priest: 'Open', acolyte: '' };
            }
            if (isMain && mainSlotIsNoAcolyte) {
              return { ...r, priest: newPriest, acolyte: '' };
            }
            return { ...r, priest: newPriest };
          }
          // When picking a priest for Main Chapel, vacate their usual chapel/oratory to Open
          if (isMain && !isOpen && norm(r.priest) === newNorm) {
            return { ...r, priest: 'Open', acolyte: '' };
          }
          return r;
        }),
      };
    });
  };

  const renderViolationFix = (v: RuleViolation) => {
    // 1. Main Chapel missing celebrant
    if (v.id.startsWith('v-main-priest-missing-')) {
      const slotId = v.id.slice('v-main-priest-missing-'.length);
      return (
        <select
          aria-label={v.message}
          defaultValue=""
          onChange={(e) => {
            if (!e.target.value) return;
            setMassPriest(slotId, e.target.value);
          }}
          className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
        >
          <option value="">{m.chooseOption}</option>
          {activePriests.map((p) => (
            <option key={p.id} value={p.name}>
              {p.name}
            </option>
          ))}
        </select>
      );
    }

    // 2. Duplicate Main Chapel celebrant or Inactive Priest in a chapel
    if (v.id.startsWith('v-main-priest-dup-') || v.id.startsWith('v-priest-inactive-')) {
      const isDup = v.id.startsWith('v-main-priest-dup-');
      const slotId = v.id.slice(
        isDup ? 'v-main-priest-dup-'.length : 'v-priest-inactive-'.length,
      );
      const mainRow = draft.massSchedule.find((r) => {
        const s = chapels.find((c) => c.id === r.slotId);
        return Boolean(s?.isMainChapel || r.slotId === 'main-chapel-730');
      });
      const mainNorm = norm(mainRow?.priest ?? '');
      const slot = chapels.find((c) => c.id === slotId);
      const isTargetMain = Boolean(slot?.isMainChapel || slotId === 'main-chapel-730');
      const usedOtherNorms = new Set(
        draft.massSchedule
          .filter((r) => r.slotId !== slotId && r.priest.trim().toLowerCase() !== 'open')
          .map((r) => norm(r.priest)),
      );
      const priestOptions = activePriests.filter((p) => {
        const pn = norm(p.name);
        if (isTargetMain) return true;
        if (mainNorm && pn === mainNorm) return false;
        return !usedOtherNorms.has(pn);
      });

      return (
        <div className="flex flex-wrap items-center gap-2">
          {!isTargetMain && (
            <button
              type="button"
              onClick={() => setMassPriest(slotId, 'Open')}
              className="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-slate-800 text-white hover:bg-slate-900 transition-colors whitespace-nowrap"
            >
              {m.setOpen}
            </button>
          )}
          <select
            aria-label={v.message}
            defaultValue=""
            onChange={(e) => {
              if (!e.target.value) return;
              setMassPriest(slotId, e.target.value);
            }}
            className="flex-1 min-w-[180px] bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
          >
            <option value="">{m.chooseOption}</option>
            {priestOptions.map((p) => (
              <option key={p.id} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      );
    }

    // 3. Slot must remain blank (no-acolyte priest or blank chapel/Main Chapel)
    if (v.id.startsWith('v-priest-no-acolyte-') || v.id.startsWith('v-blank-')) {
      const slotId = v.id.slice(
        v.id.startsWith('v-priest-no-acolyte-')
          ? 'v-priest-no-acolyte-'.length
          : 'v-blank-'.length,
      );
      return (
        <button
          type="button"
          onClick={() =>
            updateDraft((prev) =>
              applyWeeklyTargetValue(prev, { section: 'acolyte', slotId }, ''),
            )
          }
          className="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-slate-800 text-white hover:bg-slate-900 transition-colors whitespace-nowrap"
        >
          {m.leaveBlank}
        </button>
      );
    }

    // 4. Duplicate / Contradiction across multiple roles (Reader <-> Acolyte, Dup service, Dup 2nd-section reader)
    if (
      v.id.startsWith('v-contradiction-reader-') ||
      v.id.startsWith('v-dup-') ||
      v.id.startsWith('v-next-reader-dup-')
    ) {
      const isNextDup = v.id.startsWith('v-next-reader-dup-');
      const brotherName = v.id.startsWith('v-contradiction-reader-')
        ? v.id.slice('v-contradiction-reader-'.length)
        : v.id.startsWith('v-dup-')
          ? v.id.slice('v-dup-'.length)
          : v.id.slice('v-next-reader-dup-'.length);

      const allUsages = findWeeklyBrotherUsages(draft, brotherName, null, brothers, chapels);
      const usages = isNextDup
        ? allUsages.filter((u) => u.target.section === 'prayersOfTheFaithful')
        : allUsages.filter(
            (u) =>
              u.target.section !== 'crossBearer' &&
              u.target.section !== 'prayersOfTheFaithful' &&
              u.target.section !== 'eucharisticHour',
          );

      return (
        <div className="space-y-2">
          {usages.map((u, idx) => {
            const options = getWeeklySlotReplacementOptions(
              draft,
              u.target,
              brothers,
              chapels,
              rules,
              priests,
              new Set([norm(brotherName)]),
            );
            return (
              <div
                key={`${u.label}-${idx}`}
                className="flex flex-wrap items-center gap-2 text-xs"
              >
                <span className="font-medium text-slate-700 min-w-[140px] flex-1">
                  {u.label}
                </span>
                <select
                  aria-label={`${u.label}`}
                  defaultValue="__keep__"
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__keep__') return;
                    updateDraft((prev) =>
                      applyWeeklyTargetValue(
                        prev,
                        u.target,
                        val === '__blank__' ? '' : val,
                      ),
                    );
                  }}
                  className="min-w-[180px] flex-1 bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                >
                  <option value="__keep__">{m.keepRole}</option>
                  <option value="__blank__">{m.leaveBlank}</option>
                  {options.map((b) => (
                    <option key={b.id} value={b.name}>
                      {formatSheetName(b.name)}
                      {b.group === 'novice' ? ' (Nov.)' : ' (Hum.)'}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      );
    }

    // 5. Extra Cross-Bearer exclusion
    if (v.id.startsWith('v-extra-cross-excl-')) {
      const idOrIdx = v.id.slice('v-extra-cross-excl-'.length);
      const validBros = brothers.filter(
        (b) => b.active && !excludedNorms.has(norm(b.name)),
      );
      return (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              updateDraft((prev) => ({
                ...prev,
                extraCrossBearers: (prev.extraCrossBearers ?? []).map((entry, idx) =>
                  entry.id === idOrIdx || String(idx) === idOrIdx
                    ? { ...entry, brother: '' }
                    : entry,
                ),
              }))
            }
            className="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-slate-800 text-white hover:bg-slate-900 transition-colors whitespace-nowrap"
          >
            {m.leaveBlank}
          </button>
          <select
            aria-label={v.message}
            defaultValue=""
            onChange={(e) => {
              if (!e.target.value) return;
              const picked = e.target.value;
              updateDraft((prev) => ({
                ...prev,
                extraCrossBearers: (prev.extraCrossBearers ?? []).map((entry, idx) =>
                  entry.id === idOrIdx || String(idx) === idOrIdx
                    ? { ...entry, brother: picked }
                    : entry,
                ),
              }));
            }}
            className="flex-1 min-w-[180px] bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
          >
            <option value="">{m.chooseOption}</option>
            {validBros.map((b) => (
              <option key={b.id} value={b.name}>
                {formatSheetName(b.name)}
                {b.group === 'novice' ? ' (Nov.)' : ' (Hum.)'}
              </option>
            ))}
          </select>
        </div>
      );
    }

    // 6. Homily issues
    if (
      v.id.startsWith('v-homily-inactive-') ||
      v.id.startsWith('v-homily-ineligible-') ||
      v.id.startsWith('v-homily-date-')
    ) {
      const isDate = v.id.startsWith('v-homily-date-');
      const homId = v.id.slice(
        v.id.startsWith('v-homily-inactive-')
          ? 'v-homily-inactive-'.length
          : v.id.startsWith('v-homily-ineligible-')
            ? 'v-homily-ineligible-'.length
            : 'v-homily-date-'.length,
      );
      if (isDate) {
        return (
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              aria-label={m.dateLabel}
              onChange={(e) => {
                const picked = e.target.value;
                if (!picked) return;
                updateDraft((prev) => ({
                  ...prev,
                  homilies: (prev.homilies ?? []).map((h, idx) =>
                    h.id === homId || String(idx) === homId ? { ...h, date: picked } : h,
                  ),
                }));
              }}
              className="bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
            />
            <button
              type="button"
              onClick={() =>
                updateDraft((prev) => ({
                  ...prev,
                  homilies: (prev.homilies ?? []).filter(
                    (h, idx) => h.id !== homId && String(idx) !== homId,
                  ),
                }))
              }
              className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
            >
              {m.removeEntry}
            </button>
          </div>
        );
      }

      return (
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={v.message}
            defaultValue=""
            onChange={(e) => {
              const picked = e.target.value;
              if (!picked) return;
              updateDraft((prev) => ({
                ...prev,
                homilies: (prev.homilies ?? []).map((h, idx) =>
                  h.id === homId || String(idx) === homId ? { ...h, priest: picked } : h,
                ),
              }));
            }}
            className="flex-1 min-w-[180px] bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
          >
            <option value="">{m.chooseOption}</option>
            {homilyEligiblePriests.map((p) => (
              <option key={p.id} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() =>
              updateDraft((prev) => ({
                ...prev,
                homilies: (prev.homilies ?? []).filter(
                  (h, idx) => h.id !== homId && String(idx) !== homId,
                ),
              }))
            }
            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {m.removeEntry}
          </button>
        </div>
      );
    }

    // 7. Standard single-target brother slot
    const target = parseBrotherTarget(v.id);
    if (target) {
      const options = getWeeklySlotReplacementOptions(
        draft,
        target,
        brothers,
        chapels,
        rules,
        priests,
      );
      const isEmptyWarning =
        v.id.startsWith('v-missing-') ||
        v.id.startsWith('v-altar-empty-') ||
        v.id.startsWith('v-gifts-empty-') ||
        v.id.startsWith('v-reader-empty-') ||
        v.id.startsWith('v-next-reader-empty-');

      return (
        <div className="space-y-1">
          <div className="text-[11px] font-medium text-slate-500">
            {formatWeeklyTargetLabel(target, draft, chapels)}
          </div>
          <select
            aria-label={v.message}
            defaultValue=""
            onChange={(e) => {
              const val = e.target.value;
              if (!val) return;
              updateDraft((prev) =>
                applyWeeklyTargetValue(prev, target, val === '__blank__' ? '' : val),
              );
            }}
            className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
          >
            <option value="">{m.chooseOption}</option>
            {!isEmptyWarning && <option value="__blank__">{m.leaveBlank}</option>}
            {options.map((b) => (
              <option key={b.id} value={b.name}>
                {formatSheetName(b.name)}
                {b.group === 'novice' ? ' (Nov.)' : ' (Hum.)'}
              </option>
            ))}
          </select>
          {options.length === 0 && (
            <p className="text-[11px] text-amber-700">{m.noOptions}</p>
          )}
        </div>
      );
    }

    return null;
  };

  return (
    <div
      className="no-print fixed inset-0 z-[75] bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-repair-title"
    >
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-2.5 min-w-0">
            <UserCheck className="w-5 h-5 text-indigo-700 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <h2 id="manual-repair-title" className="text-sm font-bold text-slate-900">
                {m.title}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">{m.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={m.cancel}
            className="p-1 rounded text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live status strip */}
        <div className="px-4 py-2 border-b border-slate-100 bg-white flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
          {liveViolations.length === 0 ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              {m.allResolved}
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {errorCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {errorCount} {m.remainingErrors}
                </span>
              )}
              {warningCount > 0 && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-semibold">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  {warningCount} {m.remainingWarnings}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-3 flex-1">
          {liveViolations.length === 0 ? (
            <div className="py-8 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <p className="text-sm font-medium text-slate-800">{m.allResolved}</p>
            </div>
          ) : (
            liveViolations.map((v) => {
              const isErr = v.severity === 'error';
              return (
                <div
                  key={v.id}
                  className={`rounded-lg border p-3 space-y-2 ${
                    isErr
                      ? 'bg-rose-50/40 border-rose-200'
                      : 'bg-amber-50/40 border-amber-200'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <span
                      className={`text-[10px] uppercase tracking-wide font-bold px-1.5 py-0.5 rounded shrink-0 mt-0.5 ${
                        isErr
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {isErr ? m.errorBadge : m.warningBadge}
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-slate-500">
                        {translateViolationSection(v.section, language)}
                      </div>
                      <p className="text-xs font-medium text-slate-900 leading-snug">
                        {translateViolationMessage(v.message, language)}
                      </p>
                    </div>
                  </div>
                  <div className="pt-1">{renderViolationFix(v)}</div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {liveViolations.length > 0 && (
              <button
                type="button"
                onClick={onAutoRepair}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {m.autoFixRemaining}
              </button>
            )}
            <button
              type="button"
              onClick={onInsist}
              className="text-xs font-medium text-amber-800 hover:text-amber-950 underline px-1"
            >
              {m.btnInsist}
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
            >
              {m.cancel}
            </button>
            <button
              type="button"
              disabled={!hasChanges}
              onClick={() => onApplySchedule(draft)}
              className="px-3.5 py-1.5 text-xs font-semibold rounded-md bg-indigo-700 text-white hover:bg-indigo-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {m.apply}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
