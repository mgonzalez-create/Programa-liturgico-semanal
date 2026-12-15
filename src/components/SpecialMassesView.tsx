import {
  CalendarPlus,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Folder,
  FolderPlus,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Brother,
  ExemptionGroup,
  LiturgicalRule,
  Priest,
  SpecialMassDay,
  SpecialMassFolder,
  SpecialMassSchedule,
  SpecialMassSubTab,
} from '../types/liturgy';
import {
  resolveEffectiveBrothers,
  resolveEffectiveRules,
  RuleAndExemptionScope,
} from '../utils/exemptionAndRuleUtils';
import { formatHomilyDateLabel, parseIsoDate } from '../utils/liturgicalCalendar';
import { formatSheetName } from '../utils/schedulerEngine';
import { normalizeLiturgyName, resolveCanonicalBrotherName } from '../utils/serviceStats';
import {
  buildSpecialMassDaysRange,
  createDefaultSpecialMassGroups,
  findSpecialGroupAcolyteConflict,
  findSpecialMassDayConflict,
  generateSpecialMassSchedule,
  getHumanistGroupSize,
  inferSpecialGroupCohort,
  reconcileSpecialMassDayOnGroupChange,
  reconcileSpecialMassOnGroupAcolyteChange,
  reconcileSpecialMassWithPolicy,
  SpecialDayRoleTarget,
  validateSpecialMassSchedule,
} from '../utils/specialMassEngine';
import {
  buildSpecialMassMatrix,
  downloadSpecialMassCsv,
  downloadSpecialMassXlsx,
  matrixToTsv,
  SpecialMassExportOptions,
} from '../utils/spreadsheetExport';
import { ExemptionGroupsPanel } from './ExemptionGroupsPanel';
import { formatReaderDisplayLabel } from './ScheduleSheet';
import { ScopedRulesPanel } from './ScopedRulesPanel';

interface SpecialMassesViewProps {
  folders: SpecialMassFolder[];
  schedules: SpecialMassSchedule[];
  brothers: Brother[];
  priests: Priest[];
  rules: LiturgicalRule[];
  exemptionGroups: ExemptionGroup[];
  onCreateFolder: (name: string, description?: string) => string;
  onUpdateFolder: (folder: SpecialMassFolder) => void;
  onRenameFolder: (folderId: string, name: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onSaveSchedule: (schedule: SpecialMassSchedule) => void;
  onCreateSchedule: (schedule: SpecialMassSchedule) => void;
  onDeleteSchedule: (scheduleId: string) => void;
  onCreateExemptionGroup: (
    title: string,
    description: string | undefined,
    defaultActive: boolean,
  ) => void;
  onDeleteExemptionGroup: (groupId: string) => void;
  onAddExemptionMember: (groupId: string, brotherId: string) => void;
  onRemoveExemptionMember: (groupId: string, brotherId: string) => void;
  onToggleCanReadBrother: (brotherId: string) => void;
  onToggleExcludeBrother: (brotherId: string) => void;
  onNotify?: (message: string) => void;
}

const ACCENT_TITLE_COLORS: Record<SpecialMassSchedule['accentColor'], string> = {
  crimson: 'text-red-700',
  indigo: 'text-indigo-800',
  emerald: 'text-emerald-800',
};

const ACCENT_STROKE_COLORS: Record<SpecialMassSchedule['accentColor'], string> = {
  crimson: '#b91c1c',
  indigo: '#3730a3',
  emerald: '#065f46',
};

function getDayIndexForMarker(weekdayLabel: string): number {
  const lower = weekdayLabel.trim().toLowerCase();
  if (lower.startsWith('mon')) return 0;
  if (lower.startsWith('tue')) return 1;
  if (lower.startsWith('wed')) return 2;
  if (lower.startsWith('thu')) return 3;
  if (lower.startsWith('fri')) return 4;
  if (lower.startsWith('sat')) return 5;
  return 6;
}

const WEEKDAY_SHORT_ES: Record<string, string> = {
  Monday: 'Lun',
  Tuesday: 'Mar',
  Wednesday: 'Mié',
  Thursday: 'Jue',
  Friday: 'Vie',
  Saturday: 'Sáb',
  Sunday: 'Dom',
};

const WEEKDAYS_EN_BY_UTC = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function formatDayTabShortLabel(day: SpecialMassDay): string {
  const short = WEEKDAY_SHORT_ES[day.weekdayLabel] ?? day.weekdayLabel.slice(0, 3);
  return `${short} ${day.dayNumber}`;
}

function formatSingleDaySubtitle(day: SpecialMassDay): string {
  const dateLabel = formatHomilyDateLabel(day.isoDate);
  const year = day.isoDate.slice(0, 4);
  const feast = [day.feastLabel, day.feastSubLabel].filter(Boolean).join(' · ');
  const base = `${day.weekdayLabel}, ${dateLabel}, ${year}`;
  return feast ? `${base} — ${feast}` : base;
}

export function SpecialMassesView({
  folders,
  schedules,
  brothers,
  priests,
  rules,
  exemptionGroups,
  onCreateFolder,
  onUpdateFolder,
  onRenameFolder,
  onDeleteFolder,
  onSaveSchedule,
  onCreateSchedule,
  onDeleteSchedule,
  onCreateExemptionGroup,
  onDeleteExemptionGroup,
  onAddExemptionMember,
  onRemoveExemptionMember,
  onToggleCanReadBrother,
  onToggleExcludeBrother,
  onNotify,
}: SpecialMassesViewProps) {
  const [selectedFolderId, setSelectedFolderId] = useState<string>(
    folders[0]?.id ?? '',
  );
  const effectiveFolderId =
    folders.some((f) => f.id === selectedFolderId)
      ? selectedFolderId
      : folders[0]?.id ?? '';

  const folderSchedules = useMemo(
    () => schedules.filter((s) => s.folderId === effectiveFolderId),
    [schedules, effectiveFolderId],
  );

  const [selectedScheduleId, setSelectedScheduleId] = useState<string>(
    schedules[0]?.id ?? '',
  );
  const activeSchedule =
    folderSchedules.find((s) => s.id === selectedScheduleId) ??
    folderSchedules[0] ??
    null;

  // Folder UI states
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderDesc, setNewFolderDesc] = useState('');
  const [renamingFolderId, setRenamingFolderId] = useState<string | null>(null);
  const [renameFolderValue, setRenameFolderValue] = useState('');
  const [folderExemptionsOpen, setFolderExemptionsOpen] = useState(false);

  // New Schedule UI states
  const [creatingSchedule, setCreatingSchedule] = useState(false);
  const [newSchedTitle, setNewSchedTitle] = useState('');
  const [newSchedSubtitle, setNewSchedSubtitle] = useState('');
  const [newSchedStart, setNewSchedStart] = useState('2027-03-29');
  const [newSchedEnd, setNewSchedEnd] = useState('2027-04-04');
  const [newSchedAccent, setNewSchedAccent] =
    useState<SpecialMassSchedule['accentColor']>('crimson');

  // Document view states
  const [activeDocTabId, setActiveDocTabId] = useState<string>('general');
  const [focusedDayIso, setFocusedDayIso] = useState<string>(
    activeSchedule?.days[0]?.isoDate ?? '',
  );
  const [rangeFilter, setRangeFilter] = useState<'all' | 'octave'>('all');
  const [showDailyMatrix, setShowDailyMatrix] = useState(true);
  const [copiedTsv, setCopiedTsv] = useState(false);
  const [seedOffset, setSeedOffset] = useState(0);

  // Sub-tab builder UI states
  const [creatingDocTab, setCreatingDocTab] = useState(false);
  const [newTabMode, setNewTabMode] = useState<'existing' | 'new_day'>('existing');
  const [newTabLabel, setNewTabLabel] = useState('');
  const [newTabSubtitle, setNewTabSubtitle] = useState('');
  const [newTabDayIsos, setNewTabDayIsos] = useState<string[]>([]);
  const [newDayIso, setNewDayIso] = useState('2026-12-20');
  const [newDayFeast, setNewDayFeast] = useState('');
  const [newDayGroupId, setNewDayGroupId] = useState('');

  const activeFolder = folders.find((f) => f.id === effectiveFolderId) ?? null;

  const folderScopes: RuleAndExemptionScope[] = useMemo(
    () => (activeFolder ? [activeFolder] : []),
    [activeFolder],
  );

  const docScopes: RuleAndExemptionScope[] = useMemo(
    () => [
      ...(activeFolder ? [activeFolder] : []),
      ...(activeSchedule ? [activeSchedule] : []),
    ],
    [activeFolder, activeSchedule],
  );

  const folderEffectiveRules = useMemo(
    () => resolveEffectiveRules(rules, folderScopes),
    [rules, folderScopes],
  );

  const folderEffectiveBrothers = useMemo(
    () => resolveEffectiveBrothers(brothers, exemptionGroups, folderScopes),
    [brothers, exemptionGroups, folderScopes],
  );

  const effectiveRules = useMemo(
    () => resolveEffectiveRules(rules, docScopes),
    [rules, docScopes],
  );

  const effectiveBrothers = useMemo(
    () => resolveEffectiveBrothers(brothers, exemptionGroups, docScopes),
    [brothers, exemptionGroups, docScopes],
  );

  const activeBrothers = useMemo(
    () =>
      [...effectiveBrothers.filter((b) => b.active)].sort((a, b) =>
        a.name.localeCompare(b.name, 'es'),
      ),
    [effectiveBrothers],
  );

  const eligibleHomilyPriests = useMemo(
    () =>
      priests
        .filter((p) => p.active && p.homilyEligible !== false)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [priests],
  );

  const violations = useMemo(
    () =>
      activeSchedule
        ? validateSpecialMassSchedule(activeSchedule, effectiveBrothers, effectiveRules)
        : [],
    [activeSchedule, effectiveBrothers, effectiveRules],
  );

  const hasChristmasOctaveWindow = Boolean(
    activeSchedule &&
      activeSchedule.days.some((d) => d.isoDate < '2026-12-26') &&
      activeSchedule.days.some((d) => d.isoDate >= '2026-12-26'),
  );

  const hiddenDaySet = useMemo(
    () => new Set(activeSchedule?.hiddenDayTabIsos ?? []),
    [activeSchedule],
  );

  const dayTabs = useMemo(
    () =>
      (activeSchedule?.days ?? []).filter((d) => !hiddenDaySet.has(d.isoDate)),
    [activeSchedule, hiddenDaySet],
  );

  const customTabs: SpecialMassSubTab[] = useMemo(
    () => activeSchedule?.customTabs ?? [],
    [activeSchedule],
  );

  const activeSingleDay = useMemo(() => {
    if (!activeSchedule || !activeDocTabId.startsWith('day:')) return null;
    const iso = activeDocTabId.slice(4);
    return dayTabs.find((d) => d.isoDate === iso) ?? null;
  }, [activeSchedule, activeDocTabId, dayTabs]);

  const activeCustomTab = useMemo(() => {
    if (!activeSchedule || !activeDocTabId.startsWith('custom:')) return null;
    const tabId = activeDocTabId.slice(7);
    return customTabs.find((t) => t.id === tabId) ?? null;
  }, [activeSchedule, activeDocTabId, customTabs]);

  const effectiveDocTabId =
    activeSingleDay || activeCustomTab ? activeDocTabId : 'general';

  const visibleDays = useMemo(() => {
    if (!activeSchedule) return [];
    if (activeSingleDay) return [activeSingleDay];
    if (activeCustomTab) {
      const set = new Set(activeCustomTab.dayIsos);
      const subset = activeSchedule.days.filter((d) => set.has(d.isoDate));
      return subset.length > 0 ? subset : activeSchedule.days;
    }
    if (rangeFilter === 'octave' && hasChristmasOctaveWindow) {
      return activeSchedule.days.filter((d) => d.isoDate >= '2026-12-26');
    }
    return activeSchedule.days;
  }, [
    activeSchedule,
    activeSingleDay,
    activeCustomTab,
    rangeFilter,
    hasChristmasOctaveWindow,
  ]);

  const isSingleDayView = visibleDays.length === 1;

  const focusedDay: SpecialMassDay | null = useMemo(() => {
    if (!activeSchedule) return null;
    if (visibleDays.length === 1) return visibleDays[0];
    return (
      visibleDays.find((d) => d.isoDate === focusedDayIso) ??
      visibleDays[0] ??
      activeSchedule.days[0] ??
      null
    );
  }, [activeSchedule, visibleDays, focusedDayIso]);

  const focusedGroup = useMemo(() => {
    if (!activeSchedule || !focusedDay) return null;
    return activeSchedule.groups.find((g) => g.id === focusedDay.groupId) ?? null;
  }, [activeSchedule, focusedDay]);

  const displayedSubtitle = useMemo(() => {
    if (!activeSchedule) return '';
    if (activeCustomTab) {
      if (activeCustomTab.subtitle?.trim()) return activeCustomTab.subtitle.trim();
      if (visibleDays.length === 1) return formatSingleDaySubtitle(visibleDays[0]);
      return `${activeCustomTab.label} · ${activeSchedule.subtitle}`;
    }
    if (activeSingleDay) return formatSingleDaySubtitle(activeSingleDay);
    return activeSchedule.subtitle;
  }, [activeSchedule, activeCustomTab, activeSingleDay, visibleDays]);

  const displayedHomilies = useMemo(() => {
    if (!activeSchedule) return [];
    if (isSingleDayView && visibleDays[0]) {
      return activeSchedule.homilies.filter((h) => h.date === visibleDays[0].isoDate);
    }
    if (activeCustomTab) {
      const isoSet = new Set(visibleDays.map((d) => d.isoDate));
      return activeSchedule.homilies.filter((h) => isoSet.has(h.date));
    }
    return activeSchedule.homilies;
  }, [activeSchedule, isSingleDayView, visibleDays, activeCustomTab]);

  const currentExportOptions: SpecialMassExportOptions = useMemo(
    () => ({
      subtitleOverride: displayedSubtitle,
      includeDailyMatrix: !isSingleDayView && showDailyMatrix,
      fileSuffix: isSingleDayView && visibleDays[0]
        ? visibleDays[0].isoDate
        : activeCustomTab
          ? activeCustomTab.label.toLowerCase().replace(/[^a-z0-9]+/gi, '-')
          : undefined,
    }),
    [displayedSubtitle, isSingleDayView, showDailyMatrix, visibleDays, activeCustomTab],
  );

  const handleCreateFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFolderName.trim();
    if (!clean) return;
    const newId = onCreateFolder(clean, newFolderDesc.trim() || undefined);
    setSelectedFolderId(newId);
    setNewFolderName('');
    setNewFolderDesc('');
    setCreatingFolder(false);
  };

  const handleCreateScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveFolderId) return;
    const title = newSchedTitle.trim() || 'SPECIAL LITURGY SCHEDULES';
    const start = newSchedStart || '2026-12-26';
    const end = newSchedEnd >= start ? newSchedEnd : start;
    const groups = createDefaultSpecialMassGroups();
    const days = buildSpecialMassDaysRange(start, end, groups[0].id);
    const createdRaw: SpecialMassSchedule = {
      id: `special-${Date.now()}`,
      folderId: effectiveFolderId,
      title: title.toUpperCase(),
      subtitle: newSchedSubtitle.trim() || `${start} – ${end}`,
      startDate: start,
      endDate: end,
      hideOratories: true,
      accentColor: newSchedAccent,
      groups,
      days,
      homilies: [],
      notes:
        'Readings: Latin* / *Spanish\n' +
        'All readings and the sung Alleluia verse should be practiced beforehand.\n' +
        'Please be sure ask Br. Luca Giacometti if you have any doubts.',
      createdAtIso: new Date().toISOString(),
      updatedAtIso: new Date().toISOString(),
    };
    const generated = generateSpecialMassSchedule(
      createdRaw,
      folderEffectiveBrothers,
      folderEffectiveRules,
      0,
      false,
    );
    onCreateSchedule(generated);
    setSelectedScheduleId(generated.id);
    setActiveDocTabId('general');
    setFocusedDayIso(generated.days[0]?.isoDate ?? '');
    setCreatingSchedule(false);
    setNewSchedTitle('');
    setNewSchedSubtitle('');
  };

  const handleHideDayTab = (isoDate: string) => {
    if (!activeSchedule) return;
    const prev = activeSchedule.hiddenDayTabIsos ?? [];
    if (prev.includes(isoDate)) return;
    onSaveSchedule({
      ...activeSchedule,
      hiddenDayTabIsos: [...prev, isoDate],
      updatedAtIso: new Date().toISOString(),
    });
    if (effectiveDocTabId === `day:${isoDate}`) {
      setActiveDocTabId('general');
    }
  };

  const handleRestoreAllDayTabs = () => {
    if (!activeSchedule) return;
    onSaveSchedule({
      ...activeSchedule,
      hiddenDayTabIsos: [],
      updatedAtIso: new Date().toISOString(),
    });
    onNotify?.('Pestañas diarias restauradas.');
  };

  const handleDeleteCustomTab = (tabId: string) => {
    if (!activeSchedule) return;
    onSaveSchedule({
      ...activeSchedule,
      customTabs: (activeSchedule.customTabs ?? []).filter((t) => t.id !== tabId),
      updatedAtIso: new Date().toISOString(),
    });
    if (effectiveDocTabId === `custom:${tabId}`) {
      setActiveDocTabId('general');
    }
  };

  const handleCreateDocTabSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchedule) return;

    if (newTabMode === 'new_day') {
      const iso = newDayIso.trim();
      if (!iso) return;
      const existingDay = activeSchedule.days.find((d) => d.isoDate === iso);
      const parsed = parseIsoDate(iso);
      const weekdayLabel = WEEKDAYS_EN_BY_UTC[parsed.getUTCDay()] ?? 'Day';
      const dayNumber = parsed.getUTCDate();
      const chosenGroupId = newDayGroupId || activeSchedule.groups[0]?.id || 'g1-humanistas';

      let nextDays: SpecialMassDay[];
      if (existingDay) {
        nextDays = activeSchedule.days.map((d) =>
          d.isoDate === iso
            ? {
                ...d,
                feastLabel: newDayFeast.trim() || d.feastLabel,
                groupId: chosenGroupId,
              }
            : d,
        );
      } else {
        const isSunday = parsed.getUTCDay() === 0;
        const freshDay: SpecialMassDay = {
          isoDate: iso,
          dayNumber,
          weekdayLabel,
          ...(newDayFeast.trim() ? { feastLabel: newDayFeast.trim() } : {}),
          groupId: chosenGroupId,
          reader1: '',
          ...(isSunday ? { reader2: '' } : {}),
          gifts: ['', ''],
          crossBearer: '',
          thurifer: '',
        };
        nextDays = [...activeSchedule.days, freshDay].sort((a, b) =>
          a.isoDate.localeCompare(b.isoDate),
        );
      }

      const nextHidden = (activeSchedule.hiddenDayTabIsos ?? []).filter((x) => x !== iso);
      const regenerated = generateSpecialMassSchedule(
        {
          ...activeSchedule,
          days: nextDays,
          hiddenDayTabIsos: nextHidden,
        },
        effectiveBrothers,
        effectiveRules,
        seedOffset,
        true,
      );

      if (newTabLabel.trim()) {
        const customId = `tab-${Date.now()}`;
        const customTab: SpecialMassSubTab = {
          id: customId,
          label: newTabLabel.trim(),
          subtitle: newTabSubtitle.trim() || undefined,
          dayIsos: [iso],
        };
        onSaveSchedule({
          ...regenerated,
          customTabs: [...(regenerated.customTabs ?? []), customTab],
          updatedAtIso: new Date().toISOString(),
        });
        setActiveDocTabId(`custom:${customId}`);
      } else {
        onSaveSchedule(regenerated);
        setActiveDocTabId(`day:${iso}`);
      }
      setFocusedDayIso(iso);
      setCreatingDocTab(false);
      setNewTabLabel('');
      setNewTabSubtitle('');
      setNewDayFeast('');
      onNotify?.(`Pestaña generada para ${formatDayTabShortLabel({ isoDate: iso, dayNumber, weekdayLabel, groupId: chosenGroupId, reader1: '', gifts: ['', ''], crossBearer: '', thurifer: '' })}.`);
      return;
    }

    const label = newTabLabel.trim();
    if (!label) return;
    const chosenIsos =
      newTabDayIsos.length > 0
        ? newTabDayIsos
        : [focusedDay?.isoDate ?? activeSchedule.days[0]?.isoDate].filter(Boolean);
    const customId = `tab-${Date.now()}`;
    const nextTab: SpecialMassSubTab = {
      id: customId,
      label,
      subtitle: newTabSubtitle.trim() || undefined,
      dayIsos: chosenIsos,
    };
    onSaveSchedule({
      ...activeSchedule,
      customTabs: [...(activeSchedule.customTabs ?? []), nextTab],
      updatedAtIso: new Date().toISOString(),
    });
    setActiveDocTabId(`custom:${customId}`);
    if (chosenIsos[0]) setFocusedDayIso(chosenIsos[0]);
    setCreatingDocTab(false);
    setNewTabLabel('');
    setNewTabSubtitle('');
    setNewTabDayIsos([]);
  };

  const getEligibleOptionsForDay = (
    schedule: SpecialMassSchedule,
    day: SpecialMassDay,
    target: SpecialDayRoleTarget,
    currentValue: string,
    markerDayIdx?: number,
  ) => {
    const currentCanon = currentValue
      ? resolveCanonicalBrotherName(currentValue, effectiveBrothers) ?? currentValue
      : '';
    const currentNorm = normalizeLiturgyName(currentCanon);

    return activeBrothers
      .filter((b) => {
        if (normalizeLiturgyName(b.name) === currentNorm) return true;
        return (
          findSpecialMassDayConflict(
            schedule,
            day,
            target,
            b.name,
            effectiveBrothers,
            effectiveRules,
          ) === null
        );
      })
      .map((b) => {
        const sheet = formatSheetName(b.name);
        const label =
          markerDayIdx !== undefined
            ? formatReaderDisplayLabel(sheet, markerDayIdx)
            : sheet;
        return { brother: b, label };
      });
  };

  const updateDayField = (
    dayIso: string,
    updater: (d: SpecialMassDay) => SpecialMassDay,
  ) => {
    if (!activeSchedule) return;
    const next: SpecialMassSchedule = {
      ...activeSchedule,
      days: activeSchedule.days.map((d) => (d.isoDate === dayIso ? updater(d) : d)),
      updatedAtIso: new Date().toISOString(),
    };
    onSaveSchedule(next);
  };

  const handleAssignDayRole = (
    day: SpecialMassDay,
    target: SpecialDayRoleTarget,
    value: string,
  ) => {
    if (!activeSchedule) return;
    if (value.trim()) {
      const conflict = findSpecialMassDayConflict(
        activeSchedule,
        day,
        target,
        value,
        effectiveBrothers,
        effectiveRules,
      );
      if (conflict) {
        onNotify?.(conflict);
        return;
      }
    }
    updateDayField(day.isoDate, (d) => {
      if (target === 'reader1') return { ...d, reader1: value };
      if (target === 'reader2') return { ...d, reader2: value };
      if (target === 'gift0') return { ...d, gifts: [value, d.gifts[1]] };
      if (target === 'gift1') return { ...d, gifts: [d.gifts[0], value] };
      if (target === 'crossBearer') return { ...d, crossBearer: value };
      return { ...d, thurifer: value };
    });
  };

  const handleGroupAcolyteChange = (
    groupId: string,
    slotIdx: 0 | 1,
    brotherName: string,
  ) => {
    if (!activeSchedule) return;
    const grp = activeSchedule.groups.find((g) => g.id === groupId);
    if (!grp) return;
    if (brotherName.trim()) {
      const conflict = findSpecialGroupAcolyteConflict(
        { ...grp, cohort: inferSpecialGroupCohort(grp) },
        slotIdx,
        brotherName,
        effectiveBrothers,
        effectiveRules,
      );
      if (conflict) {
        onNotify?.(conflict);
        return;
      }
    }
    const reconciled = reconcileSpecialMassOnGroupAcolyteChange(
      activeSchedule,
      groupId,
      slotIdx,
      brotherName,
      effectiveBrothers,
      effectiveRules,
    );
    onSaveSchedule(reconciled);
  };

  const handleDayGroupChange = (dayIso: string, newGroupId: string) => {
    if (!activeSchedule) return;
    const reconciled = reconcileSpecialMassDayOnGroupChange(
      activeSchedule,
      dayIso,
      newGroupId,
      effectiveBrothers,
      effectiveRules,
    );
    onSaveSchedule(reconciled);
  };

  const handleAutoAssign = (preserveExistingGroups: boolean) => {
    if (!activeSchedule) return;
    const nextOffset = seedOffset + 1;
    setSeedOffset(nextOffset);
    const updated = generateSpecialMassSchedule(
      activeSchedule,
      effectiveBrothers,
      effectiveRules,
      nextOffset,
      preserveExistingGroups,
    );
    onSaveSchedule(updated);
    onNotify?.(
      preserveExistingGroups
        ? 'Roles diarios reasignados (lectores, ofrendas, cruz y turiferario mixtos; tamaños verificados).'
        : 'Grupos (2 acólitos c/u por tamaño) y roles diarios mixtos generados sin contradicciones.',
    );
  };

  const applyDocPolicyUpdate = (nextSchedule: SpecialMassSchedule, reconcile: boolean) => {
    const nextScopes: RuleAndExemptionScope[] = [
      ...(activeFolder ? [activeFolder] : []),
      nextSchedule,
    ];
    const nextEffRules = resolveEffectiveRules(rules, nextScopes);
    const nextEffBros = resolveEffectiveBrothers(brothers, exemptionGroups, nextScopes);
    const finalSchedule = reconcile
      ? reconcileSpecialMassWithPolicy(nextSchedule, nextEffBros, nextEffRules)
      : { ...nextSchedule, updatedAtIso: new Date().toISOString() };
    onSaveSchedule(finalSchedule);
  };

  const applyFolderPolicyUpdate = (
    nextFolder: SpecialMassFolder,
    reconcileActiveDoc: boolean,
  ) => {
    onUpdateFolder(nextFolder);
    if (reconcileActiveDoc && activeSchedule && activeSchedule.folderId === nextFolder.id) {
      const nextScopes: RuleAndExemptionScope[] = [nextFolder, activeSchedule];
      const nextEffRules = resolveEffectiveRules(rules, nextScopes);
      const nextEffBros = resolveEffectiveBrothers(brothers, exemptionGroups, nextScopes);
      onSaveSchedule(
        reconcileSpecialMassWithPolicy(activeSchedule, nextEffBros, nextEffRules),
      );
    }
  };

  const handleCopyTsv = async () => {
    if (!activeSchedule) return;
    const tsv = matrixToTsv(
      buildSpecialMassMatrix(
        activeSchedule,
        brothers,
        visibleDays,
        focusedDay,
        currentExportOptions,
      ),
    );
    try {
      await navigator.clipboard.writeText(tsv);
      setCopiedTsv(true);
      setTimeout(() => setCopiedTsv(false), 2200);
      onNotify?.('Copiado al portapapeles (versión limpia para Sheets / Excel).');
    } catch {
      onNotify?.('No se pudo copiar automáticamente al portapapeles.');
    }
  };

  const groupById = useMemo(
    () => new Map((activeSchedule?.groups ?? []).map((g) => [g.id, g])),
    [activeSchedule],
  );

  return (
    <div className="max-w-7xl mx-auto grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
      {/* Left Rail: Folders, Documents, Group Config & Validation */}
      <aside className="no-print xl:col-span-4 space-y-5">
        {/* 1. Carpetas */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div className="space-y-0.5">
              <h1 className="font-serif text-2xl font-bold text-slate-900">
                Misas especiales
              </h1>
              <p className="text-xs text-slate-500">
                Carpetas por solemnidad · Sin oratorios · Grupos de 2 acólitos
              </p>
            </div>
            <button
              type="button"
              onClick={() => setCreatingFolder((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              Nueva carpeta
            </button>
          </div>

          {creatingFolder && (
            <form
              onSubmit={handleCreateFolderSubmit}
              className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2.5"
            >
              <div className="text-xs font-semibold text-slate-800">Crear carpeta</div>
              <input
                type="text"
                required
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Ej. Semana Santa, Retiros, Pascua..."
                maxLength={60}
                className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
              />
              <input
                type="text"
                value={newFolderDesc}
                onChange={(e) => setNewFolderDesc(e.target.value)}
                placeholder="Descripción breve (opcional)"
                maxLength={90}
                className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreatingFolder(false)}
                  className="px-2.5 py-1 text-xs text-slate-600 hover:text-slate-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-3 py-1 text-xs font-medium text-white bg-indigo-700 rounded hover:bg-indigo-800"
                >
                  Crear carpeta
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-md overflow-hidden">
            {folders.map((folder) => {
              const count = schedules.filter((s) => s.folderId === folder.id).length;
              const isSelected = folder.id === effectiveFolderId;
              const isRenaming = renamingFolderId === folder.id;

              return (
                <div
                  key={folder.id}
                  className={`px-3 py-2.5 flex items-center justify-between gap-2 transition-colors ${
                    isSelected ? 'bg-indigo-50/70' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  {isRenaming ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (renameFolderValue.trim()) {
                          onRenameFolder(folder.id, renameFolderValue.trim());
                        }
                        setRenamingFolderId(null);
                      }}
                      className="flex items-center gap-1.5 flex-1 min-w-0"
                    >
                      <input
                        type="text"
                        value={renameFolderValue}
                        onChange={(e) => setRenameFolderValue(e.target.value)}
                        className="flex-1 min-w-0 bg-white border border-indigo-300 rounded px-2 py-1 text-xs focus:outline-none"
                        autoFocus
                      />
                      <button
                        type="submit"
                        className="px-2 py-1 text-xs font-medium bg-indigo-700 text-white rounded"
                      >
                        OK
                      </button>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFolderId(folder.id);
                        const firstInFolder = schedules.find(
                          (s) => s.folderId === folder.id,
                        );
                        if (firstInFolder) {
                          setSelectedScheduleId(firstInFolder.id);
                          setActiveDocTabId('general');
                          setFocusedDayIso(firstInFolder.days[0]?.isoDate ?? '');
                        }
                      }}
                      className="flex-1 min-w-0 text-left flex items-center gap-2.5"
                    >
                      <Folder
                        className={`w-4 h-4 shrink-0 ${
                          isSelected ? 'text-indigo-700' : 'text-slate-400'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-900 truncate">
                          {folder.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate tabular-nums">
                          {count} {count === 1 ? 'programa' : 'programas'}
                          {folder.description ? ` · ${folder.description}` : ''}
                        </div>
                      </div>
                    </button>
                  )}

                  {!isRenaming && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Renombrar carpeta ${folder.name}`}
                        onClick={() => {
                          setRenamingFolderId(folder.id);
                          setRenameFolderValue(folder.name);
                        }}
                        className="p-1 text-slate-400 hover:text-slate-700"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      {!folder.isBuiltIn && folders.length > 1 && (
                        <button
                          type="button"
                          aria-label={`Eliminar carpeta ${folder.name}`}
                          onClick={() => onDeleteFolder(folder.id)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* 1b. Reglas y exentos específicos de la carpeta seleccionada */}
        {activeFolder && (
          <div className="space-y-3">
            <ScopedRulesPanel
              scopeTitle={`Reglas de carpeta: ${activeFolder.name}`}
              scopeDescription="Aplica a los programas de esta carpeta sin tocar Rules"
              scopeKind="special_folder"
              globalRules={rules}
              inheritedScopeLabel="Generales"
              currentOverrides={activeFolder.ruleOverrides}
              currentCustomRules={activeFolder.customRules}
              brothers={brothers}
              onSetRuleOverride={(ruleId, enabled) => {
                const nextOverrides = { ...(activeFolder.ruleOverrides ?? {}) };
                if (enabled === undefined) delete nextOverrides[ruleId];
                else nextOverrides[ruleId] = enabled;
                applyFolderPolicyUpdate(
                  { ...activeFolder, ruleOverrides: nextOverrides },
                  true,
                );
              }}
              onAddCustomRule={(rule) => {
                applyFolderPolicyUpdate(
                  {
                    ...activeFolder,
                    customRules: [...(activeFolder.customRules ?? []), rule],
                  },
                  true,
                );
                onNotify?.(`Regla "${rule.title}" creada en carpeta "${activeFolder.name}".`);
              }}
              onToggleCustomRule={(ruleId) => {
                applyFolderPolicyUpdate(
                  {
                    ...activeFolder,
                    customRules: (activeFolder.customRules ?? []).map((r) =>
                      r.id === ruleId ? { ...r, enabled: !r.enabled } : r,
                    ),
                  },
                  true,
                );
              }}
              onDeleteCustomRule={(ruleId) => {
                applyFolderPolicyUpdate(
                  {
                    ...activeFolder,
                    customRules: (activeFolder.customRules ?? []).filter(
                      (r) => r.id !== ruleId,
                    ),
                  },
                  true,
                );
              }}
              onResetAllOverrides={() => {
                applyFolderPolicyUpdate(
                  { ...activeFolder, ruleOverrides: {} },
                  true,
                );
                onNotify?.(`Reglas restauradas en carpeta "${activeFolder.name}".`);
              }}
            />

            <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <button
                type="button"
                aria-expanded={folderExemptionsOpen}
                onClick={() => setFolderExemptionsOpen((v) => !v)}
                className="w-full px-4 py-3 flex items-center justify-between gap-2 text-left hover:bg-slate-50/70 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    Exentos en carpeta: {activeFolder.name}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {Object.keys(activeFolder.exemptionGroupOverrides ?? {}).length === 0
                      ? 'Configuración base de exentos'
                      : `${Object.keys(activeFolder.exemptionGroupOverrides ?? {}).length} grupo(s) ajustado(s) para esta carpeta`}
                  </div>
                </div>
                <span className="text-[11px] font-medium text-indigo-700 shrink-0">
                  {folderExemptionsOpen ? 'Ocultar' : 'Configurar'}
                </span>
              </button>
              {folderExemptionsOpen && (
                <div className="p-3 border-t border-slate-100 bg-slate-50/40">
                  <ExemptionGroupsPanel
                    exemptionGroups={exemptionGroups}
                    brothers={brothers}
                    scopeLabel={`la carpeta ${activeFolder.name}`}
                    currentOverrides={activeFolder.exemptionGroupOverrides}
                    defaultExpandedCards={false}
                    onToggleScopeOverride={(groupId, nextVal) => {
                      const nextOverrides = {
                        ...(activeFolder.exemptionGroupOverrides ?? {}),
                      };
                      if (nextVal === undefined) delete nextOverrides[groupId];
                      else nextOverrides[groupId] = nextVal;
                      applyFolderPolicyUpdate(
                        { ...activeFolder, exemptionGroupOverrides: nextOverrides },
                        true,
                      );
                    }}
                    onCreateGroup={onCreateExemptionGroup}
                    onDeleteGroup={onDeleteExemptionGroup}
                    onAddMember={onAddExemptionMember}
                    onRemoveMember={onRemoveExemptionMember}
                    onToggleCanRead={onToggleCanReadBrother}
                    onToggleExcludeBrother={onToggleExcludeBrother}
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. Documentos dentro de la carpeta */}
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 truncate">
              Carpeta: {activeFolder?.name ?? 'Sin carpeta'}
            </h2>
            <button
              type="button"
              onClick={() => setCreatingSchedule((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Nuevo programa
            </button>
          </div>

          {creatingSchedule && (
            <form
              onSubmit={handleCreateScheduleSubmit}
              className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2.5"
            >
              <div className="text-xs font-semibold text-slate-800">
                Nuevo programa en {activeFolder?.name}
              </div>
              <input
                type="text"
                required
                value={newSchedTitle}
                onChange={(e) => setNewSchedTitle(e.target.value)}
                placeholder="Título (ej. HOLY WEEK SCHEDULES)"
                className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
              />
              <input
                type="text"
                value={newSchedSubtitle}
                onChange={(e) => setNewSchedSubtitle(e.target.value)}
                placeholder="Subtítulo de fechas (opcional)"
                className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
              />
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">Inicio</label>
                  <input
                    type="date"
                    value={newSchedStart}
                    onChange={(e) => setNewSchedStart(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 mb-0.5">Fin</label>
                  <input
                    type="date"
                    value={newSchedEnd}
                    onChange={(e) => setNewSchedEnd(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs font-mono tabular-nums"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <select
                  aria-label="Color de encabezado"
                  value={newSchedAccent}
                  onChange={(e) =>
                    setNewSchedAccent(
                      e.target.value as SpecialMassSchedule['accentColor'],
                    )
                  }
                  className="bg-white border border-slate-200 rounded px-2 py-1 text-xs"
                >
                  <option value="crimson">Título Carmesí (Navidad)</option>
                  <option value="indigo">Título Índigo</option>
                  <option value="emerald">Título Verde</option>
                </select>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCreatingSchedule(false)}
                    className="text-xs text-slate-600 hover:text-slate-900"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 text-xs font-medium text-white bg-indigo-700 rounded hover:bg-indigo-800"
                  >
                    Crear
                  </button>
                </div>
              </div>
            </form>
          )}

          {folderSchedules.length === 0 ? (
            <div className="px-3 py-4 text-xs text-slate-500 border border-dashed border-slate-200 rounded-md text-center">
              Esta carpeta aún no tiene programas. Pulsa <strong>Nuevo programa</strong> para crear uno sin oratorios y con grupos.
            </div>
          ) : (
            <div className="space-y-1.5">
              {folderSchedules.map((sched) => {
                const isActive = activeSchedule?.id === sched.id;
                return (
                  <div
                    key={sched.id}
                    className={`px-3 py-2 rounded-md border flex items-center justify-between gap-2 ${
                      isActive
                        ? 'border-indigo-600 bg-indigo-50/60'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedScheduleId(sched.id);
                        setActiveDocTabId('general');
                        setFocusedDayIso(sched.days[0]?.isoDate ?? '');
                      }}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {sched.title}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums truncate">
                        {sched.startDate} → {sched.endDate} · {sched.days.length} días
                      </div>
                    </button>
                    {folderSchedules.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Eliminar ${sched.title}`}
                        onClick={() => onDeleteSchedule(sched.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 3. Grupos de 2 acólitos por grupo */}
        {activeSchedule && (
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-indigo-700 shrink-0" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Acólitos por grupo (2 c/u)
                  </h2>
                </div>
                <p className="text-xs text-slate-500">
                  Solo los 2 acólitos pertenecen al grupo (con igual tamaño en Humanistas). Lectores, ofrendas, cruz y turiferario pueden variar entre Humanistas y Novicios.
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {activeSchedule.groups.map((grp) => {
                const cohort = inferSpecialGroupCohort(grp);
                const normalizedGrp = { ...grp, cohort };
                const grpSize = getHumanistGroupSize(normalizedGrp, effectiveBrothers);
                const hasCohortMismatch = grp.acolytes.some((raw) => {
                  if (!raw.trim()) return false;
                  const canon = resolveCanonicalBrotherName(raw, effectiveBrothers) ?? raw;
                  const bro = effectiveBrothers.find(
                    (b) => normalizeLiturgyName(b.name) === normalizeLiturgyName(canon),
                  );
                  return !bro || bro.group !== cohort;
                });
                const eligibleForSlot = (slotIdx: 0 | 1) => {
                  const curVal = grp.acolytes[slotIdx];
                  const curNorm = normalizeLiturgyName(
                    resolveCanonicalBrotherName(curVal, effectiveBrothers) ?? curVal,
                  );
                  return activeBrothers.filter((b) => {
                    if (b.group !== cohort) return false;
                    const bn = normalizeLiturgyName(b.name);
                    if (bn === curNorm) return true;
                    return (
                      findSpecialGroupAcolyteConflict(
                        normalizedGrp,
                        slotIdx,
                        b.name,
                        effectiveBrothers,
                        effectiveRules,
                      ) === null
                    );
                  });
                };

                const assignedDaysCount = activeSchedule.days.filter(
                  (d) => d.groupId === grp.id,
                ).length;

                return (
                  <div
                    key={grp.id}
                    className={`p-2.5 rounded-md border space-y-2 ${
                      hasCohortMismatch
                        ? 'border-rose-300 bg-rose-50/60'
                        : 'border-slate-200 bg-slate-50/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-semibold text-slate-900 truncate">{grp.label}</span>
                        <span className="text-[10px] font-medium text-slate-500">
                          ({cohort === 'novice' ? 'Solo Novicios' : 'Solo Humanistas'})
                        </span>
                      </div>
                      <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                        {grpSize !== null ? `T${grpSize} · ` : ''}
                        {assignedDaysCount} {assignedDaysCount === 1 ? 'día' : 'días'}
                      </span>
                    </div>
                    {hasCohortMismatch && (
                      <div className="flex items-center justify-between gap-2 text-[11px] text-rose-800 bg-rose-100/70 border border-rose-200 rounded px-2 py-1">
                        <span>Contiene un hermano de otro grupo.</span>
                        <button
                          type="button"
                          onClick={() => {
                            onSaveSchedule(
                              reconcileSpecialMassWithPolicy(
                                activeSchedule,
                                effectiveBrothers,
                                effectiveRules,
                              ),
                            );
                            onNotify?.(`Grupo ${grp.label} corregido con ${cohort === 'novice' ? 'Novicios' : 'Humanistas'}.`);
                          }}
                          className="font-semibold underline hover:text-rose-950 shrink-0"
                        >
                          Corregir
                        </button>
                      </div>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {([0, 1] as const).map((slotIdx) => {
                        const opts = eligibleForSlot(slotIdx);
                        return (
                          <select
                            key={slotIdx}
                            aria-label={`${grp.label} Acólito ${slotIdx + 1}`}
                            value={grp.acolytes[slotIdx]}
                            onChange={(e) =>
                              handleGroupAcolyteChange(grp.id, slotIdx, e.target.value)
                            }
                            className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                          >
                            <option value="">— Acólito {slotIdx + 1} —</option>
                            {opts.map((b) => (
                              <option key={b.id} value={b.name}>
                                {b.group === 'humanist' && b.size !== null
                                  ? `${formatSheetName(b.name)} (T${b.size})`
                                  : formatSheetName(b.name)}
                              </option>
                            ))}
                          </select>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col gap-2 pt-1">
              <button
                type="button"
                onClick={() => handleAutoAssign(false)}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Generar grupos y rotación completa
              </button>
              <button
                type="button"
                onClick={() => handleAutoAssign(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-md hover:bg-indigo-100 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reasignar roles diarios (mantener grupos)
              </button>
            </div>
          </div>
        )}

        {/* 4. Validación de reglas + Reglas y Exentos de este programa */}
        {activeSchedule && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold">
                <span className="text-slate-900">Reglas y consistencia</span>
                <div className="flex items-center gap-2">
                  <span
                    className={
                      violations.length === 0 ? 'text-emerald-700' : 'text-amber-700'
                    }
                  >
                    {violations.length === 0
                      ? '0 contradicciones'
                      : `${violations.length} aviso(s)`}
                  </span>
                  {violations.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        onSaveSchedule(
                          reconcileSpecialMassWithPolicy(
                            activeSchedule,
                            effectiveBrothers,
                            effectiveRules,
                          ),
                        );
                        onNotify?.('Conflictos reconciliados según reglas y exentos activos.');
                      }}
                      className="px-2 py-0.5 text-[11px] font-medium rounded border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                    >
                      Reconciliar
                    </button>
                  )}
                </div>
              </div>
              {violations.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Oratorios ocultos · Acólitos por grupo y tamaño · Lectores, ofrendas, cruz y turiferario mixtos (Humanistas y Novicios), sin roles duplicados.
                </p>
              ) : (
                <ul className="space-y-1.5 max-h-48 overflow-y-auto text-xs">
                  {violations.map((v) => (
                    <li
                      key={v.id}
                      className={`px-2.5 py-1.5 rounded border ${
                        v.severity === 'error'
                          ? 'bg-rose-50 border-rose-200 text-rose-800'
                          : 'bg-amber-50 border-amber-200 text-amber-800'
                      }`}
                    >
                      {v.dayIso ? (
                        <button
                          type="button"
                          onClick={() => setFocusedDayIso(v.dayIso!)}
                          className="text-left hover:underline"
                        >
                          {v.message}
                        </button>
                      ) : (
                        v.message
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <ScopedRulesPanel
              scopeTitle="Reglas de este programa"
              scopeDescription="Desliga o crea reglas solo para esta hoja (sin cambiar Rules)"
              scopeKind="special_doc"
              globalRules={rules}
              inheritedScopes={folderScopes}
              inheritedScopeLabel={activeFolder ? `Carpeta ${activeFolder.name}` : 'Generales'}
              currentOverrides={activeSchedule.ruleOverrides}
              currentCustomRules={activeSchedule.customRules}
              brothers={brothers}
              onSetRuleOverride={(ruleId, enabled) => {
                const nextOverrides = { ...(activeSchedule.ruleOverrides ?? {}) };
                if (enabled === undefined) delete nextOverrides[ruleId];
                else nextOverrides[ruleId] = enabled;
                applyDocPolicyUpdate(
                  { ...activeSchedule, ruleOverrides: nextOverrides },
                  true,
                );
              }}
              onAddCustomRule={(rule) => {
                applyDocPolicyUpdate(
                  {
                    ...activeSchedule,
                    customRules: [...(activeSchedule.customRules ?? []), rule],
                  },
                  true,
                );
                onNotify?.(`Regla "${rule.title}" añadida solo a este programa.`);
              }}
              onToggleCustomRule={(ruleId) => {
                applyDocPolicyUpdate(
                  {
                    ...activeSchedule,
                    customRules: (activeSchedule.customRules ?? []).map((r) =>
                      r.id === ruleId ? { ...r, enabled: !r.enabled } : r,
                    ),
                  },
                  true,
                );
              }}
              onDeleteCustomRule={(ruleId) => {
                applyDocPolicyUpdate(
                  {
                    ...activeSchedule,
                    customRules: (activeSchedule.customRules ?? []).filter(
                      (r) => r.id !== ruleId,
                    ),
                  },
                  true,
                );
              }}
              onResetAllOverrides={() => {
                applyDocPolicyUpdate(
                  { ...activeSchedule, ruleOverrides: {} },
                  true,
                );
                onNotify?.('Reglas de este programa restauradas al valor heredado.');
              }}
            />

            <ExemptionGroupsPanel
              exemptionGroups={exemptionGroups}
              brothers={brothers}
              scopeLabel="este programa"
              inheritedScopes={folderScopes}
              currentOverrides={activeSchedule.exemptionGroupOverrides}
              defaultExpandedCards={false}
              onToggleScopeOverride={(groupId, nextVal) => {
                const nextOverrides = {
                  ...(activeSchedule.exemptionGroupOverrides ?? {}),
                };
                if (nextVal === undefined) delete nextOverrides[groupId];
                else nextOverrides[groupId] = nextVal;
                applyDocPolicyUpdate(
                  { ...activeSchedule, exemptionGroupOverrides: nextOverrides },
                  true,
                );
              }}
              onCreateGroup={onCreateExemptionGroup}
              onDeleteGroup={onDeleteExemptionGroup}
              onAddMember={onAddExemptionMember}
              onRemoveMember={onRemoveExemptionMember}
              onToggleCanRead={onToggleCanReadBrother}
              onToggleExcludeBrother={onToggleExcludeBrother}
            />
          </div>
        )}
      </aside>

      {/* Right Main Document Viewport */}
      <div className="xl:col-span-8 space-y-4">
        {!activeSchedule ? (
          <div className="bg-white border border-slate-200 rounded-lg p-10 text-center space-y-3">
            <h2 className="font-serif text-xl font-semibold text-slate-900">
              No hay ningún programa seleccionado
            </h2>
            <p className="text-xs text-slate-500">
              Crea un nuevo programa dentro de esta carpeta para comenzar.
            </p>
          </div>
        ) : (
          <>
            {/* Sub-tabs inside this document (General + 1 tab per day + custom tabs) */}
            <div className="no-print bg-white border border-slate-200 rounded-lg p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800">
                  Pestañas de publicación dentro de este documento
                </span>
                <div className="flex items-center gap-2 shrink-0">
                  {hiddenDaySet.size > 0 && (
                    <button
                      type="button"
                      onClick={handleRestoreAllDayTabs}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Restaurar días ({hiddenDaySet.size})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setCreatingDocTab((v) => !v);
                      if (!newDayGroupId && activeSchedule.groups[0]) {
                        setNewDayGroupId(activeSchedule.groups[0].id);
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Generar pestaña
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setActiveDocTabId('general')}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                    effectiveDocTabId === 'general'
                      ? 'bg-indigo-700 text-white border-indigo-700'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  General ({activeSchedule.days.length} días)
                </button>

                {dayTabs.map((day) => {
                  const tabId = `day:${day.isoDate}`;
                  const isActive = effectiveDocTabId === tabId;
                  return (
                    <div
                      key={tabId}
                      className={`group inline-flex items-center rounded-md border transition-colors shrink-0 ${
                        isActive
                          ? 'bg-indigo-700 text-white border-indigo-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveDocTabId(tabId);
                          setFocusedDayIso(day.isoDate);
                        }}
                        className="pl-2.5 pr-1.5 py-1.5 text-xs font-medium whitespace-nowrap tabular-nums"
                        title={formatSingleDaySubtitle(day)}
                      >
                        {formatDayTabShortLabel(day)}
                        {day.feastLabel ? ' ★' : ''}
                      </button>
                      <button
                        type="button"
                        aria-label={`Eliminar pestaña ${formatDayTabShortLabel(day)}`}
                        onClick={() => handleHideDayTab(day.isoDate)}
                        className={`pr-1.5 pl-0.5 py-1.5 text-xs transition-opacity ${
                          isActive
                            ? 'text-indigo-200 hover:text-white'
                            : 'text-slate-400 hover:text-rose-600'
                        }`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}

                {customTabs.map((ct) => {
                  const tabId = `custom:${ct.id}`;
                  const isActive = effectiveDocTabId === tabId;
                  return (
                    <div
                      key={tabId}
                      className={`inline-flex items-center rounded-md border transition-colors shrink-0 ${
                        isActive
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-amber-50/70 text-slate-800 border-amber-200 hover:bg-amber-100/70'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setActiveDocTabId(tabId);
                          if (ct.dayIsos[0]) setFocusedDayIso(ct.dayIsos[0]);
                        }}
                        className="pl-2.5 pr-1.5 py-1.5 text-xs font-medium whitespace-nowrap"
                      >
                        {ct.label}
                      </button>
                      <button
                        type="button"
                        aria-label={`Eliminar pestaña ${ct.label}`}
                        onClick={() => handleDeleteCustomTab(ct.id)}
                        className={`pr-1.5 pl-0.5 py-1.5 text-xs ${
                          isActive
                            ? 'text-slate-300 hover:text-white'
                            : 'text-slate-400 hover:text-rose-600'
                        }`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  );
                })}
              </div>

              {creatingDocTab && (
                <form
                  onSubmit={handleCreateDocTabSubmit}
                  className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2.5"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setNewTabMode('existing')}
                      className={`px-2.5 py-1 text-xs font-medium rounded border ${
                        newTabMode === 'existing'
                          ? 'bg-white border-indigo-600 text-indigo-800'
                          : 'bg-transparent border-slate-200 text-slate-600'
                      }`}
                    >
                      Agrupar días existentes
                    </button>
                    <button
                      type="button"
                      onClick={() => setNewTabMode('new_day')}
                      className={`px-2.5 py-1 text-xs font-medium rounded border ${
                        newTabMode === 'new_day'
                          ? 'bg-white border-indigo-600 text-indigo-800'
                          : 'bg-transparent border-slate-200 text-slate-600'
                      }`}
                    >
                      Añadir fecha / solemnidad nueva
                    </button>
                  </div>

                  {newTabMode === 'existing' ? (
                    <div className="space-y-2">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          required
                          value={newTabLabel}
                          onChange={(e) => setNewTabLabel(e.target.value)}
                          placeholder="Nombre de la pestaña (ej. Nochebuena, Octava...)"
                          maxLength={45}
                          className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                        />
                        <input
                          type="text"
                          value={newTabSubtitle}
                          onChange={(e) => setNewTabSubtitle(e.target.value)}
                          placeholder="Subtítulo opcional al imprimir"
                          maxLength={80}
                          className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                        />
                      </div>
                      <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                        {activeSchedule.days.map((d) => {
                          const checked = newTabDayIsos.includes(d.isoDate);
                          return (
                            <label
                              key={`pick-${d.isoDate}`}
                              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] rounded border cursor-pointer select-none tabular-nums ${
                                checked
                                  ? 'bg-indigo-50 border-indigo-400 text-indigo-900 font-medium'
                                  : 'bg-white border-slate-200 text-slate-700'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setNewTabDayIsos((prev) =>
                                    prev.includes(d.isoDate)
                                      ? prev.filter((x) => x !== d.isoDate)
                                      : [...prev, d.isoDate],
                                  )
                                }
                                className="rounded border-slate-300 text-indigo-700"
                              />
                              {formatDayTabShortLabel(d)}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-0.5">
                          Fecha
                        </label>
                        <input
                          type="date"
                          required
                          value={newDayIso}
                          onChange={(e) => setNewDayIso(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded px-2 py-1.5 text-xs font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-slate-600 mb-0.5">
                          Grupo de acólitos
                        </label>
                        <select
                          aria-label="Grupo para nueva fecha"
                          value={newDayGroupId || activeSchedule.groups[0]?.id || ''}
                          onChange={(e) => setNewDayGroupId(e.target.value)}
                          className="w-full bg-white border border-slate-200 rounded px-2 py-1.5 text-xs"
                        >
                          {activeSchedule.groups.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="text"
                        value={newDayFeast}
                        onChange={(e) => setNewDayFeast(e.target.value)}
                        placeholder="Fiesta / Solemnidad (opcional)"
                        className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                      />
                      <input
                        type="text"
                        value={newTabLabel}
                        onChange={(e) => setNewTabLabel(e.target.value)}
                        placeholder="Etiqueta de pestaña (opcional)"
                        className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setCreatingDocTab(false)}
                      className="px-2.5 py-1 text-xs text-slate-600 hover:text-slate-900"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 text-xs font-medium text-white bg-indigo-700 rounded hover:bg-indigo-800"
                    >
                      Crear pestaña
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Top Controls (no-print) */}
            <div className="no-print bg-white border border-slate-200 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {effectiveDocTabId === 'general' && hasChristmasOctaveWindow && (
                  <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                    <button
                      type="button"
                      onClick={() => setRangeFilter('all')}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        rangeFilter === 'all'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Todo Navidad (21 Dic – 5 Ene)
                    </button>
                    <button
                      type="button"
                      onClick={() => setRangeFilter('octave')}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        rangeFilter === 'octave'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Vista Octava (26 Dic – 5 Ene)
                    </button>
                  </div>
                )}

                {!isSingleDayView && (
                  <label className="inline-flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer select-none px-2">
                    <input
                      type="checkbox"
                      checked={showDailyMatrix}
                      onChange={(e) => setShowDailyMatrix(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
                    />
                    Tabla diaria completa
                  </label>
                )}

                {isSingleDayView && focusedDay && (
                  <span className="text-xs font-medium text-indigo-800">
                    Publicando día individual: {focusedDay.weekdayLabel} {focusedDay.dayNumber}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyTsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  {copiedTsv ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedTsv ? 'Copiado' : 'Copiar TSV'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadSpecialMassXlsx(
                      activeSchedule,
                      brothers,
                      visibleDays,
                      focusedDay,
                      currentExportOptions,
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-indigo-700 text-white hover:bg-indigo-800 whitespace-nowrap shrink-0"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Excel (.xlsx)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadSpecialMassCsv(
                      activeSchedule,
                      brothers,
                      visibleDays,
                      focusedDay,
                      currentExportOptions,
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  CSV
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Imprimir / PDF
                </button>
              </div>
            </div>

            {/* Printable Christmas / Special Liturgy Sheet */}
            <div
              className="print-sheet bg-white text-black border border-slate-200 rounded-sm px-6 py-8 md:px-10 md:py-10 overflow-x-auto"
              style={{ fontFamily: '"Sorts Mill Goudy", Georgia, serif' }}
            >
              <div className="min-w-[680px] max-w-[860px] mx-auto space-y-5">
                {/* Header matching Christmas_octave_47af1239.pdf */}
                <div className="text-center space-y-1 leading-tight">
                  <p className="text-[13px] font-bold tracking-normal">Thy Kingdom Come!</p>
                  <input
                    type="text"
                    aria-label="Special Liturgy Sheet Title"
                    value={activeSchedule.title}
                    onChange={(e) =>
                      onSaveSchedule({
                        ...activeSchedule,
                        title: e.target.value,
                        updatedAtIso: new Date().toISOString(),
                      })
                    }
                    className={`print:hidden w-full text-center text-[25px] md:text-[28px] font-normal tracking-wide uppercase bg-transparent border border-transparent hover:border-slate-200 focus:border-slate-400 focus:outline-none ${
                      ACCENT_TITLE_COLORS[activeSchedule.accentColor]
                    }`}
                  />
                  <h2
                    className={`hidden print:block w-full text-center text-[27px] font-normal tracking-wide uppercase ${
                      ACCENT_TITLE_COLORS[activeSchedule.accentColor]
                    }`}
                  >
                    {activeSchedule.title}
                  </h2>
                  {/* Ornamental Divider Flourish */}
                  <div className="flex justify-center pt-0.5 pb-1" aria-hidden="true">
                    <svg
                      width="360"
                      height="18"
                      viewBox="0 0 360 18"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="max-w-full"
                    >
                      <path
                        d="M12 9H155M205 9H348"
                        stroke={ACCENT_STROKE_COLORS[activeSchedule.accentColor]}
                        strokeWidth="0.9"
                        strokeOpacity="0.65"
                      />
                      <path
                        d="M162 9C168 4 174 4 180 9C186 14 192 14 198 9M180 3V15"
                        stroke="#111827"
                        strokeWidth="1.2"
                        strokeLinecap="round"
                      />
                      <circle
                        cx="180"
                        cy="9"
                        r="2.2"
                        fill={ACCENT_STROKE_COLORS[activeSchedule.accentColor]}
                      />
                    </svg>
                  </div>
                  {effectiveDocTabId === 'general' ? (
                    <>
                      <input
                        type="text"
                        aria-label="Special Liturgy Subtitle"
                        value={activeSchedule.subtitle}
                        onChange={(e) =>
                          onSaveSchedule({
                            ...activeSchedule,
                            subtitle: e.target.value,
                            updatedAtIso: new Date().toISOString(),
                          })
                        }
                        className="print:hidden w-full text-center text-[15px] italic text-slate-700 bg-transparent border border-transparent hover:border-slate-200 focus:border-slate-400 focus:outline-none"
                      />
                      <p className="hidden print:block w-full text-center text-[15px] italic text-slate-700">
                        {activeSchedule.subtitle}
                      </p>
                    </>
                  ) : (
                    <p className="w-full text-center text-[15px] italic text-slate-700">
                      {displayedSubtitle}
                    </p>
                  )}
                </div>

                {/* Main 2-Column Layout matching Christmas_octave_47af1239.pdf */}
                <div className="grid grid-cols-12 gap-8 pt-3 items-start">
                  {/* Left Column: Homily, Altar Servers (Community), Gifts */}
                  <div className="col-span-5 space-y-6">
                    {/* Homily */}
                    <div
                      className={`space-y-1 text-[16px] ${
                        isSingleDayView && displayedHomilies.length === 0
                          ? 'print:hidden'
                          : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 pb-1">
                        <span className="text-[19px] font-bold underline underline-offset-4 decoration-[1.25px]">
                          Homily
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onSaveSchedule({
                              ...activeSchedule,
                              homilies: [
                                ...activeSchedule.homilies,
                                {
                                  id: `xmas-hom-${Date.now()}`,
                                  date:
                                    focusedDay?.isoDate ?? activeSchedule.startDate,
                                  priest: 'T.B.D.',
                                },
                              ],
                              updatedAtIso: new Date().toISOString(),
                            })
                          }
                          className="no-print inline-flex items-center gap-1 text-[11px] font-sans font-medium text-indigo-700 hover:underline"
                        >
                          <CalendarPlus className="w-3 h-3" />
                          Añadir
                        </button>
                      </div>

                      {displayedHomilies.length === 0 ? (
                        <div className="print:hidden text-[14px] italic text-slate-400">
                          {isSingleDayView
                            ? 'Sin homilía este día'
                            : 'Sin homilías programadas'}
                        </div>
                      ) : (
                        displayedHomilies.map((h) => (
                          <div
                            key={h.id}
                            className="group flex items-center justify-between gap-2 text-[15px]"
                          >
                            <label className="relative cursor-pointer font-bold tabular-nums shrink-0">
                              <span className="hover:underline">
                                {formatHomilyDateLabel(h.date)}
                              </span>
                              <input
                                type="date"
                                value={h.date}
                                min={activeSchedule.startDate}
                                max={activeSchedule.endDate}
                                onChange={(e) => {
                                  if (!e.target.value) return;
                                  onSaveSchedule({
                                    ...activeSchedule,
                                    homilies: activeSchedule.homilies.map((item) =>
                                      item.id === h.id
                                        ? { ...item, date: e.target.value }
                                        : item,
                                    ),
                                    updatedAtIso: new Date().toISOString(),
                                  });
                                }}
                                className="no-print absolute inset-0 opacity-0 cursor-pointer"
                              />
                            </label>
                            <div className="flex items-center gap-1 flex-1 min-w-0">
                              <select
                                aria-label={`Homily priest ${h.date}`}
                                value={h.priest}
                                onChange={(e) =>
                                  onSaveSchedule({
                                    ...activeSchedule,
                                    homilies: activeSchedule.homilies.map((item) =>
                                      item.id === h.id
                                        ? { ...item, priest: e.target.value }
                                        : item,
                                    ),
                                    updatedAtIso: new Date().toISOString(),
                                  })
                                }
                                className="print:hidden w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-1 py-0.5 text-[15px] text-black focus:outline-none appearance-none cursor-pointer"
                              >
                                <option value="T.B.D.">T.B.D.</option>
                                {h.priest &&
                                  h.priest !== 'T.B.D.' &&
                                  !eligibleHomilyPriests.some(
                                    (p) => p.name === h.priest,
                                  ) && <option value={h.priest}>{h.priest}</option>}
                                {eligibleHomilyPriests.map((p) => (
                                  <option key={p.id} value={p.name}>
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                              <span className="hidden print:inline-block w-full px-1 py-0.5 text-[15px] text-black">
                                {h.priest}
                              </span>
                              <button
                                type="button"
                                aria-label="Eliminar homilía"
                                onClick={() =>
                                  onSaveSchedule({
                                    ...activeSchedule,
                                    homilies: activeSchedule.homilies.filter(
                                      (item) => item.id !== h.id,
                                    ),
                                    updatedAtIso: new Date().toISOString(),
                                  })
                                }
                                className="no-print opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-600 font-sans text-xs px-1"
                              >
                                ×
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Altar Servers -> Community (synced to focused day & group) */}
                    {focusedDay && (
                      <div className="space-y-3 text-[16px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[19px] font-bold underline underline-offset-4 decoration-[1.25px]">
                            Altar Servers
                          </span>
                          <span className="no-print text-[11px] font-sans text-indigo-800 font-medium">
                            {focusedDay.weekdayLabel} {focusedDay.dayNumber} ·{' '}
                            {focusedGroup?.label ?? ''}
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="text-[18px] font-bold pb-0.5 underline underline-offset-4 decoration-[1.25px]">
                            Community
                          </div>

                          {/* Cross-Bearer */}
                          <div className="grid grid-cols-12 items-center">
                            <span className="col-span-5 font-bold">Cross-Bearer</span>
                            <div className="col-span-7">
                              <select
                                aria-label="Cross-Bearer"
                                value={focusedDay.crossBearer}
                                onChange={(e) =>
                                  handleAssignDayRole(
                                    focusedDay,
                                    'crossBearer',
                                    e.target.value,
                                  )
                                }
                                className="print:hidden w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-1 py-0.5 text-[15px] text-black focus:outline-none appearance-none cursor-pointer"
                              >
                                <option value=""> </option>
                                {getEligibleOptionsForDay(
                                  activeSchedule,
                                  focusedDay,
                                  'crossBearer',
                                  focusedDay.crossBearer,
                                ).map((opt) => (
                                  <option key={opt.brother.id} value={opt.brother.name}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <span className="hidden print:inline-block w-full px-1 py-0.5 text-[15px] text-black">
                                {focusedDay.crossBearer.trim()
                                  ? formatSheetName(
                                      resolveCanonicalBrotherName(
                                        focusedDay.crossBearer,
                                        brothers,
                                      ) ?? focusedDay.crossBearer,
                                    )
                                  : ''}
                              </span>
                            </div>
                          </div>

                          {/* Altar Server 1 & 2 from the day's Group */}
                          <div className="grid grid-cols-12 items-center">
                            <span className="col-span-5 font-bold">Altar Server</span>
                            <span className="col-span-7 px-1 py-0.5 text-[15px]">
                              {focusedGroup?.acolytes[0]
                                ? formatSheetName(
                                    resolveCanonicalBrotherName(
                                      focusedGroup.acolytes[0],
                                      brothers,
                                    ) ?? focusedGroup.acolytes[0],
                                  )
                                : '—'}
                            </span>
                          </div>
                          <div className="grid grid-cols-12 items-center">
                            <span className="col-span-5 font-bold">Altar Server</span>
                            <span className="col-span-7 px-1 py-0.5 text-[15px]">
                              {focusedGroup?.acolytes[1]
                                ? formatSheetName(
                                    resolveCanonicalBrotherName(
                                      focusedGroup.acolytes[1],
                                      brothers,
                                    ) ?? focusedGroup.acolytes[1],
                                  )
                                : '—'}
                            </span>
                          </div>

                          {/* Thurifer */}
                          <div className="grid grid-cols-12 items-center">
                            <span className="col-span-5 font-bold">Thurifer</span>
                            <div className="col-span-7">
                              <select
                                aria-label="Thurifer"
                                value={focusedDay.thurifer}
                                onChange={(e) =>
                                  handleAssignDayRole(
                                    focusedDay,
                                    'thurifer',
                                    e.target.value,
                                  )
                                }
                                className="print:hidden w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-1 py-0.5 text-[15px] text-black focus:outline-none appearance-none cursor-pointer"
                              >
                                <option value=""> </option>
                                {getEligibleOptionsForDay(
                                  activeSchedule,
                                  focusedDay,
                                  'thurifer',
                                  focusedDay.thurifer,
                                ).map((opt) => (
                                  <option key={opt.brother.id} value={opt.brother.name}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <span className="hidden print:inline-block w-full px-1 py-0.5 text-[15px] text-black">
                                {focusedDay.thurifer.trim()
                                  ? formatSheetName(
                                      resolveCanonicalBrotherName(
                                        focusedDay.thurifer,
                                        brothers,
                                      ) ?? focusedDay.thurifer,
                                    )
                                  : ''}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Gifts (2 slots, mixed Humanists & Novices allowed) */}
                        <div className="pt-2 space-y-0.5">
                          <div className="grid grid-cols-12 items-center">
                            <span className="col-span-5 font-bold text-[18px]">
                              <span className="underline underline-offset-4 decoration-[1.25px]">
                                Gifts
                              </span>
                            </span>
                            <div className="col-span-7">
                              <select
                                aria-label="Gifts 1"
                                value={focusedDay.gifts[0]}
                                onChange={(e) =>
                                  handleAssignDayRole(focusedDay, 'gift0', e.target.value)
                                }
                                className="print:hidden w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-1 py-0.5 text-[15px] text-black focus:outline-none appearance-none cursor-pointer"
                              >
                                <option value=""> </option>
                                {getEligibleOptionsForDay(
                                  activeSchedule,
                                  focusedDay,
                                  'gift0',
                                  focusedDay.gifts[0],
                                ).map((opt) => (
                                  <option key={opt.brother.id} value={opt.brother.name}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <span className="hidden print:inline-block w-full px-1 py-0.5 text-[15px] text-black">
                                {focusedDay.gifts[0]?.trim()
                                  ? formatSheetName(
                                      resolveCanonicalBrotherName(
                                        focusedDay.gifts[0],
                                        brothers,
                                      ) ?? focusedDay.gifts[0],
                                    )
                                  : ''}
                              </span>
                            </div>
                          </div>
                          <div className="grid grid-cols-12 items-center">
                            <span className="col-span-5" />
                            <div className="col-span-7">
                              <select
                                aria-label="Gifts 2"
                                value={focusedDay.gifts[1]}
                                onChange={(e) =>
                                  handleAssignDayRole(focusedDay, 'gift1', e.target.value)
                                }
                                className="print:hidden w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-1 py-0.5 text-[15px] text-black focus:outline-none appearance-none cursor-pointer"
                              >
                                <option value=""> </option>
                                {getEligibleOptionsForDay(
                                  activeSchedule,
                                  focusedDay,
                                  'gift1',
                                  focusedDay.gifts[1],
                                ).map((opt) => (
                                  <option key={opt.brother.id} value={opt.brother.name}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <span className="hidden print:inline-block w-full px-1 py-0.5 text-[15px] text-black">
                                {focusedDay.gifts[1]?.trim()
                                  ? formatSheetName(
                                      resolveCanonicalBrotherName(
                                        focusedDay.gifts[1],
                                        brothers,
                                      ) ?? focusedDay.gifts[1],
                                    )
                                  : ''}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Right Column: Readers (mixed Humanists & Novices allowed) */}
                  <div className="col-span-7 space-y-2">
                    <div className="text-left text-[19px] font-bold pb-1 underline underline-offset-4 decoration-[1.25px]">
                      Readers
                    </div>

                    <div className="space-y-1 text-[15px]">
                      {visibleDays.map((day) => {
                        const isFocused = focusedDay?.isoDate === day.isoDate;
                        const markerIdx = getDayIndexForMarker(day.weekdayLabel);
                        const opts1 = getEligibleOptionsForDay(
                          activeSchedule,
                          day,
                          'reader1',
                          day.reader1,
                          markerIdx,
                        );
                        const opts2 =
                          day.reader2 !== undefined
                            ? getEligibleOptionsForDay(
                                activeSchedule,
                                day,
                                'reader2',
                                day.reader2,
                              )
                            : [];

                        return (
                          <div
                            key={day.isoDate}
                            onClick={() => setFocusedDayIso(day.isoDate)}
                            className={`rounded px-1.5 py-0.5 transition-colors cursor-pointer ${
                              isFocused ? 'bg-slate-100/80 print:bg-transparent' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex items-start gap-2">
                              <span className="w-[82px] shrink-0 font-bold leading-snug">
                                {day.weekdayLabel}
                              </span>
                              <span className="w-[24px] shrink-0 font-bold text-center tabular-nums leading-snug">
                                {day.dayNumber}
                              </span>
                              <div className="flex-1 min-w-0 space-y-0.5">
                                {day.feastLabel && (
                                  <div className="italic font-bold leading-tight text-[14px]">
                                    <span className="border-b border-dotted border-slate-500">
                                      {day.feastLabel}
                                    </span>
                                    {day.feastSubLabel && (
                                      <div className="pt-0.5">{day.feastSubLabel}</div>
                                    )}
                                  </div>
                                )}
                                <div className="flex items-center gap-1.5">
                                  <select
                                    aria-label={`Reader ${day.weekdayLabel} ${day.dayNumber}`}
                                    value={day.reader1}
                                    onChange={(e) =>
                                      handleAssignDayRole(day, 'reader1', e.target.value)
                                    }
                                    className="print:hidden flex-1 min-w-0 bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-1 py-0.5 text-[15px] text-black focus:outline-none appearance-none cursor-pointer"
                                  >
                                    <option value=""> </option>
                                    {opts1.map((opt) => (
                                      <option
                                        key={opt.brother.id}
                                        value={opt.brother.name}
                                      >
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                  <span className="hidden print:inline-block flex-1 min-w-0 px-1 py-0.5 text-[15px] text-black">
                                    {day.reader1.trim()
                                      ? formatReaderDisplayLabel(
                                          formatSheetName(
                                            resolveCanonicalBrotherName(
                                              day.reader1,
                                              brothers,
                                            ) ?? day.reader1,
                                          ),
                                          markerIdx,
                                        )
                                      : ''}
                                  </span>
                                  <select
                                    aria-label={`Grupo ${day.weekdayLabel} ${day.dayNumber}`}
                                    value={day.groupId}
                                    onChange={(e) =>
                                      handleDayGroupChange(day.isoDate, e.target.value)
                                    }
                                    className="no-print w-[108px] shrink-0 bg-white border border-slate-200 rounded px-1.5 py-0.5 font-sans text-[11px] text-slate-700 focus:outline-none focus:border-indigo-600"
                                  >
                                    {activeSchedule.groups.map((g) => (
                                      <option key={g.id} value={g.id}>
                                        {g.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                {day.reader2 !== undefined && (
                                  <>
                                    <select
                                      aria-label={`Reader 2 ${day.weekdayLabel} ${day.dayNumber}`}
                                      value={day.reader2}
                                      onChange={(e) =>
                                        handleAssignDayRole(day, 'reader2', e.target.value)
                                      }
                                      className="print:hidden w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-1 py-0.5 text-[15px] text-black focus:outline-none appearance-none cursor-pointer"
                                    >
                                      <option value=""> </option>
                                      {opts2.map((opt) => (
                                        <option
                                          key={opt.brother.id}
                                          value={opt.brother.name}
                                        >
                                          {opt.label}
                                        </option>
                                      ))}
                                    </select>
                                    <span className="hidden print:inline-block w-full px-1 py-0.5 text-[15px] text-black">
                                      {day.reader2.trim()
                                        ? formatSheetName(
                                            resolveCanonicalBrotherName(
                                              day.reader2,
                                              brothers,
                                            ) ?? day.reader2,
                                          )
                                        : ''}
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Daily Group Matrix (Acolytes, Readers, Gifts, Cross/Thurifer per day — zero Oratories) */}
                {!isSingleDayView && showDailyMatrix && (
                  <div className="pt-4 border-t border-slate-200 space-y-2">
                    <div className="text-[15px] font-bold text-center underline underline-offset-4 decoration-[1px]">
                      Daily Assignments by Group (Acolytes, Readers &amp; Gifts)
                    </div>
                    <table className="w-full border-collapse text-[12.5px] leading-snug">
                      <thead>
                        <tr className="border-b border-slate-300 text-left font-bold">
                          <th className="py-1.5 pr-2">Day</th>
                          <th className="py-1.5 px-2">Group</th>
                          <th className="py-1.5 px-2">Acolytes (2)</th>
                          <th className="py-1.5 px-2">Gifts (2)</th>
                          <th className="py-1.5 pl-2">Cross-Bearer &amp; Thurifer</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200/70">
                        {visibleDays.map((day) => {
                          const grp = groupById.get(day.groupId);
                          const fmtDayBro = (raw: string) =>
                            raw.trim()
                              ? formatSheetName(
                                  resolveCanonicalBrotherName(raw, brothers) ?? raw,
                                )
                              : '';
                          const g0Opts = getEligibleOptionsForDay(
                            activeSchedule,
                            day,
                            'gift0',
                            day.gifts[0],
                          );
                          const g1Opts = getEligibleOptionsForDay(
                            activeSchedule,
                            day,
                            'gift1',
                            day.gifts[1],
                          );
                          const cbOpts = getEligibleOptionsForDay(
                            activeSchedule,
                            day,
                            'crossBearer',
                            day.crossBearer,
                          );
                          const thOpts = getEligibleOptionsForDay(
                            activeSchedule,
                            day,
                            'thurifer',
                            day.thurifer,
                          );

                          return (
                            <tr
                              key={`mat-${day.isoDate}`}
                              onClick={() => setFocusedDayIso(day.isoDate)}
                              className={
                                focusedDay?.isoDate === day.isoDate
                                  ? 'bg-slate-100/70 print:bg-transparent'
                                  : ''
                              }
                            >
                              <td className="py-1 pr-2 font-bold whitespace-nowrap tabular-nums">
                                {day.weekdayLabel.slice(0, 3)} {day.dayNumber}
                                {day.feastLabel ? (
                                  <div className="text-[11px] font-normal italic text-slate-600 max-w-[115px] truncate">
                                    {day.feastLabel}
                                  </div>
                                ) : null}
                              </td>
                              <td className="py-1 px-2 whitespace-nowrap font-bold">
                                {grp?.label ?? '—'}
                              </td>
                              <td className="py-1 px-2">
                                {grp?.acolytes
                                  .filter(Boolean)
                                  .map((a) =>
                                    formatSheetName(
                                      resolveCanonicalBrotherName(a, brothers) ?? a,
                                    ),
                                  )
                                  .join(' · ') || '—'}
                              </td>
                              <td className="py-1 px-2">
                                <div className="print:hidden space-y-0.5">
                                  <select
                                    aria-label={`Gifts 1 ${day.isoDate}`}
                                    value={day.gifts[0]}
                                    onChange={(e) =>
                                      handleAssignDayRole(day, 'gift0', e.target.value)
                                    }
                                    className="w-full bg-transparent border border-transparent hover:border-slate-300 px-0.5 text-[12.5px] focus:outline-none appearance-none cursor-pointer"
                                  >
                                    <option value="">—</option>
                                    {g0Opts.map((opt) => (
                                      <option
                                        key={opt.brother.id}
                                        value={opt.brother.name}
                                      >
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                  <select
                                    aria-label={`Gifts 2 ${day.isoDate}`}
                                    value={day.gifts[1]}
                                    onChange={(e) =>
                                      handleAssignDayRole(day, 'gift1', e.target.value)
                                    }
                                    className="w-full bg-transparent border border-transparent hover:border-slate-300 px-0.5 text-[12.5px] focus:outline-none appearance-none cursor-pointer"
                                  >
                                    <option value="">—</option>
                                    {g1Opts.map((opt) => (
                                      <option
                                        key={opt.brother.id}
                                        value={opt.brother.name}
                                      >
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="hidden print:block space-y-0.5 text-[12.5px]">
                                  <div>{fmtDayBro(day.gifts[0])}</div>
                                  <div>{fmtDayBro(day.gifts[1])}</div>
                                </div>
                              </td>
                              <td className="py-1 pl-2">
                                <div className="print:hidden space-y-0.5">
                                  <select
                                    aria-label={`Cross-Bearer ${day.isoDate}`}
                                    value={day.crossBearer}
                                    onChange={(e) =>
                                      handleAssignDayRole(
                                        day,
                                        'crossBearer',
                                        e.target.value,
                                      )
                                    }
                                    className="w-full bg-transparent border border-transparent hover:border-slate-300 px-0.5 text-[12.5px] focus:outline-none appearance-none cursor-pointer"
                                  >
                                    <option value="">Cross: —</option>
                                    {cbOpts.map((opt) => (
                                      <option
                                        key={opt.brother.id}
                                        value={opt.brother.name}
                                      >
                                        CB: {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                  <select
                                    aria-label={`Thurifer ${day.isoDate}`}
                                    value={day.thurifer}
                                    onChange={(e) =>
                                      handleAssignDayRole(
                                        day,
                                        'thurifer',
                                        e.target.value,
                                      )
                                    }
                                    className="w-full bg-transparent border border-transparent hover:border-slate-300 px-0.5 text-[12.5px] focus:outline-none appearance-none cursor-pointer"
                                  >
                                    <option value="">Thur: —</option>
                                    {thOpts.map((opt) => (
                                      <option
                                        key={opt.brother.id}
                                        value={opt.brother.name}
                                      >
                                        Th: {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div className="hidden print:block space-y-0.5 text-[12.5px]">
                                  {day.crossBearer.trim() && (
                                    <div>CB: {fmtDayBro(day.crossBearer)}</div>
                                  )}
                                  {day.thurifer.trim() && (
                                    <div>Th: {fmtDayBro(day.thurifer)}</div>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Notes & Closing matching PDF */}
                <div className="pt-4 space-y-2 text-center">
                  <div className="text-[19px] font-bold">Notes</div>
                  <textarea
                    aria-label="Special Mass Notes"
                    rows={Math.max(3, activeSchedule.notes.split('\n').length + 1)}
                    value={activeSchedule.notes}
                    onChange={(e) =>
                      onSaveSchedule({
                        ...activeSchedule,
                        notes: e.target.value,
                        updatedAtIso: new Date().toISOString(),
                      })
                    }
                    className="print:hidden w-full text-center text-[16px] leading-relaxed text-black bg-transparent border border-transparent hover:border-slate-200 focus:border-slate-400 focus:outline-none resize-none"
                  />
                  <div className="hidden print:block w-full text-center text-[16px] leading-relaxed text-black whitespace-pre-wrap">
                    {activeSchedule.notes}
                  </div>
                  <p className="text-[14px] font-bold pt-1">
                    Through the Kingdom of Christ to the Glory of God!
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
