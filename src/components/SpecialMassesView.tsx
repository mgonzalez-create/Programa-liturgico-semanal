import {
  AlertTriangle,
  ArrowLeft,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  FileSpreadsheet,
  Folder,
  FolderOpen,
  FolderPlus,
  History,
  Lock,
  Palette,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { ReactNode, useMemo, useState } from 'react';
import {
  Brother,
  DesignElementTarget,
  DesignVersionEntry,
  ExemptionGroup,
  LiturgicalRule,
  Priest,
  SheetColumnRatio,
  SheetTextAlign,
  SpecialLeftSectionKey,
  SpecialMassDay,
  SpecialMassDesignConfig,
  SpecialMassDesignPreset,
  SpecialMassFolder,
  SpecialMassGroup,
  SpecialMassSchedule,
  SpecialMassSubTab,
} from '../types/liturgy';
import {
  resolveEffectiveBrothers,
  resolveEffectiveRules,
  RuleAndExemptionScope,
} from '../utils/exemptionAndRuleUtils';
import { EXTRA_UI_STRINGS, SHEET_EXPORT_STRINGS } from '../i18n/extraStrings';
import { useI18n } from '../i18n/I18nContext';
import {
  formatHomilyDateLabel,
  parseIsoDate,
  translateWeekdayLabel,
} from '../utils/liturgicalCalendar';
import { formatSheetName } from '../utils/schedulerEngine';
import { normalizeLiturgyName, resolveCanonicalBrotherName } from '../utils/serviceStats';
import {
  areDesignsEqual,
  cloneDesignConfig,
  createDefaultDesignConfig,
  DEFAULT_SPECIAL_LEFT_ORDER,
  getFontCssStack,
  pushDesignHistorySnapshot,
  resolveScheduleDesign,
} from '../utils/specialMassDesign';
import {
  applySpecialFieldValue,
  buildSpecialMassDaysRange,
  createDefaultSpecialMassGroups,
  findSpecialBrotherUsages,
  findSpecialGroupAcolyteConflict,
  findSpecialMassDayConflict,
  formatSpecialFieldLabel,
  generateSpecialMassSchedule,
  getHumanistGroupSize,
  getSpecialExcludedNormSet,
  getSpecialFieldReplacementOptions,
  inferSpecialGroupCohort,
  reconcileSpecialMassDayOnGroupChange,
  reconcileSpecialMassOnGroupAcolyteChange,
  reconcileSpecialMassWithPolicy,
  repairSpecialMassSchedule,
  resolveSpecialConflictAuto,
  SpecialConflictField,
  SpecialDayRoleTarget,
  SpecialUsageSlot,
  validateSpecialMassSchedule,
} from '../utils/specialMassEngine';
import {
  buildSpecialMassMatrix,
  downloadSpecialMassCsv,
  downloadSpecialMassXlsx,
  matrixToTsv,
  SpecialMassExportOptions,
} from '../utils/spreadsheetExport';
import { ConflictResolutionModal } from './ConflictResolutionModal';
import { ExemptionGroupsPanel } from './ExemptionGroupsPanel';
import { formatReaderDisplayLabel } from './ScheduleSheet';
import { ScopedRulesPanel } from './ScopedRulesPanel';
import {
  SpecialMassContextToolbar,
  SpecialMassThemesSidebar,
} from './SpecialMassDesignEditor';
import { SpecialMassHistoryPanel } from './SpecialMassHistoryPanel';
import { SpecialMassUploadModal } from './SpecialMassUploadModal';

interface SpecialMassesViewProps {
  folders: SpecialMassFolder[];
  schedules: SpecialMassSchedule[];
  brothers: Brother[];
  priests: Priest[];
  rules: LiturgicalRule[];
  exemptionGroups: ExemptionGroup[];
  designPresets: SpecialMassDesignPreset[];
  onSaveDesignPreset: (
    name: string,
    description: string | undefined,
    design: SpecialMassDesignConfig,
    source?: SpecialMassDesignPreset['source'],
  ) => string;
  onDeleteDesignPreset: (presetId: string) => void;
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
  isGuestMode?: boolean;
  guestOwnedPresetIds?: string[];
  globalDesign?: SpecialMassDesignConfig;
  globalPresetId?: string;
  globalDesignHistory?: DesignVersionEntry[];
  onGlobalUpdateDesign?: (
    nextDesign: SpecialMassDesignConfig | undefined,
    presetId?: string,
    reason?: string,
  ) => void;
  onGlobalUndoDesign?: () => void;
  onGlobalRestoreDesignVersion?: (versionId: string) => void;
  onGlobalSaveDesignCheckpoint?: (label?: string) => void;
  onGuestUpdateDesign?: (
    scheduleId: string,
    nextDesign: SpecialMassDesignConfig | undefined,
    presetId?: string,
    reason?: string,
  ) => void;
  onGuestUndoDesign?: (scheduleId: string) => void;
  onGuestRestoreDesignVersion?: (scheduleId: string, versionId: string) => void;
  onGuestSaveDesignCheckpoint?: (scheduleId: string, label?: string) => void;
  onNotify?: (message: string) => void;
}

function getDayIndexForMarker(weekdayLabel: string, isoDate?: string): number {
  if (isoDate && /^\d{4}-\d{2}-\d{2}$/.test(isoDate.trim())) {
    const dt = new Date(`${isoDate.trim()}T12:00:00Z`);
    if (!Number.isNaN(dt.getTime())) {
      const dow = dt.getUTCDay(); // 0=Sun..6=Sat -> 0=Mon..6=Sun
      return dow === 0 ? 6 : dow - 1;
    }
  }
  const lower = weekdayLabel.trim().toLowerCase();
  if (lower.startsWith('mon') || lower.startsWith('lun') || lower.startsWith('pon') || lower.startsWith('seg')) return 0;
  if (lower.startsWith('tue') || lower.startsWith('mar') || lower.startsWith('wto') || lower.startsWith('ter')) return 1;
  if (lower.startsWith('wed') || lower.startsWith('mié') || lower.startsWith('mie') || lower.startsWith('śro') || lower.startsWith('qua') || lower.startsWith('mer')) return 2;
  if (lower.startsWith('thu') || lower.startsWith('jue') || lower.startsWith('czw') || lower.startsWith('qui') || lower.startsWith('jeu')) return 3;
  if (lower.startsWith('fri') || lower.startsWith('vie') || lower.startsWith('pią') || lower.startsWith('sex') || lower.startsWith('ven')) return 4;
  if (lower.startsWith('sat') || lower.startsWith('sáb') || lower.startsWith('sab') || lower.startsWith('sob') || lower.startsWith('sam')) return 5;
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
  designPresets,
  onSaveDesignPreset,
  onDeleteDesignPreset,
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
  isGuestMode = false,
  guestOwnedPresetIds,
  globalDesign,
  globalPresetId,
  globalDesignHistory,
  onGlobalUpdateDesign,
  onGlobalUndoDesign,
  onGlobalRestoreDesignVersion,
  onGlobalSaveDesignCheckpoint,
  onGuestUpdateDesign,
  onGuestUndoDesign,
  onGuestRestoreDesignVersion,
  onGuestSaveDesignCheckpoint,
  onNotify,
}: SpecialMassesViewProps) {
  const { language, t, deviceMode } = useI18n();
  const isPhoneMode = deviceMode === 'phone';
  const isTabletMode = deviceMode === 'tablet';
  const isCompactMode = isPhoneMode || isTabletMode;
  const sExp = SHEET_EXPORT_STRINGS[language];
  const vTxt = EXTRA_UI_STRINGS[language].views;
  const tb = EXTRA_UI_STRINGS[language].sheetToolbar;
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

  // Read-only protection matching Weekly Schedule: saved schedules stay protected until "Editar" is clicked.
  // In Guest mode, liturgical data is always read-only, while Guest's personal designs are editable.
  const [unlockedIds, setUnlockedIds] = useState<Set<string>>(() => new Set());
  const isReadOnly = Boolean(
    isGuestMode ||
      (activeSchedule &&
        (activeSchedule.isLocked ?? true) &&
        !unlockedIds.has(activeSchedule.id)),
  );
  // Visual theme/typography state in Special Masses stays shared and directly editable.
  const designReadOnly = false;

  // Root navigation: folder-first directory vs History vs inside a selected folder
  const [rootViewMode, setRootViewMode] = useState<'folders' | 'history' | 'inside_folder'>('folders');

  // Google Docs / Canva contextual editing + right Themes sidebar state
  const [selectedElement, setSelectedElement] = useState<DesignElementTarget>('title');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadModalMode, setUploadModalMode] = useState<'schedule' | 'design'>('schedule');

  // Rule checker override ("Insistir y mantener errores") & Group Add form
  const [allowSpecialOverride, setAllowSpecialOverride] = useState(false);
  const [pendingSpecialConflict, setPendingSpecialConflict] = useState<{
    dayIso: string;
    brotherName: string;
    desiredField: SpecialConflictField;
    usages: SpecialUsageSlot[];
  } | null>(null);
  const [addingGroup, setAddingGroup] = useState(false);
  const [newGroupLabel, setNewGroupLabel] = useState('');
  const [newGroupCohort, setNewGroupCohort] = useState<'humanist' | 'novice'>('humanist');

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
  const [newSchedPresetId, setNewSchedPresetId] = useState<string>(
    designPresets[0]?.id ?? '',
  );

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
  const activeDesign: SpecialMassDesignConfig = useMemo(
    () =>
      cloneDesignConfig(globalDesign) ?? resolveScheduleDesign(activeSchedule),
    [globalDesign, activeSchedule],
  );
  const activePresetId = globalPresetId ?? activeSchedule?.designPresetId;
  const originalBaselineDesign = useMemo(
    () => createDefaultDesignConfig(activeSchedule?.accentColor ?? 'crimson'),
    [activeSchedule?.accentColor],
  );
  const designHistory =
    globalDesignHistory ?? activeSchedule?.designHistory ?? [];
  const hasCustomDesign = Boolean(
    (globalDesign ?? activeSchedule?.design) &&
      !areDesignsEqual(
        globalDesign ?? activeSchedule?.design,
        originalBaselineDesign,
      ),
  );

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
    setRootViewMode('inside_folder');
  };

  const handleUnlockEdit = () => {
    if (!activeSchedule) return;
    if (isGuestMode) {
      onNotify?.('Modo invitado: los horarios están en solo lectura. Puedes editar tus propios diseños.');
      return;
    }
    setUnlockedIds((prev) => new Set(prev).add(activeSchedule.id));
    onNotify?.(`Edición habilitada para "${activeSchedule.title}".`);
  };

  const handleSaveAndLockSchedule = () => {
    if (!activeSchedule || isGuestMode) return;
    onSaveSchedule({
      ...activeSchedule,
      isLocked: true,
      isHistorical: true,
      updatedAtIso: new Date().toISOString(),
    });
    setUnlockedIds((prev) => {
      const next = new Set(prev);
      next.delete(activeSchedule.id);
      return next;
    });
    onNotify?.(`"${activeSchedule.title}" guardado en el historial (solo lectura).`);
  };

  const guardWritable = (): boolean => {
    if (!activeSchedule) return false;
    if (isGuestMode) {
      onNotify?.('Modo invitado (solo lectura). Puedes crear y editar únicamente tus propios diseños.');
      return false;
    }
    if (isReadOnly) {
      onNotify?.('Programa en solo lectura. Pulsa "Editar" para modificar.');
      return false;
    }
    return true;
  };

  const updateScheduleDesign = (
    nextDesign: SpecialMassDesignConfig | undefined,
    presetId?: string,
    reason?: string,
  ) => {
    if (onGlobalUpdateDesign) {
      onGlobalUpdateDesign(nextDesign, presetId, reason);
      return;
    }
    if (!activeSchedule) return;
    if (isGuestMode) {
      onGuestUpdateDesign?.(activeSchedule.id, nextDesign, presetId, reason);
      return;
    }
    if (!guardWritable()) return;
    if (
      areDesignsEqual(activeSchedule.design, nextDesign) &&
      activeSchedule.designPresetId === presetId
    ) {
      return;
    }
    const cleanReason = reason?.trim() || 'Cambio de diseño';
    const coalesceMs =
      cleanReason === 'Edición manual' || cleanReason === 'Edición en barra'
        ? 4000
        : 0;
    const snapshotLabel = activeSchedule.design
      ? `Antes de: ${cleanReason}`
      : 'Plantilla base';
    const nextHistory = pushDesignHistorySnapshot(
      activeSchedule.designHistory,
      activeSchedule.design ?? originalBaselineDesign,
      activeSchedule.designPresetId,
      snapshotLabel,
      coalesceMs,
    );
    onSaveSchedule({
      ...activeSchedule,
      design: cloneDesignConfig(nextDesign),
      designPresetId: presetId,
      designHistory: nextHistory,
      updatedAtIso: new Date().toISOString(),
    });
  };

  const handleResetToOriginalDesign = () => {
    if (onGlobalUpdateDesign) {
      onGlobalUpdateDesign(undefined, undefined, 'Restaurar plantilla base');
      onNotify?.('Diseño base original restaurado para Misas Especiales.');
      return;
    }
    if (!activeSchedule) return;
    if (isGuestMode) {
      onGuestUpdateDesign?.(activeSchedule.id, undefined, undefined, 'Restaurar plantilla base');
      onNotify?.('Diseño de invitado restaurado al original.');
      return;
    }
    if (!guardWritable()) return;
    updateScheduleDesign(undefined, undefined, 'Restaurar plantilla base');
    onNotify?.('Diseño base original restaurado.');
  };

  const handleUndoDesign = () => {
    if (onGlobalUndoDesign) {
      onGlobalUndoDesign();
      return;
    }
    if (!activeSchedule) return;
    if (isGuestMode) {
      onGuestUndoDesign?.(activeSchedule.id);
      return;
    }
    if (!guardWritable()) return;
    const history = activeSchedule.designHistory ?? [];
    if (history.length === 0) return;
    const [target, ...rest] = history;
    onSaveSchedule({
      ...activeSchedule,
      design: cloneDesignConfig(target.design),
      designPresetId: target.designPresetId,
      designHistory: rest,
      updatedAtIso: new Date().toISOString(),
    });
    onNotify?.('Diseño revertido a la versión anterior.');
  };

  const handleRestoreDesignVersion = (versionId: string) => {
    if (onGlobalRestoreDesignVersion) {
      onGlobalRestoreDesignVersion(versionId);
      return;
    }
    if (!activeSchedule) return;
    if (isGuestMode) {
      onGuestRestoreDesignVersion?.(activeSchedule.id, versionId);
      return;
    }
    if (!guardWritable()) return;
    const target = (activeSchedule.designHistory ?? []).find((v) => v.id === versionId);
    if (!target) return;
    const nextHistory = pushDesignHistorySnapshot(
      activeSchedule.designHistory,
      activeSchedule.design ?? originalBaselineDesign,
      activeSchedule.designPresetId,
      'Antes de restaurar versión',
      0,
    );
    onSaveSchedule({
      ...activeSchedule,
      design: cloneDesignConfig(target.design),
      designPresetId: target.designPresetId,
      designHistory: nextHistory,
      updatedAtIso: new Date().toISOString(),
    });
    onNotify?.(`Versión "${target.label}" restaurada.`);
  };

  const handleSaveDesignCheckpoint = (label?: string) => {
    if (onGlobalSaveDesignCheckpoint) {
      onGlobalSaveDesignCheckpoint(label);
      return;
    }
    if (!activeSchedule) return;
    if (isGuestMode) {
      onGuestSaveDesignCheckpoint?.(activeSchedule.id, label);
      return;
    }
    if (!guardWritable()) return;
    const clean = label?.trim() || 'Punto guardado manualmente';
    const nextHistory = pushDesignHistorySnapshot(
      activeSchedule.designHistory,
      activeSchedule.design ?? originalBaselineDesign,
      activeSchedule.designPresetId,
      clean,
      0,
    );
    onSaveSchedule({
      ...activeSchedule,
      designHistory: nextHistory,
      updatedAtIso: new Date().toISOString(),
    });
    onNotify?.(`Versión "${clean}" guardada en el historial.`);
  };

  const handleCreateScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveFolderId) return;
    const title = newSchedTitle.trim() || 'SPECIAL LITURGY SCHEDULES';
    const start = newSchedStart || '2026-12-26';
    const end = newSchedEnd >= start ? newSchedEnd : start;
    const groups = createDefaultSpecialMassGroups();
    const days = buildSpecialMassDaysRange(start, end, groups[0].id);
    const chosenPreset = designPresets.find((p) => p.id === newSchedPresetId);
    const createdRaw: SpecialMassSchedule = {
      id: `special-${Date.now()}`,
      folderId: effectiveFolderId,
      title: title.toUpperCase(),
      subtitle: newSchedSubtitle.trim() || `${start} – ${end}`,
      startDate: start,
      endDate: end,
      hideOratories: true,
      accentColor: newSchedAccent,
      designPresetId: chosenPreset?.id,
      design: chosenPreset?.design ?? createDefaultDesignConfig(newSchedAccent),
      isLocked: false,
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
      schedules,
    );
    onCreateSchedule(generated);
    setUnlockedIds((prev) => new Set(prev).add(generated.id));
    setSelectedScheduleId(generated.id);
    setActiveDocTabId('general');
    setFocusedDayIso(generated.days[0]?.isoDate ?? '');
    setCreatingSchedule(false);
    setNewSchedTitle('');
    setNewSchedSubtitle('');
  };

  const handleHideDayTab = (isoDate: string) => {
    if (!activeSchedule || !guardWritable()) return;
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
    if (!activeSchedule || !guardWritable()) return;
    onSaveSchedule({
      ...activeSchedule,
      hiddenDayTabIsos: [],
      updatedAtIso: new Date().toISOString(),
    });
    onNotify?.('Pestañas diarias restauradas.');
  };

  const handleDeleteCustomTab = (tabId: string) => {
    if (!activeSchedule || !guardWritable()) return;
    onSaveSchedule({
      ...activeSchedule,
      customTabs: (activeSchedule.customTabs ?? []).filter((t) => t.id !== tabId),
      updatedAtIso: new Date().toISOString(),
    });
    if (effectiveDocTabId === `custom:${tabId}`) {
      setActiveDocTabId('general');
    }
  };

  const handleAddProgramDayGroup = (
    scheduleId: string,
    label: string,
    subtitle: string | undefined,
    dayIsos: string[],
  ) => {
    const target = schedules.find((s) => s.id === scheduleId);
    if (!target) return;
    const targetLocked = (target.isLocked ?? true) && !unlockedIds.has(target.id);
    if (targetLocked) {
      onNotify?.('Pulsa "Editar" en ese programa para añadir o quitar sub-grupos.');
      return;
    }
    const newTab: SpecialMassSubTab = {
      id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      label,
      subtitle,
      dayIsos,
    };
    onSaveSchedule({
      ...target,
      customTabs: [...(target.customTabs ?? []), newTab],
      updatedAtIso: new Date().toISOString(),
    });
    onNotify?.(`Grupo "${label}" guardado dentro de "${target.title}".`);
  };

  const handleDeleteProgramDayGroup = (scheduleId: string, tabId: string) => {
    const target = schedules.find((s) => s.id === scheduleId);
    if (!target) return;
    const targetLocked = (target.isLocked ?? true) && !unlockedIds.has(target.id);
    if (targetLocked) {
      onNotify?.('Pulsa "Editar" en ese programa para quitar sub-grupos.');
      return;
    }
    onSaveSchedule({
      ...target,
      customTabs: (target.customTabs ?? []).filter((t) => t.id !== tabId),
      updatedAtIso: new Date().toISOString(),
    });
    if (effectiveDocTabId === `custom:${tabId}`) {
      setActiveDocTabId('general');
    }
  };

  const handleCreateDocTabSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchedule || !guardWritable()) return;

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
        schedules,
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

  const toCanonSelectVal = (raw: string): string => {
    const clean = raw.trim();
    if (!clean) return '';
    return resolveCanonicalBrotherName(clean, effectiveBrothers) ?? clean;
  };

  const getEligibleOptionsForDay = (
    schedule: SpecialMassSchedule,
    day: SpecialMassDay,
    target: SpecialDayRoleTarget,
    currentValue: string,
    markerDayIdx?: number,
  ) => {
    const currentCanon = toCanonSelectVal(currentValue);
    const currentNorm = normalizeLiturgyName(currentCanon);

    const opts = activeBrothers
      .map((b) => {
        const conflict =
          normalizeLiturgyName(b.name) === currentNorm
            ? null
            : findSpecialMassDayConflict(
                schedule,
                day,
                target,
                b.name,
                effectiveBrothers,
                effectiveRules,
              );
        return { brother: b, conflict };
      })
      .filter(({ conflict }) => allowSpecialOverride || conflict === null)
      .map(({ brother: b, conflict }) => {
        const sheet = formatSheetName(b.name);
        const baseLabel =
          markerDayIdx !== undefined
            ? formatReaderDisplayLabel(sheet, markerDayIdx)
            : sheet;
        const label =
          allowSpecialOverride && conflict
            ? `${baseLabel} (⚠ regla)`
            : baseLabel;
        return { brother: b, value: b.name, label };
      });

    if (
      currentCanon &&
      !opts.some((o) => normalizeLiturgyName(o.value) === currentNorm)
    ) {
      const sheet = formatSheetName(currentCanon);
      const baseLabel =
        markerDayIdx !== undefined
          ? formatReaderDisplayLabel(sheet, markerDayIdx)
          : sheet;
      opts.unshift({
        brother: {
          id: `fallback-${currentNorm}`,
          name: currentCanon,
          group: 'humanist',
          year: 'H1',
          size: null,
          active: false,
          excludeFromAcolyte: false,
          canSing: false,
        },
        value: currentCanon,
        label: `${baseLabel} (⚠ revisar)`,
      });
    }

    return opts;
  };

  const updateDayField = (
    dayIso: string,
    updater: (d: SpecialMassDay) => SpecialMassDay,
  ) => {
    if (!activeSchedule || !guardWritable()) return;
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
    if (!activeSchedule || !guardWritable()) return;
    if (value.trim()) {
      const usages = findSpecialBrotherUsages(
        activeSchedule,
        day.isoDate,
        value,
        target,
        effectiveBrothers,
      );
      if (usages.length > 0) {
        setPendingSpecialConflict({
          dayIso: day.isoDate,
          brotherName: value,
          desiredField: target,
          usages,
        });
        return;
      }
      const conflict = findSpecialMassDayConflict(
        activeSchedule,
        day,
        target,
        value,
        effectiveBrothers,
        effectiveRules,
      );
      if (conflict && !allowSpecialOverride) {
        onNotify?.(conflict);
        return;
      }
      if (conflict && allowSpecialOverride) {
        onNotify?.(`Asignado manteniendo aviso de regla: ${conflict}`);
      }
    }
    onSaveSchedule(applySpecialFieldValue(activeSchedule, day.isoDate, target, value));
  };

  const handleGroupAcolyteChange = (
    groupId: string,
    slotIdx: 0 | 1,
    brotherName: string,
  ) => {
    if (!activeSchedule || !guardWritable()) return;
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
      if (conflict && !allowSpecialOverride) {
        onNotify?.(conflict);
        return;
      }
      if (conflict && allowSpecialOverride) {
        const nextGroups = activeSchedule.groups.map((g) => {
          if (g.id !== groupId) return g;
          const nextAcolytes: [string, string] = [...g.acolytes] as [string, string];
          nextAcolytes[slotIdx] = brotherName;
          return { ...g, acolytes: nextAcolytes };
        });
        onSaveSchedule({
          ...activeSchedule,
          groups: nextGroups,
          updatedAtIso: new Date().toISOString(),
        });
        onNotify?.(`Acólito asignado manteniendo aviso: ${conflict}`);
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

  const handleAddGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSchedule || !guardWritable()) return;
    const idx = activeSchedule.groups.length + 1;
    const defaultLabel =
      newGroupCohort === 'novice' ? `G${idx} Novicios` : `G${idx} Humanistas`;
    const cleanLabel = newGroupLabel.trim() || defaultLabel;

    // Pick 2 valid, non-excluded acolytes for the new group automatically while preserving existing groups/days
    const excludedSet = getSpecialExcludedNormSet(effectiveBrothers, effectiveRules);
    const usedInOtherGroups = new Set<string>();
    for (const g of activeSchedule.groups) {
      for (const a of g.acolytes) {
        const n = normalizeLiturgyName(resolveCanonicalBrotherName(a, effectiveBrothers) ?? a);
        if (n) usedInOtherGroups.add(n);
      }
    }
    const eligibleCandidates = activeBrothers.filter(
      (b) => b.group === newGroupCohort && !excludedSet.has(normalizeLiturgyName(b.name)),
    );
    const candidates =
      eligibleCandidates.length >= 2
        ? eligibleCandidates
        : activeBrothers.filter((b) => b.group === newGroupCohort);
    const unusedCandidates = candidates.filter(
      (b) => !usedInOtherGroups.has(normalizeLiturgyName(b.name)),
    );
    const pickPool = unusedCandidates.length >= 2 ? unusedCandidates : candidates;

    let pair: [string, string] = ['', ''];
    if (newGroupCohort === 'novice') {
      const h1 = pickPool.find((b) => b.year === 'H1') ?? candidates.find((b) => b.year === 'H1');
      const h2 = pickPool.find((b) => b.year === 'H2') ?? candidates.find((b) => b.year === 'H2');
      if (h1 && h2) {
        pair = [h1.name, h2.name];
      } else if (pickPool.length >= 2) {
        pair = [pickPool[0].name, pickPool[1].name];
      }
    } else {
      const buildBuckets = (src: typeof candidates) => {
        const bySize = new Map<number, typeof candidates>();
        for (const b of src) {
          if (b.size === null) continue;
          const arr = bySize.get(b.size) ?? [];
          arr.push(b);
          bySize.set(b.size, arr);
        }
        return Array.from(bySize.values());
      };
      const eligibleBuckets = buildBuckets(candidates);
      const tripleSizeSet = new Set(
        eligibleBuckets.filter((l) => l.length >= 3).map((l) => l[0]?.size),
      );
      const unusedBuckets = buildBuckets(pickPool);
      const preferred =
        unusedBuckets.find((l) => l.length >= 2 && tripleSizeSet.has(l[0]?.size)) ??
        unusedBuckets.find((l) => l.length >= 2) ??
        eligibleBuckets.find((l) => l.length >= 3) ??
        eligibleBuckets.find((l) => l.length >= 2);
      if (preferred) {
        pair = [preferred[0].name, preferred[1].name];
      } else if (pickPool.length >= 2) {
        pair = [pickPool[0].name, pickPool[1].name];
      }
    }

    const existingCodes = new Set(activeSchedule.groups.map((g) => g.code.toUpperCase()));
    let nextNum = activeSchedule.groups.length + 1;
    while (existingCodes.has(`G${nextNum}`)) nextNum += 1;

    const newGroup: SpecialMassGroup = {
      id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      code: `G${nextNum}`,
      label: cleanLabel,
      cohort: newGroupCohort,
      acolytes: pair,
    };

    onSaveSchedule({
      ...activeSchedule,
      groups: [...activeSchedule.groups, newGroup],
      updatedAtIso: new Date().toISOString(),
    });
    setAddingGroup(false);
    setNewGroupLabel('');
    onNotify?.(`Grupo "${cleanLabel}" agregado.`);
  };

  const handleDeleteGroup = (groupId: string) => {
    if (!activeSchedule || !guardWritable()) return;
    if (activeSchedule.groups.length <= 1) {
      onNotify?.('Debe quedar al menos un grupo en el programa.');
      return;
    }
    const remainingGroups = activeSchedule.groups.filter((g) => g.id !== groupId);
    const fallbackGroup = remainingGroups[0];
    let updated: SpecialMassSchedule = {
      ...activeSchedule,
      groups: remainingGroups,
      updatedAtIso: new Date().toISOString(),
    };
    const affectedDays = updated.days.filter((d) => d.groupId === groupId);
    for (const d of affectedDays) {
      updated = reconcileSpecialMassDayOnGroupChange(
        updated,
        d.isoDate,
        fallbackGroup.id,
        effectiveBrothers,
        effectiveRules,
      );
    }
    onSaveSchedule(updated);
    onNotify?.(`Grupo eliminado. Días reasignados a "${fallbackGroup.label}".`);
  };

  const handleRepairSchedule = () => {
    if (!activeSchedule) return;
    if (isGuestMode) {
      onNotify?.('Modo invitado (solo lectura). Ingresa como Editor para reparar programas.');
      return;
    }
    if (isReadOnly) {
      setUnlockedIds((prev) => new Set(prev).add(activeSchedule.id));
    }
    const repaired = repairSpecialMassSchedule(
      activeSchedule,
      effectiveBrothers,
      effectiveRules,
    );
    setAllowSpecialOverride(false);
    onSaveSchedule(repaired);
    onNotify?.(`"${activeSchedule.title}" reparado según las reglas litúrgicas activas.`);
  };

  const handleDayGroupChange = (dayIso: string, newGroupId: string) => {
    if (!activeSchedule || !guardWritable()) return;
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
    if (!activeSchedule || !guardWritable()) return;
    const nextOffset = seedOffset + 1;
    setSeedOffset(nextOffset);
    const updated = generateSpecialMassSchedule(
      activeSchedule,
      effectiveBrothers,
      effectiveRules,
      nextOffset,
      preserveExistingGroups,
      schedules,
    );
    onSaveSchedule(updated);
    onNotify?.(
      preserveExistingGroups
        ? 'Roles diarios reasignados respetando el grupo (Novicio o Humanista) y todas las reglas activas.'
        : 'Grupos (2 acólitos c/u por tamaño) y roles diarios generados por grupo y reglas activas.',
    );
  };

  const applyDocPolicyUpdate = (nextSchedule: SpecialMassSchedule, reconcile: boolean) => {
    if (!guardWritable()) return;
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
    if (
      reconcileActiveDoc &&
      activeSchedule &&
      activeSchedule.folderId === nextFolder.id &&
      !isReadOnly
    ) {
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
        language,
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

  const uploadModalElement = uploadModalOpen ? (
    <SpecialMassUploadModal
      folders={folders}
      defaultFolderId={effectiveFolderId}
      designPresets={designPresets}
      activeSchedule={rootViewMode === 'inside_folder' ? activeSchedule : null}
      activeScheduleReadOnly={designReadOnly}
      effectiveBrothers={
        rootViewMode === 'inside_folder' ? effectiveBrothers : folderEffectiveBrothers
      }
      effectiveRules={
        rootViewMode === 'inside_folder' ? effectiveRules : folderEffectiveRules
      }
      priorSchedules={schedules}
      initialMode={isGuestMode ? 'design' : uploadModalMode}
      onClose={() => setUploadModalOpen(false)}
      onCreateScheduleFromTemplate={(generated) => {
        if (isGuestMode) {
          onNotify?.('Modo invitado: solo puedes subir o guardar diseños propios.');
          return;
        }
        onCreateSchedule(generated);
        setUnlockedIds((prev) => new Set(prev).add(generated.id));
        setSelectedFolderId(generated.folderId);
        setSelectedScheduleId(generated.id);
        setActiveDocTabId('general');
        setFocusedDayIso(generated.days[0]?.isoDate ?? '');
        setRootViewMode('inside_folder');
      }}
      onSaveDesignPreset={onSaveDesignPreset}
      onApplyDesignToActive={(nextDesign, presetId) => {
        updateScheduleDesign(nextDesign, presetId, 'Diseño subido / pegado');
      }}
      onNotify={onNotify}
    />
  ) : null;

  if (rootViewMode !== 'inside_folder') {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        {uploadModalElement}

        {/* Root Special Masses Header: Folders + History + Upload/Paste + New Folder */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h1 className="font-serif text-2xl font-bold text-slate-900">
                {vTxt.specialTitle}
              </h1>
              <p className="text-xs text-slate-500">
                {vTxt.specialSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-md">
                <button
                  type="button"
                  onClick={() => setRootViewMode('folders')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                    rootViewMode === 'folders'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Folder className="w-3.5 h-3.5 text-indigo-700" />
                  Folders ({folders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRootViewMode('history')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                    rootViewMode === 'history'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <History className="w-3.5 h-3.5 text-indigo-700" />
                  History ({schedules.length})
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const target =
                    activeSchedule ?? schedules.find((s) => s.folderId === effectiveFolderId) ?? schedules[0];
                  if (target) {
                    setSelectedFolderId(target.folderId);
                    setSelectedScheduleId(target.id);
                    setActiveDocTabId('general');
                    setFocusedDayIso(target.days[0]?.isoDate ?? '');
                  }
                  setSidebarOpen(true);
                  setRootViewMode('inside_folder');
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-indigo-700 text-white hover:bg-indigo-800 whitespace-nowrap"
              >
                <Palette className="w-3.5 h-3.5" />
                Temas y Estilo
              </button>

              <button
                type="button"
                onClick={() => {
                  setUploadModalMode(isGuestMode ? 'design' : 'schedule');
                  setUploadModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border border-indigo-300 bg-indigo-50 text-indigo-900 hover:bg-indigo-100 whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5 text-indigo-700" />
                {isGuestMode ? 'Subir diseño' : 'Subir / Pegar diseño o programa'}
              </button>

              {!isGuestMode && (
                <button
                  type="button"
                  onClick={() => {
                    setRootViewMode('folders');
                    setCreatingFolder((v) => !v);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  Nueva carpeta
                </button>
              )}
            </div>
          </div>

          {creatingFolder && (
            <form
              onSubmit={handleCreateFolderSubmit}
              className="p-4 bg-slate-50 border border-slate-200 rounded-md space-y-3"
            >
              <div className="text-xs font-semibold text-slate-900">
                Crear nueva carpeta en Special Masses
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="Nombre (ej. Semana Santa, Pascua, Retiros...)"
                  maxLength={60}
                  className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-xs focus:outline-none focus:border-indigo-600"
                />
                <input
                  type="text"
                  value={newFolderDesc}
                  onChange={(e) => setNewFolderDesc(e.target.value)}
                  placeholder="Descripción breve (opcional)"
                  maxLength={90}
                  className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-xs focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreatingFolder(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-700 rounded hover:bg-indigo-800"
                >
                  Crear y abrir carpeta
                </button>
              </div>
            </form>
          )}
        </div>

        {rootViewMode === 'folders' ? (
          <div
            className={
              isPhoneMode
                ? 'grid grid-cols-1 gap-3'
                : isTabletMode
                  ? 'grid grid-cols-2 gap-3.5'
                  : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
            }
          >
            {folders.map((folder) => {
              const items = schedules.filter((s) => s.folderId === folder.id);
              const latest = [...items].sort((a, b) =>
                b.updatedAtIso.localeCompare(a.updatedAtIso),
              )[0];
              const isRenaming = renamingFolderId === folder.id;
              const folderViolationCount = items.reduce((acc, sched) => {
                const scopes: RuleAndExemptionScope[] = [folder, sched];
                const effBros = resolveEffectiveBrothers(brothers, exemptionGroups, scopes);
                const effRules = resolveEffectiveRules(rules, scopes);
                return acc + validateSpecialMassSchedule(sched, effBros, effRules).length;
              }, 0);

              return (
                <div
                  key={folder.id}
                  className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between gap-4 hover:border-indigo-300 transition-colors"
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
                      className="space-y-2"
                    >
                      <input
                        type="text"
                        value={renameFolderValue}
                        onChange={(e) => setRenameFolderValue(e.target.value)}
                        className="w-full bg-white border border-indigo-300 rounded px-2.5 py-1.5 text-xs focus:outline-none"
                        autoFocus
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setRenamingFolderId(null)}
                          className="px-2 py-1 text-xs text-slate-500"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="px-3 py-1 text-xs font-medium bg-indigo-700 text-white rounded"
                        >
                          Guardar
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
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
                          setRootViewMode('inside_folder');
                        }}
                        className="text-left space-y-2.5 group"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="p-2.5 rounded-md bg-indigo-50 text-indigo-700 group-hover:bg-indigo-100 transition-colors">
                            <FolderOpen className="w-5 h-5" />
                          </div>
                          <span className="text-xs font-medium text-indigo-700 inline-flex items-center gap-1 pt-1">
                            Abrir
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        </div>
                        <div>
                          <h2 className="font-serif text-lg font-bold text-slate-900 group-hover:text-indigo-800 transition-colors">
                            {folder.name}
                          </h2>
                          {folder.description && (
                            <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">
                              {folder.description}
                            </p>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 tabular-nums pt-1">
                          {items.length}{' '}
                          {items.length === 1 ? 'programa guardado' : 'programas guardados'}
                          {latest ? ` · Último: ${latest.title}` : ''}
                        </div>
                        {items.length > 0 && (
                          <div
                            className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                              folderViolationCount === 0
                                ? 'text-emerald-700'
                                : 'text-rose-700'
                            }`}
                          >
                            {folderViolationCount === 0 ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span>Todos los documentos cumplen las reglas</span>
                              </>
                            ) : (
                              <>
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {folderViolationCount}{' '}
                                  {folderViolationCount === 1
                                    ? 'fallo de reglas detectado'
                                    : 'fallos de reglas detectados'}
                                </span>
                              </>
                            )}
                          </div>
                        )}
                      </button>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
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
                            setRootViewMode('inside_folder');
                          }}
                          className="font-semibold text-indigo-700 hover:underline"
                        >
                          Entrar a la carpeta
                        </button>
                        <div className="flex items-center gap-1">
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
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <SpecialMassHistoryPanel
            folders={folders}
            allSchedules={schedules}
            activeFolderId={effectiveFolderId}
            activeScheduleId={activeSchedule?.id ?? null}
            brothers={brothers}
            rules={rules}
            exemptionGroups={exemptionGroups}
            defaultScopeMode="general"
            headingLabel="History · Saved Special Masses"
            onSelectProgram={(folderId, scheduleId, docTabId, dayIso) => {
              setSelectedFolderId(folderId);
              setSelectedScheduleId(scheduleId);
              setActiveDocTabId(docTabId || 'general');
              const target = schedules.find((s) => s.id === scheduleId);
              setFocusedDayIso(dayIso || target?.days[0]?.isoDate || '');
              setRootViewMode('inside_folder');
            }}
            onDeleteProgram={onDeleteSchedule}
            onAddProgramDayGroup={handleAddProgramDayGroup}
            onDeleteProgramDayGroup={handleDeleteProgramDayGroup}
          />
        )}
      </div>
    );
  }

  return (
    <div className="max-w-[1540px] mx-auto space-y-4">
      {uploadModalElement}

      {/* Top Folder Breadcrumb Bar */}
      <div className="no-print bg-white border border-slate-200 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setRootViewMode('folders')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-semibold rounded border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Carpetas
          </button>
          <span className="text-slate-400">/</span>
          <span className="font-serif text-base font-bold text-slate-900">
            {activeFolder?.name ?? 'Carpeta'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRootViewMode('history')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <History className="w-3.5 h-3.5 text-indigo-700" />
            History ({schedules.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setUploadModalMode(isGuestMode ? 'design' : 'schedule');
              setUploadModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded bg-indigo-700 text-white hover:bg-indigo-800 whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            {isGuestMode ? 'Subir diseño' : 'Subir / Pegar diseño o programa'}
          </button>
        </div>
      </div>

      <div
        className={
          isCompactMode
            ? 'grid grid-cols-1 gap-4 items-start'
            : sidebarOpen && activeSchedule
              ? 'grid grid-cols-1 xl:grid-cols-[296px_minmax(0,1fr)_304px] gap-5 items-start'
              : 'grid grid-cols-1 xl:grid-cols-[316px_minmax(0,1fr)] gap-6 items-start'
        }
      >
        {/* Left Rail: Folders, Documents, Group Config & Validation */}
        <aside className="no-print space-y-5">
          {/* 1. Carpetas */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-0.5">
                <h1 className="font-serif text-xl font-bold text-slate-900">
                  Carpetas
                </h1>
                <p className="text-xs text-slate-500">
                  Sin oratorios · Grupos de 2 acólitos
                </p>
              </div>
              {!isGuestMode && (
                <button
                  type="button"
                  onClick={() => setCreatingFolder((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 whitespace-nowrap shrink-0"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  Nueva carpeta
                </button>
              )}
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

        {/* 2. Crear programa nuevo + Historial unificado (por carpeta y general) */}
        <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900 truncate">
              Carpeta: {activeFolder?.name ?? 'Sin carpeta'}
            </h2>
            {!isGuestMode && (
              <button
                type="button"
                onClick={() => setCreatingSchedule((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Nuevo programa
              </button>
            )}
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
              <div className="space-y-1.5">
                <label className="block text-[11px] text-slate-600">
                  Formato inicial de diseño
                </label>
                <select
                  aria-label="Formato inicial de diseño"
                  value={newSchedPresetId}
                  onChange={(e) => setNewSchedPresetId(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded px-2 py-1.5 text-xs"
                >
                  {designPresets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <select
                  aria-label="Color base"
                  value={newSchedAccent}
                  onChange={(e) =>
                    setNewSchedAccent(
                      e.target.value as SpecialMassSchedule['accentColor'],
                    )
                  }
                  className="bg-white border border-slate-200 rounded px-2 py-1 text-xs"
                >
                  <option value="crimson">Título Carmesí</option>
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
        </div>

        <SpecialMassHistoryPanel
          folders={folders}
          allSchedules={schedules}
          activeFolderId={effectiveFolderId}
          activeScheduleId={activeSchedule?.id ?? null}
          brothers={brothers}
          rules={rules}
          exemptionGroups={exemptionGroups}
          defaultScopeMode="folder"
          headingLabel="History"
          onSelectProgram={(folderId, scheduleId, docTabId, dayIso) => {
            setSelectedFolderId(folderId);
            setSelectedScheduleId(scheduleId);
            setActiveDocTabId(docTabId || 'general');
            const target = schedules.find((s) => s.id === scheduleId);
            setFocusedDayIso(dayIso || target?.days[0]?.isoDate || '');
          }}
          onDeleteProgram={onDeleteSchedule}
          onAddProgramDayGroup={handleAddProgramDayGroup}
          onDeleteProgramDayGroup={handleDeleteProgramDayGroup}
        />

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
                  Cada celebración usa un solo grupo (Novicios o Humanistas, sin mezclar entre grupos) respetando tamaño, exentos, idioma y reglas activas.
                </p>
              </div>
              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() => setAddingGroup((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Agregar grupo
                </button>
              )}
            </div>

            {addingGroup && !isReadOnly && (
              <form
                onSubmit={handleAddGroupSubmit}
                className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2.5"
              >
                <div className="text-xs font-semibold text-slate-800">
                  Crear nuevo grupo en este programa
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <select
                    aria-label="Tipo de grupo nuevo"
                    value={newGroupCohort}
                    onChange={(e) =>
                      setNewGroupCohort(e.target.value as 'humanist' | 'novice')
                    }
                    className="bg-white border border-slate-200 rounded px-2 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                  >
                    <option value="humanist">Solo Humanistas</option>
                    <option value="novice">Solo Novicios</option>
                  </select>
                  <input
                    type="text"
                    value={newGroupLabel}
                    onChange={(e) => setNewGroupLabel(e.target.value)}
                    placeholder={`G${activeSchedule.groups.length + 1} ${newGroupCohort === 'novice' ? 'Novicios' : 'Humanistas'}`}
                    maxLength={40}
                    className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAddingGroup(false)}
                    className="px-2.5 py-1 text-xs text-slate-600 hover:text-slate-900"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 text-xs font-medium text-white bg-indigo-700 rounded hover:bg-indigo-800"
                  >
                    Crear grupo
                  </button>
                </div>
              </form>
            )}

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
                    if (allowSpecialOverride) return true;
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
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] text-slate-500 tabular-nums">
                          {grpSize !== null ? `T${grpSize} · ` : ''}
                          {assignedDaysCount} {assignedDaysCount === 1 ? 'día' : 'días'}
                        </span>
                        {!isReadOnly && activeSchedule.groups.length > 1 && (
                          <button
                            type="button"
                            aria-label={`Eliminar grupo ${grp.label}`}
                            title="Eliminar este grupo"
                            onClick={() => handleDeleteGroup(grp.id)}
                            className="p-0.5 text-slate-400 hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    {hasCohortMismatch && (
                      <div className="flex items-center justify-between gap-2 text-[11px] text-rose-800 bg-rose-100/70 border border-rose-200 rounded px-2 py-1">
                        <span>Contiene un hermano de otro grupo.</span>
                        {!isGuestMode && (
                          <button
                            type="button"
                            onClick={handleRepairSchedule}
                            className="font-semibold underline hover:text-rose-950 shrink-0"
                          >
                            Reparar
                          </button>
                        )}
                      </div>
                    )}
                    <div className={`grid gap-1.5 ${isPhoneMode ? 'grid-cols-1' : 'grid-cols-2'}`}>
                      {([0, 1] as const).map((slotIdx) => {
                        const opts = eligibleForSlot(slotIdx);
                        const rawVal = grp.acolytes[slotIdx] ?? '';
                        const canonVal = toCanonSelectVal(rawVal);
                        const hasMatchingOpt =
                          !canonVal ||
                          opts.some(
                            (b) =>
                              normalizeLiturgyName(b.name) === normalizeLiturgyName(canonVal),
                          );
                        return (
                          <select
                            key={slotIdx}
                            aria-label={`${grp.label} Acólito ${slotIdx + 1}`}
                            disabled={isReadOnly}
                            value={canonVal}
                            onChange={(e) =>
                              handleGroupAcolyteChange(grp.id, slotIdx, e.target.value)
                            }
                            className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 disabled:bg-slate-100 disabled:text-slate-500"
                          >
                            <option value="">— Acólito {slotIdx + 1} —</option>
                            {!hasMatchingOpt && canonVal && (
                              <option value={canonVal}>
                                {formatSheetName(canonVal)} (⚠ revisar)
                              </option>
                            )}
                            {opts.map((b) => (
                              <option key={b.id} value={b.name}>
                                {b.group === 'humanist' && b.size !== null
                                  ? `${formatSheetName(b.name)} (T${b.size})`
                                  : formatSheetName(b.name)}
                                {b.group !== cohort ? ' (⚠ otro grupo)' : ''}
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
                disabled={isReadOnly}
                onClick={() => handleAutoAssign(false)}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Generar grupos y rotación completa
              </button>
              <button
                type="button"
                disabled={isReadOnly}
                onClick={() => handleAutoAssign(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-md hover:bg-indigo-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Reasignar roles diarios (mantener grupos)
              </button>
            </div>
          </div>
        )}

        {/* 4. Comprobador de reglas + Reparar + Reglas y Exentos de este programa */}
        {activeSchedule && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
                <div className="flex items-center gap-1.5 text-slate-900">
                  {violations.length === 0 ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                  <span>{t.schedule.ruleChecker}</span>
                </div>
                <span
                  className={
                    violations.length === 0 ? 'text-emerald-700' : 'text-rose-700'
                  }
                >
                  {violations.length === 0
                    ? t.schedule.allGood
                    : `${violations.length}`}
                </span>
              </div>

              {!isGuestMode && (
                <div className="flex flex-wrap items-center gap-2">
                  {violations.length > 0 && (
                    <button
                      type="button"
                      onClick={handleRepairSchedule}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md bg-indigo-700 text-white hover:bg-indigo-800 transition-colors"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      {t.schedule.repairRules}
                    </button>
                  )}
                  <button
                    type="button"
                    aria-pressed={allowSpecialOverride}
                    onClick={() => {
                      if (isReadOnly) {
                        setUnlockedIds((prev) => new Set(prev).add(activeSchedule.id));
                      }
                      setAllowSpecialOverride((v) => !v);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                      allowSpecialOverride
                        ? 'bg-amber-100 border-amber-300 text-amber-900 hover:bg-amber-200'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {allowSpecialOverride
                      ? 'Insistir: manteniendo errores'
                      : 'Insistir y mantener errores'}
                  </button>
                </div>
              )}

              {violations.length === 0 ? (
                <p className="text-xs text-slate-500 leading-relaxed">
                  Sin mezcla entre Novicios y Humanistas · Acólitos por tamaño en Humanistas y H1+H2 en Novicios · Lectores, exentos, idioma y Cruz del Domingo conformes.
                </p>
              ) : (
                <ul className="space-y-1.5 max-h-52 overflow-y-auto text-xs">
                  {violations.map((v) => {
                    const dayObj = v.dayIso
                      ? activeSchedule.days.find((d) => d.isoDate === v.dayIso)
                      : undefined;
                    const dupMatch =
                      dayObj && !isReadOnly
                        ? (() => {
                            const grp = activeSchedule.groups.find(
                              (g) => g.id === dayObj.groupId,
                            );
                            const allNames = [
                              ...(grp ? grp.acolytes : []),
                              dayObj.thurifer,
                              dayObj.crossBearer,
                              dayObj.reader1,
                              dayObj.reader2 ?? '',
                              dayObj.gifts[0],
                              dayObj.gifts[1],
                            ].filter((n) => n.trim());
                            for (const nm of allNames) {
                              const u = findSpecialBrotherUsages(
                                activeSchedule,
                                dayObj.isoDate,
                                nm,
                                null,
                                effectiveBrothers,
                              );
                              if (u.length > 1 && v.message.includes(nm.split(' ').pop() || nm)) {
                                return { name: nm, usages: u };
                              }
                            }
                            return null;
                          })()
                        : null;
                    return (
                      <li
                        key={v.id}
                        className={`px-2.5 py-1.5 rounded border flex items-start justify-between gap-2 ${
                          v.severity === 'error'
                            ? 'bg-rose-50 border-rose-200 text-rose-800'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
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
                        </div>
                        {dupMatch && dayObj && (
                          <button
                            type="button"
                            onClick={() =>
                              setPendingSpecialConflict({
                                dayIso: dayObj.isoDate,
                                brotherName: dupMatch.name,
                                desiredField: dupMatch.usages[0].field,
                                usages: dupMatch.usages.slice(1),
                              })
                            }
                            className="px-2 py-0.5 text-[11px] font-semibold rounded border border-indigo-200 bg-white text-indigo-800 hover:bg-indigo-50 shrink-0"
                          >
                            {EXTRA_UI_STRINGS[language].conflictModal.resolveButton}
                          </button>
                        )}
                      </li>
                    );
                  })}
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
              readOnly={isReadOnly}
              onUnlockReadOnly={handleUnlockEdit}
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
              readOnly={isReadOnly}
              onUnlockReadOnly={handleUnlockEdit}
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

      {/* Center Main Document Viewport */}
      <div className="min-w-0 space-y-4">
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
                  {hiddenDaySet.size > 0 && !isReadOnly && (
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
                    disabled={isReadOnly}
                    onClick={() => {
                      if (!guardWritable()) return;
                      setCreatingDocTab((v) => !v);
                      if (!newDayGroupId && activeSchedule.groups[0]) {
                        setNewDayGroupId(activeSchedule.groups[0].id);
                      }
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border whitespace-nowrap shrink-0 ${
                      isReadOnly
                        ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                        : 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                    }`}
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
                        className={`${isReadOnly ? 'px-2.5' : 'pl-2.5 pr-1.5'} py-1.5 text-xs font-medium whitespace-nowrap tabular-nums`}
                        title={formatSingleDaySubtitle(day)}
                      >
                        {formatDayTabShortLabel(day)}
                        {day.feastLabel ? ' ★' : ''}
                      </button>
                      {!isReadOnly && (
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
                      )}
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
                        className={`${isReadOnly ? 'px-2.5' : 'pl-2.5 pr-1.5'} py-1.5 text-xs font-medium whitespace-nowrap`}
                      >
                        {ct.label}
                      </button>
                      {!isReadOnly && (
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
                      )}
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

            {/* Read-Only Protection Banner + Top Controls (no-print) */}
            <div className="no-print bg-white border border-slate-200 rounded-lg px-4 py-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                <div className="flex items-center gap-2 text-xs min-w-0">
                  {isGuestMode ? (
                    <>
                      <Lock className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
                      <span className="font-medium text-indigo-900 truncate">
                        Modo invitado · Horarios en solo lectura; puedes crear y editar <strong>tus diseños</strong>
                      </span>
                    </>
                  ) : isReadOnly ? (
                    <>
                      <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                      <span className="font-medium text-slate-700 truncate">
                        Solo lectura (historial) · Pulsa Editar para modificar este programa
                      </span>
                    </>
                  ) : (
                    <span className="font-medium text-emerald-700 truncate">
                      Modo edición activo · Recuerda guardar en el historial al terminar
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!isGuestMode && (
                    isReadOnly ? (
                      <button
                        type="button"
                        onClick={handleUnlockEdit}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 whitespace-nowrap"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Editar
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleSaveAndLockSchedule}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-emerald-700 text-white hover:bg-emerald-800 whitespace-nowrap"
                      >
                        <Save className="w-3.5 h-3.5" />
                        Guardar en historial
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setUploadModalMode('design');
                      setUploadModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5 text-indigo-700" />
                    Subir diseño
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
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
                    {copiedTsv ? tb.copiedForSheets : tb.copyForSheets}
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
                        language,
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-indigo-700 text-white hover:bg-indigo-800 whitespace-nowrap shrink-0"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    {tb.downloadExcel}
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
                        language,
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {tb.csv}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    {tb.print}
                  </button>
                </div>
              </div>
            </div>

            {allowSpecialOverride && !isReadOnly && (
              <div className="no-print px-3.5 py-2 rounded-md border border-amber-200 bg-amber-50 text-xs text-amber-900 flex flex-wrap items-center justify-between gap-2">
                <span>
                  Modo <strong>Insistir</strong> activo: las listas muestran todos los hermanos y permiten guardar asignaciones aunque marquen aviso de regla.
                </span>
                <div className="flex items-center gap-3 shrink-0">
                  {violations.length > 0 && (
                    <button
                      type="button"
                      onClick={handleRepairSchedule}
                      className="font-semibold text-indigo-800 hover:underline"
                    >
                      Reparar según las reglas
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setAllowSpecialOverride(false)}
                    className="font-medium underline"
                  >
                    Volver a modo estricto
                  </button>
                </div>
              </div>
            )}

            {/* 1. Barra superior contextual estilo Google Docs / Slides encima de la hoja */}
            <SpecialMassContextToolbar
              design={activeDesign}
              selectedElement={selectedElement}
              onSelectElement={setSelectedElement}
              designHistory={designHistory}
              readOnly={designReadOnly}
              isGuestMode={isGuestMode}
              sidebarOpen={sidebarOpen}
              onToggleSidebar={() => setSidebarOpen((v) => !v)}
              onUnlockReadOnly={handleUnlockEdit}
              onChangeDesign={(nextDesign, presetId, reason) =>
                updateScheduleDesign(nextDesign, presetId, reason)
              }
              onUndoVersion={handleUndoDesign}
              onResetToOriginal={handleResetToOriginalDesign}
              hasCustomDesign={hasCustomDesign}
              onNotify={onNotify}
            />

            {/* Printable Special Liturgy Sheet styled dynamically via activeDesign */}
            {(() => {
              const headerFontCss = getFontCssStack(activeDesign.fontFamily);
              const subtitleFontCss = getFontCssStack(
                activeDesign.subtitleFontFamily ?? activeDesign.fontFamily,
              );
              const headingsFontCss = getFontCssStack(
                activeDesign.headingsFontFamily ?? activeDesign.fontFamily,
              );
              const bodyFontCss = getFontCssStack(
                activeDesign.tableFontFamily ??
                  activeDesign.bodyFontFamily ??
                  activeDesign.fontFamily,
              );
              const notesFontCss = getFontCssStack(
                activeDesign.notesFontFamily ??
                  activeDesign.bodyFontFamily ??
                  activeDesign.fontFamily,
              );
              const alignCls = (align?: SheetTextAlign) =>
                align === 'left'
                  ? 'text-left'
                  : align === 'right'
                    ? 'text-right'
                    : align === 'justify'
                      ? 'text-justify'
                      : 'text-center';
              const headerAlignCls = alignCls(activeDesign.headerAlign);
              const subtitleAlignCls = alignCls(
                activeDesign.subtitleAlign ?? activeDesign.headerAlign,
              );
              const headingsAlignCls = alignCls(activeDesign.headingsAlign ?? 'left');
              const tableAlignCls = alignCls(activeDesign.tableAlign ?? 'center');
              const notesAlignCls = alignCls(activeDesign.notesAlign ?? 'center');
              const titleLetterSpacing =
                activeDesign.letterSpacing === 'tight'
                  ? '-0.02em'
                  : activeDesign.letterSpacing === 'wide'
                    ? '0.09em'
                    : '0.02em';
              const sectionColor = activeDesign.sectionHeadingColor ?? activeDesign.titleColor;
              const headingsWeightCls =
                (activeDesign.headingsBold ?? true) ? 'font-bold' : 'font-normal';
              const headingsItalicCls = activeDesign.headingsItalic ? 'italic' : '';
              const headingsUnderlineCls =
                (activeDesign.headingsUnderline ?? true)
                  ? 'underline underline-offset-4 decoration-[1.25px]'
                  : '';
              const tableTextSize = activeDesign.tableSizePx ?? activeDesign.bodySizePx;
              const tableTextColor = activeDesign.tableTextColor ?? activeDesign.textColor;
              const tableWeightCls = activeDesign.tableBold ? 'font-bold' : '';
              const tableItalicCls = activeDesign.tableItalic ? 'italic' : '';
              const tableUnderlineCls = activeDesign.tableUnderline
                ? 'underline underline-offset-2'
                : '';
              const notesTextSize = activeDesign.notesSizePx ?? activeDesign.bodySizePx;
              const notesTextColor = activeDesign.notesColor ?? activeDesign.textColor;
              const notesWeightCls = activeDesign.notesBold ? 'font-bold' : '';
              const notesItalicCls = activeDesign.notesItalic ? 'italic' : '';
              const notesUnderlineCls = activeDesign.notesUnderline
                ? 'underline underline-offset-2'
                : '';
              const activeRingCls = (target: DesignElementTarget) =>
                selectedElement === target
                  ? 'ring-2 ring-indigo-500/45 bg-indigo-50/15 print:ring-0 print:bg-transparent rounded-sm transition-shadow'
                  : 'hover:ring-1 hover:ring-slate-300/70 print:hover:ring-0 rounded-sm transition-shadow';

              const paperPaddingCls =
                activeDesign.paperPaddingScale === 'compact'
                  ? 'px-4 py-5 md:px-6 md:py-6'
                  : activeDesign.paperPaddingScale === 'wide'
                    ? 'px-8 py-10 md:px-14 md:py-12'
                    : activeDesign.density === 'compact'
                      ? 'px-5 py-6 md:px-8 md:py-7'
                      : activeDesign.density === 'airy'
                        ? 'px-7 py-10 md:px-12 md:py-12'
                        : 'px-6 py-8 md:px-10 md:py-10';
              const getColumnSpans = (ratio?: SheetColumnRatio): [string, string] => {
                if (ratio === '50-50') return ['col-span-6', 'col-span-6'];
                if (ratio === '58-42') return ['col-span-7', 'col-span-5'];
                if (ratio === '35-65') return ['col-span-4', 'col-span-8'];
                return ['col-span-5', 'col-span-7'];
              };
              const [leftColSpan, rightColSpan] = getColumnSpans(activeDesign.columnRatio);

              const headerBlock = (
                <div
                  className={`${headerAlignCls} space-y-1.5 leading-tight rounded-sm transition-colors ${
                    activeDesign.headerStyle === 'framed-banner'
                      ? 'px-5 py-4 border'
                      : activeDesign.headerStyle === 'top-band'
                        ? 'px-5 py-4 border-t-4 border-b'
                        : ''
                  }`}
                  style={{
                    fontFamily: headerFontCss,
                    ...(activeDesign.headerStyle !== 'minimal'
                      ? {
                          backgroundColor: activeDesign.headerBgColor,
                          borderColor: activeDesign.borderColor,
                          borderTopColor:
                            activeDesign.headerStyle === 'top-band'
                              ? activeDesign.accentColor
                              : activeDesign.borderColor,
                        }
                      : {}),
                  }}
                >
                  {activeDesign.mottoTop.trim() && (
                    <p
                      className="font-bold tracking-normal"
                      style={{
                        fontSize: `${Math.max(11, tableTextSize - 2)}px`,
                        color: activeDesign.subtitleColor,
                      }}
                    >
                      {activeDesign.mottoTop}
                    </p>
                  )}

                  {activeDesign.badgeLabel?.trim() && (
                    <div className="pt-0.5">
                      <span
                        className="inline-block px-2.5 py-0.5 text-[10px] font-sans font-bold uppercase tracking-[0.16em] border rounded-sm"
                        style={{
                          color: activeDesign.accentColor,
                          borderColor: `${activeDesign.accentColor}66`,
                          backgroundColor: activeDesign.paperBgColor,
                        }}
                      >
                        {activeDesign.badgeLabel}
                      </span>
                    </div>
                  )}

                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedElement('title');
                    }}
                    title="Clic para editar formato del título en la barra superior"
                    className={`cursor-pointer px-1 -mx-1 ${activeRingCls('title')}`}
                  >
                    <input
                      type="text"
                      aria-label="Special Liturgy Sheet Title"
                      readOnly={isReadOnly}
                      value={activeSchedule.title}
                      onFocus={() => setSelectedElement('title')}
                      onChange={(e) => {
                        if (!guardWritable()) return;
                        onSaveSchedule({
                          ...activeSchedule,
                          title: e.target.value,
                          updatedAtIso: new Date().toISOString(),
                        });
                      }}
                      style={{
                        fontSize: `${activeDesign.titleSizePx}px`,
                        color: activeDesign.titleColor,
                        fontFamily: headerFontCss,
                        letterSpacing: titleLetterSpacing,
                      }}
                      className={`print:hidden w-full ${headerAlignCls} ${
                        activeDesign.titleBold ? 'font-bold' : 'font-normal'
                      } ${activeDesign.titleItalic ? 'italic' : ''} ${
                        (activeDesign.titleTransform ?? 'uppercase') === 'uppercase'
                          ? 'uppercase'
                          : ''
                      } ${
                        activeDesign.titleUnderline
                          ? 'underline underline-offset-4 decoration-[1.25px]'
                          : ''
                      } bg-transparent border border-transparent focus:outline-none ${
                        isReadOnly
                          ? 'cursor-pointer'
                          : 'hover:border-slate-300/70 focus:border-slate-400'
                      }`}
                    />
                    <h2
                      className={`hidden print:block w-full ${headerAlignCls} ${
                        activeDesign.titleBold ? 'font-bold' : 'font-normal'
                      } ${activeDesign.titleItalic ? 'italic' : ''} ${
                        (activeDesign.titleTransform ?? 'uppercase') === 'uppercase'
                          ? 'uppercase'
                          : ''
                      } ${
                        activeDesign.titleUnderline
                          ? 'underline underline-offset-4 decoration-[1.25px]'
                          : ''
                      }`}
                      style={{
                        fontSize: `${activeDesign.titleSizePx}px`,
                        color: activeDesign.titleColor,
                        fontFamily: headerFontCss,
                        letterSpacing: titleLetterSpacing,
                      }}
                    >
                      {activeSchedule.title}
                    </h2>
                  </div>

                  {/* Ornamental Divider Flourish */}
                  {activeDesign.flourishStyle === 'classic-cross' && (
                    <div
                      className={`flex pt-0.5 pb-1 ${
                        activeDesign.headerAlign === 'left'
                          ? 'justify-start'
                          : activeDesign.headerAlign === 'right'
                            ? 'justify-end'
                            : 'justify-center'
                      }`}
                      aria-hidden="true"
                    >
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
                          stroke={activeDesign.accentColor}
                          strokeWidth="0.9"
                          strokeOpacity="0.7"
                        />
                        <path
                          d="M162 9C168 4 174 4 180 9C186 14 192 14 198 9M180 3V15"
                          stroke={activeDesign.textColor}
                          strokeWidth="1.2"
                          strokeLinecap="round"
                        />
                        <circle cx="180" cy="9" r="2.2" fill={activeDesign.accentColor} />
                      </svg>
                    </div>
                  )}

                  {activeDesign.flourishStyle === 'double-rule' && (
                    <div
                      className={`w-72 max-w-full pt-1 pb-1.5 space-y-1 ${
                        activeDesign.headerAlign === 'left'
                          ? 'mr-auto'
                          : activeDesign.headerAlign === 'right'
                            ? 'ml-auto'
                            : 'mx-auto'
                      }`}
                      aria-hidden="true"
                    >
                      <div
                        className="h-[1.5px]"
                        style={{ backgroundColor: activeDesign.accentColor }}
                      />
                      <div
                        className="h-[0.5px] opacity-70"
                        style={{ backgroundColor: activeDesign.borderColor }}
                      />
                    </div>
                  )}

                  {activeDesign.flourishStyle === 'minimal-line' && (
                    <div
                      className={`w-44 max-w-full pt-1 pb-1.5 ${
                        activeDesign.headerAlign === 'left'
                          ? 'mr-auto'
                          : activeDesign.headerAlign === 'right'
                            ? 'ml-auto'
                            : 'mx-auto'
                      }`}
                      aria-hidden="true"
                    >
                      <div
                        className="h-[1.5px]"
                        style={{ backgroundColor: activeDesign.accentColor }}
                      />
                    </div>
                  )}

                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedElement('subtitle');
                    }}
                    title="Clic para editar formato del subtítulo en la barra superior"
                    className={`cursor-pointer px-1 -mx-1 ${activeRingCls('subtitle')}`}
                  >
                    {effectiveDocTabId === 'general' ? (
                      <>
                        <input
                          type="text"
                          aria-label="Special Liturgy Subtitle"
                          readOnly={isReadOnly}
                          value={activeSchedule.subtitle}
                          onFocus={() => setSelectedElement('subtitle')}
                          onChange={(e) => {
                            if (!guardWritable()) return;
                            onSaveSchedule({
                              ...activeSchedule,
                              subtitle: e.target.value,
                              updatedAtIso: new Date().toISOString(),
                            });
                          }}
                          style={{
                            fontSize: `${activeDesign.subtitleSizePx}px`,
                            color: activeDesign.subtitleColor,
                            fontFamily: subtitleFontCss,
                          }}
                          className={`print:hidden w-full ${subtitleAlignCls} ${
                            activeDesign.subtitleBold ? 'font-bold' : 'font-normal'
                          } ${activeDesign.subtitleItalic ?? true ? 'italic' : ''} ${
                            activeDesign.subtitleUnderline ? 'underline underline-offset-2' : ''
                          } bg-transparent border border-transparent focus:outline-none ${
                            isReadOnly
                              ? 'cursor-pointer'
                              : 'hover:border-slate-300/70 focus:border-slate-400'
                          }`}
                        />
                        <p
                          className={`hidden print:block w-full ${subtitleAlignCls} ${
                            activeDesign.subtitleBold ? 'font-bold' : 'font-normal'
                          } ${activeDesign.subtitleItalic ?? true ? 'italic' : ''} ${
                            activeDesign.subtitleUnderline ? 'underline underline-offset-2' : ''
                          }`}
                          style={{
                            fontSize: `${activeDesign.subtitleSizePx}px`,
                            color: activeDesign.subtitleColor,
                            fontFamily: subtitleFontCss,
                          }}
                        >
                          {activeSchedule.subtitle}
                        </p>
                      </>
                    ) : (
                      <p
                        className={`w-full ${subtitleAlignCls} ${
                          activeDesign.subtitleBold ? 'font-bold' : 'font-normal'
                        } ${activeDesign.subtitleItalic ?? true ? 'italic' : ''} ${
                          activeDesign.subtitleUnderline ? 'underline underline-offset-2' : ''
                        }`}
                        style={{
                          fontSize: `${activeDesign.subtitleSizePx}px`,
                          color: activeDesign.subtitleColor,
                          fontFamily: subtitleFontCss,
                        }}
                      >
                        {displayedSubtitle}
                      </p>
                    )}
                  </div>
                </div>
              );

              const leftSectionsMap: Record<SpecialLeftSectionKey, ReactNode> = {
                homily: (
                  <div
                    key="homily"
                    className={`space-y-1 ${
                      isSingleDayView && displayedHomilies.length === 0
                        ? 'print:hidden'
                        : ''
                    }`}
                  >
                    <div className={`flex items-center justify-between gap-2 pb-1 ${headingsAlignCls}`}>
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedElement('headings');
                        }}
                        title="Clic para editar formato de encabezados de sección"
                        className={`flex-1 cursor-pointer ${headingsAlignCls} ${headingsWeightCls} ${headingsItalicCls} ${headingsUnderlineCls} ${activeRingCls('headings')}`}
                        style={{
                          fontSize: `${activeDesign.headingSizePx}px`,
                          color: sectionColor,
                          fontFamily: headingsFontCss,
                          textDecorationColor: activeDesign.accentColor,
                        }}
                      >
                        {sExp.homily}
                      </span>
                      {!isReadOnly && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!guardWritable()) return;
                            onSaveSchedule({
                              ...activeSchedule,
                              homilies: [
                                ...activeSchedule.homilies,
                                {
                                  id: `xmas-hom-${Date.now()}`,
                                  date: focusedDay?.isoDate ?? activeSchedule.startDate,
                                  priest: 'T.B.D.',
                                },
                              ],
                              updatedAtIso: new Date().toISOString(),
                            });
                          }}
                          className="no-print inline-flex items-center gap-1 text-[11px] font-sans font-medium text-indigo-700 hover:underline"
                        >
                          <CalendarPlus className="w-3 h-3" />
                          Añadir
                        </button>
                      )}
                    </div>

                    {displayedHomilies.length === 0 ? (
                      <div className="print:hidden text-[14px] italic opacity-55">
                        {isSingleDayView
                          ? 'Sin homilía este día'
                          : 'Sin homilías programadas'}
                      </div>
                    ) : (
                      displayedHomilies.map((h) => (
                        <div
                          key={h.id}
                          className="group flex items-center justify-between gap-2"
                          style={{ fontSize: `${activeDesign.bodySizePx}px` }}
                        >
                          <label
                            className={`relative font-bold tabular-nums shrink-0 ${
                              isReadOnly ? 'cursor-default' : 'cursor-pointer'
                            }`}
                          >
                            <span className={isReadOnly ? '' : 'hover:underline'}>
                              {formatHomilyDateLabel(h.date, language)}
                            </span>
                            {!isReadOnly && (
                              <input
                                type="date"
                                value={h.date}
                                min={activeSchedule.startDate}
                                max={activeSchedule.endDate}
                                onChange={(e) => {
                                  if (!guardWritable() || !e.target.value) return;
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
                            )}
                          </label>
                          <div className="flex items-center gap-1 flex-1 min-w-0">
                            <select
                              aria-label={`Homily priest ${h.date}`}
                              disabled={isReadOnly}
                              value={h.priest}
                              onChange={(e) => {
                                if (!guardWritable()) return;
                                onSaveSchedule({
                                  ...activeSchedule,
                                  homilies: activeSchedule.homilies.map((item) =>
                                    item.id === h.id
                                      ? { ...item, priest: e.target.value }
                                      : item,
                                  ),
                                  updatedAtIso: new Date().toISOString(),
                                });
                              }}
                              style={{
                                fontSize: `${activeDesign.bodySizePx}px`,
                                color: activeDesign.textColor,
                              }}
                              className={`print:hidden w-full bg-transparent border border-transparent px-1 py-0.5 focus:outline-none appearance-none ${
                                isReadOnly
                                  ? 'cursor-default'
                                  : 'hover:border-slate-300 focus:border-slate-500 cursor-pointer'
                              }`}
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
                            <span
                              className="hidden print:inline-block w-full px-1 py-0.5"
                              style={{
                                fontSize: `${activeDesign.bodySizePx}px`,
                                color: activeDesign.textColor,
                              }}
                            >
                              {h.priest}
                            </span>
                            {!isReadOnly && (
                              <button
                                type="button"
                                aria-label="Eliminar homilía"
                                onClick={() => {
                                  if (!guardWritable()) return;
                                  onSaveSchedule({
                                    ...activeSchedule,
                                    homilies: activeSchedule.homilies.filter(
                                      (item) => item.id !== h.id,
                                    ),
                                    updatedAtIso: new Date().toISOString(),
                                  });
                                }}
                                className="no-print opacity-0 group-hover:opacity-100 text-slate-400 hover:text-rose-600 font-sans text-xs px-1"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                ),
                group: focusedDay ? (
                  <div key="group" className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedElement('headings');
                        }}
                        title="Clic para editar formato de encabezados de sección"
                        className={`cursor-pointer ${headingsWeightCls} ${headingsItalicCls} ${headingsUnderlineCls} ${activeRingCls('headings')}`}
                        style={{
                          fontSize: `${activeDesign.headingSizePx}px`,
                          color: sectionColor,
                          fontFamily: headingsFontCss,
                          textDecorationColor: activeDesign.accentColor,
                        }}
                      >
                        {sExp.altarServers}
                      </span>
                      <span className="no-print text-[11px] font-sans text-indigo-800 font-medium">
                        {translateWeekdayLabel(focusedDay.weekdayLabel, language)} {focusedDay.dayNumber} ·{' '}
                        {focusedGroup?.label ?? ''}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div
                        className="font-bold pb-0.5 underline underline-offset-4 decoration-[1.25px]"
                        style={{
                          fontSize: `${Math.max(15, activeDesign.headingSizePx - 1)}px`,
                          color: activeDesign.subtitleColor,
                        }}
                      >
                        {sExp.community}
                      </div>

                      {/* Cross-Bearer */}
                      <div className="grid grid-cols-12 items-center">
                        <span className="col-span-5 font-bold">{sExp.crossBearer}</span>
                        <div className="col-span-7">
                          <select
                            aria-label="Cross-Bearer"
                            disabled={isReadOnly}
                            value={toCanonSelectVal(focusedDay.crossBearer)}
                            onChange={(e) =>
                              handleAssignDayRole(
                                focusedDay,
                                'crossBearer',
                                e.target.value,
                              )
                            }
                            style={{
                              fontSize: `${activeDesign.bodySizePx}px`,
                              color: activeDesign.textColor,
                            }}
                            className={`print:hidden w-full bg-transparent border border-transparent px-1 py-0.5 focus:outline-none appearance-none ${
                              isReadOnly
                                ? 'cursor-default'
                                : 'hover:border-slate-300 focus:border-slate-500 cursor-pointer'
                            }`}
                          >
                            <option value=""> </option>
                            {getEligibleOptionsForDay(
                              activeSchedule,
                              focusedDay,
                              'crossBearer',
                              focusedDay.crossBearer,
                            ).map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <span
                            className="hidden print:inline-block w-full px-1 py-0.5"
                            style={{
                              fontSize: `${activeDesign.bodySizePx}px`,
                              color: activeDesign.textColor,
                            }}
                          >
                            {focusedDay.crossBearer.trim()
                              ? formatSheetName(
                                  resolveCanonicalBrotherName(
                                    focusedDay.crossBearer,
                                    effectiveBrothers,
                                  ) ?? focusedDay.crossBearer,
                                )
                              : ''}
                          </span>
                        </div>
                      </div>

                      {/* Altar Server 1 & 2 from the day's Group */}
                      <div className="grid grid-cols-12 items-center">
                        <span className="col-span-5 font-bold">{sExp.altarServer}</span>
                        <span className="col-span-7 px-1 py-0.5">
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
                        <span className="col-span-5 font-bold">{sExp.altarServer}</span>
                        <span className="col-span-7 px-1 py-0.5">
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
                        <span className="col-span-5 font-bold">{sExp.thurifer}</span>
                        <div className="col-span-7">
                          <select
                            aria-label="Thurifer"
                            disabled={isReadOnly}
                            value={toCanonSelectVal(focusedDay.thurifer)}
                            onChange={(e) =>
                              handleAssignDayRole(
                                focusedDay,
                                'thurifer',
                                e.target.value,
                              )
                            }
                            style={{
                              fontSize: `${activeDesign.bodySizePx}px`,
                              color: activeDesign.textColor,
                            }}
                            className={`print:hidden w-full bg-transparent border border-transparent px-1 py-0.5 focus:outline-none appearance-none ${
                              isReadOnly
                                ? 'cursor-default'
                                : 'hover:border-slate-300 focus:border-slate-500 cursor-pointer'
                            }`}
                          >
                            <option value=""> </option>
                            {getEligibleOptionsForDay(
                              activeSchedule,
                              focusedDay,
                              'thurifer',
                              focusedDay.thurifer,
                            ).map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                          <span
                            className="hidden print:inline-block w-full px-1 py-0.5"
                            style={{
                              fontSize: `${activeDesign.bodySizePx}px`,
                              color: activeDesign.textColor,
                            }}
                          >
                            {focusedDay.thurifer.trim()
                              ? formatSheetName(
                                  resolveCanonicalBrotherName(
                                    focusedDay.thurifer,
                                    effectiveBrothers,
                                  ) ?? focusedDay.thurifer,
                                )
                              : ''}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : null,
                gifts: focusedDay ? (
                  <div key="gifts" className="space-y-0.5">
                    <div className="grid grid-cols-12 items-center">
                      <span
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedElement('headings');
                        }}
                        className={`col-span-5 cursor-pointer ${headingsWeightCls} ${headingsItalicCls} ${activeRingCls('headings')}`}
                        style={{
                          fontSize: `${Math.max(14, activeDesign.headingSizePx - 1)}px`,
                          color: sectionColor,
                          fontFamily: headingsFontCss,
                        }}
                      >
                        <span
                          className={headingsUnderlineCls}
                          style={{ textDecorationColor: activeDesign.accentColor }}
                        >
                          {sExp.gifts}
                        </span>
                      </span>
                      <div className="col-span-7">
                        <select
                          aria-label="Gifts 1"
                          disabled={isReadOnly}
                          value={toCanonSelectVal(focusedDay.gifts[0])}
                          onChange={(e) =>
                            handleAssignDayRole(focusedDay, 'gift0', e.target.value)
                          }
                          style={{
                            fontSize: `${activeDesign.bodySizePx}px`,
                            color: activeDesign.textColor,
                          }}
                          className={`print:hidden w-full bg-transparent border border-transparent px-1 py-0.5 focus:outline-none appearance-none ${
                            isReadOnly
                              ? 'cursor-default'
                              : 'hover:border-slate-300 focus:border-slate-500 cursor-pointer'
                          }`}
                        >
                          <option value=""> </option>
                          {getEligibleOptionsForDay(
                            activeSchedule,
                            focusedDay,
                            'gift0',
                            focusedDay.gifts[0],
                          ).map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <span
                          className="hidden print:inline-block w-full px-1 py-0.5"
                          style={{
                            fontSize: `${activeDesign.bodySizePx}px`,
                            color: activeDesign.textColor,
                          }}
                        >
                          {focusedDay.gifts[0]?.trim()
                            ? formatSheetName(
                                resolveCanonicalBrotherName(
                                  focusedDay.gifts[0],
                                  effectiveBrothers,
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
                          disabled={isReadOnly}
                          value={toCanonSelectVal(focusedDay.gifts[1])}
                          onChange={(e) =>
                            handleAssignDayRole(focusedDay, 'gift1', e.target.value)
                          }
                          style={{
                            fontSize: `${activeDesign.bodySizePx}px`,
                            color: activeDesign.textColor,
                          }}
                          className={`print:hidden w-full bg-transparent border border-transparent px-1 py-0.5 focus:outline-none appearance-none ${
                            isReadOnly
                              ? 'cursor-default'
                              : 'hover:border-slate-300 focus:border-slate-500 cursor-pointer'
                          }`}
                        >
                          <option value=""> </option>
                          {getEligibleOptionsForDay(
                            activeSchedule,
                            focusedDay,
                            'gift1',
                            focusedDay.gifts[1],
                          ).map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <span
                          className="hidden print:inline-block w-full px-1 py-0.5"
                          style={{
                            fontSize: `${activeDesign.bodySizePx}px`,
                            color: activeDesign.textColor,
                          }}
                        >
                          {focusedDay.gifts[1]?.trim()
                            ? formatSheetName(
                                resolveCanonicalBrotherName(
                                  focusedDay.gifts[1],
                                  effectiveBrothers,
                                ) ?? focusedDay.gifts[1],
                              )
                            : ''}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : null,
              };

              const effectiveLeftOrder = activeDesign.specialLeftOrder?.length
                ? [
                    ...activeDesign.specialLeftOrder,
                    ...DEFAULT_SPECIAL_LEFT_ORDER.filter(
                      (k) => !activeDesign.specialLeftOrder?.includes(k),
                    ),
                  ]
                : DEFAULT_SPECIAL_LEFT_ORDER;

              const leftColumnElement = (
                <div
                  key="special-services-col"
                  className={`${leftColSpan} ${
                    activeDesign.density === 'compact'
                      ? 'space-y-4'
                      : activeDesign.density === 'airy'
                        ? 'space-y-7'
                        : 'space-y-6'
                  }`}
                >
                  {effectiveLeftOrder.map((secKey) => leftSectionsMap[secKey])}
                </div>
              );

              const rightColumnElement = (
                <div
                  key="special-readers-col"
                  onClick={() => setSelectedElement('table')}
                  className={`${rightColSpan} space-y-2 ${tableAlignCls} ${tableWeightCls} ${tableItalicCls} ${tableUnderlineCls} ${activeRingCls('table')}`}
                  style={{ fontFamily: bodyFontCss, color: tableTextColor }}
                >
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedElement('headings');
                    }}
                    title="Clic para editar formato de encabezados de sección"
                    className={`cursor-pointer pb-1 ${headingsAlignCls} ${headingsWeightCls} ${headingsItalicCls} ${headingsUnderlineCls} ${activeRingCls('headings')}`}
                    style={{
                      fontSize: `${activeDesign.headingSizePx}px`,
                      color: sectionColor,
                      fontFamily: headingsFontCss,
                      textDecorationColor: activeDesign.accentColor,
                    }}
                  >
                    {sExp.readers}
                  </div>

                  <div
                    className={
                      activeDesign.density === 'compact'
                        ? 'space-y-0.5'
                        : activeDesign.density === 'airy'
                          ? 'space-y-2'
                          : 'space-y-1'
                    }
                    style={{ fontSize: `${tableTextSize}px` }}
                  >
                    {visibleDays.map((day) => {
                      const isFocused = focusedDay?.isoDate === day.isoDate;
                      const markerIdx = getDayIndexForMarker(day.weekdayLabel, day.isoDate);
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
                          onClick={(e) => {
                            e.stopPropagation();
                            setFocusedDayIso(day.isoDate);
                            setSelectedElement('table');
                          }}
                          style={
                            isFocused
                              ? { backgroundColor: activeDesign.tableTintColor }
                              : undefined
                          }
                          className={`rounded px-1.5 py-0.5 transition-colors cursor-pointer ${
                            isFocused ? 'print:bg-transparent' : 'hover:opacity-95'
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <span className="w-[82px] shrink-0 font-bold leading-snug">
                              {translateWeekdayLabel(day.weekdayLabel, language)}
                            </span>
                            <span className="w-[24px] shrink-0 font-bold text-center tabular-nums leading-snug">
                              {day.dayNumber}
                            </span>
                            <div className="flex-1 min-w-0 space-y-0.5">
                              {day.feastLabel && (
                                <div
                                  className="italic font-bold leading-tight"
                                  style={{
                                    fontSize: `${Math.max(12, activeDesign.bodySizePx - 1)}px`,
                                    color: activeDesign.titleColor,
                                  }}
                                >
                                  <span
                                    className="border-b border-dotted"
                                    style={{ borderColor: activeDesign.accentColor }}
                                  >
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
                                  disabled={isReadOnly}
                                  value={toCanonSelectVal(day.reader1)}
                                  onChange={(e) =>
                                    handleAssignDayRole(day, 'reader1', e.target.value)
                                  }
                                  style={{
                                    fontSize: `${activeDesign.bodySizePx}px`,
                                    color: activeDesign.textColor,
                                  }}
                                  className={`print:hidden flex-1 min-w-0 bg-transparent border border-transparent px-1 py-0.5 focus:outline-none appearance-none ${
                                    isReadOnly
                                      ? 'cursor-default'
                                      : 'hover:border-slate-300 focus:border-slate-500 cursor-pointer'
                                  }`}
                                >
                                  <option value=""> </option>
                                  {opts1.map((opt) => (
                                    <option
                                      key={opt.value}
                                      value={opt.value}
                                    >
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                                <span
                                  className="hidden print:inline-block flex-1 min-w-0 px-1 py-0.5"
                                  style={{
                                    fontSize: `${activeDesign.bodySizePx}px`,
                                    color: activeDesign.textColor,
                                  }}
                                >
                                  {day.reader1.trim()
                                    ? formatReaderDisplayLabel(
                                        formatSheetName(
                                          resolveCanonicalBrotherName(
                                            day.reader1,
                                            effectiveBrothers,
                                          ) ?? day.reader1,
                                        ),
                                        markerIdx,
                                      )
                                    : ''}
                                </span>
                                <select
                                  aria-label={`Grupo ${day.weekdayLabel} ${day.dayNumber}`}
                                  disabled={isReadOnly}
                                  value={day.groupId}
                                  onChange={(e) =>
                                    handleDayGroupChange(day.isoDate, e.target.value)
                                  }
                                  className={`no-print w-[108px] shrink-0 border border-slate-200 rounded px-1.5 py-0.5 font-sans text-[11px] focus:outline-none ${
                                    isReadOnly
                                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                      : 'bg-white text-slate-700 focus:border-indigo-600'
                                  }`}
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
                                    disabled={isReadOnly}
                                    value={toCanonSelectVal(day.reader2)}
                                    onChange={(e) =>
                                      handleAssignDayRole(day, 'reader2', e.target.value)
                                    }
                                    style={{
                                      fontSize: `${activeDesign.bodySizePx}px`,
                                      color: activeDesign.textColor,
                                    }}
                                    className={`print:hidden w-full bg-transparent border border-transparent px-1 py-0.5 focus:outline-none appearance-none ${
                                      isReadOnly
                                        ? 'cursor-default'
                                        : 'hover:border-slate-300 focus:border-slate-500 cursor-pointer'
                                    }`}
                                  >
                                    <option value=""> </option>
                                    {opts2.map((opt) => (
                                      <option
                                        key={opt.value}
                                        value={opt.value}
                                      >
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                  <span
                                    className="hidden print:inline-block w-full px-1 py-0.5"
                                    style={{
                                      fontSize: `${activeDesign.bodySizePx}px`,
                                      color: activeDesign.textColor,
                                    }}
                                  >
                                    {day.reader2.trim()
                                      ? formatSheetName(
                                          resolveCanonicalBrotherName(
                                            day.reader2,
                                            effectiveBrothers,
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
              );

              const twoColumnBlock = (
                <div
                  onClick={() => setSelectedElement('table')}
                  className={`${
                    isPhoneMode
                      ? 'flex flex-col gap-5 pt-3'
                      : isTabletMode
                        ? 'grid grid-cols-12 gap-5 pt-3 items-start'
                        : 'grid grid-cols-12 gap-8 pt-3 items-start'
                  } ${tableWeightCls} ${tableItalicCls} ${tableUnderlineCls}`}
                  style={{ fontSize: `${tableTextSize}px`, fontFamily: bodyFontCss, color: tableTextColor }}
                >
                  {activeDesign.swapColumns
                    ? [rightColumnElement, leftColumnElement]
                    : [leftColumnElement, rightColumnElement]}
                </div>
              );

              const dailyMatrixBlock =
                !isSingleDayView && showDailyMatrix ? (
                  <div
                    onClick={() => setSelectedElement('table')}
                    className={`pt-4 border-t space-y-2 cursor-pointer ${activeRingCls('table')}`}
                    style={{ borderColor: activeDesign.borderColor, fontFamily: bodyFontCss }}
                  >
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedElement('headings');
                      }}
                      className={`${headingsAlignCls} ${headingsWeightCls} ${headingsItalicCls} ${headingsUnderlineCls} ${activeRingCls('headings')}`}
                      style={{
                        fontSize: `${Math.max(14, activeDesign.headingSizePx - 1)}px`,
                        color: sectionColor,
                        fontFamily: headingsFontCss,
                        textDecorationColor: activeDesign.accentColor,
                      }}
                    >
                      {sExp.dailyAssignmentsTitle}
                    </div>
                    <div className="overflow-x-auto">
                    <table
                      className={`w-full border-collapse leading-snug ${tableAlignCls} ${tableWeightCls} ${tableItalicCls} ${tableUnderlineCls} ${
                        activeDesign.showMatrixBorder ? 'border' : ''
                      }`}
                      style={{
                        fontSize: `${Math.max(11, tableTextSize - 1)}px`,
                        color: tableTextColor,
                        ...(activeDesign.showMatrixBorder
                          ? { borderColor: activeDesign.borderColor }
                          : {}),
                      }}
                    >
                      <thead>
                        <tr
                          className="border-b text-left font-bold"
                          style={{
                            borderColor: activeDesign.borderColor,
                            backgroundColor: activeDesign.tableTintColor,
                          }}
                        >
                          <th className="py-1.5 px-2">{sExp.day}</th>
                          <th className="py-1.5 px-2">{sExp.group}</th>
                          <th className="py-1.5 px-2">{sExp.altarServers} (2)</th>
                          <th className="py-1.5 px-2">{sExp.gifts} (2)</th>
                          <th className="py-1.5 px-2">{sExp.crossBearer} &amp; {sExp.thurifer}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visibleDays.map((day, rowIdx) => {
                          const grp = groupById.get(day.groupId);
                          const fmtDayBro = (raw: string) =>
                            raw.trim()
                              ? formatSheetName(
                                  resolveCanonicalBrotherName(raw, effectiveBrothers) ?? raw,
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
                          const isRowFocused = focusedDay?.isoDate === day.isoDate;

                          return (
                            <tr
                              key={`mat-${day.isoDate}`}
                              onClick={() => setFocusedDayIso(day.isoDate)}
                              style={{
                                borderBottom: `1px solid ${activeDesign.borderColor}66`,
                                backgroundColor: isRowFocused
                                  ? activeDesign.tableTintColor
                                  : rowIdx % 2 === 1 && activeDesign.showMatrixBorder
                                    ? `${activeDesign.tableTintColor}88`
                                    : undefined,
                              }}
                              className={isRowFocused ? 'print:bg-transparent' : ''}
                            >
                              <td className="py-1 px-2 font-bold whitespace-nowrap tabular-nums">
                                {translateWeekdayLabel(day.weekdayLabel, language).slice(0, 3)} {day.dayNumber}
                                {day.feastLabel ? (
                                  <div
                                    className="text-[11px] font-normal italic max-w-[115px] truncate"
                                    style={{ color: activeDesign.subtitleColor }}
                                  >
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
                                      resolveCanonicalBrotherName(a, effectiveBrothers) ?? a,
                                    ),
                                  )
                                  .join(' · ') || '—'}
                              </td>
                              <td className="py-1 px-2">
                                <div className="print:hidden space-y-0.5">
                                  <select
                                    aria-label={`Gifts 1 ${day.isoDate}`}
                                    disabled={isReadOnly}
                                    value={toCanonSelectVal(day.gifts[0])}
                                    onChange={(e) =>
                                      handleAssignDayRole(day, 'gift0', e.target.value)
                                    }
                                    style={{ color: activeDesign.textColor }}
                                    className={`w-full bg-transparent border border-transparent px-0.5 text-[12.5px] focus:outline-none appearance-none ${
                                      isReadOnly
                                        ? 'cursor-default'
                                        : 'hover:border-slate-300 cursor-pointer'
                                    }`}
                                  >
                                    <option value="">—</option>
                                    {g0Opts.map((opt) => (
                                      <option
                                        key={opt.value}
                                        value={opt.value}
                                      >
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                  <select
                                    aria-label={`Gifts 2 ${day.isoDate}`}
                                    disabled={isReadOnly}
                                    value={toCanonSelectVal(day.gifts[1])}
                                    onChange={(e) =>
                                      handleAssignDayRole(day, 'gift1', e.target.value)
                                    }
                                    style={{ color: activeDesign.textColor }}
                                    className={`w-full bg-transparent border border-transparent px-0.5 text-[12.5px] focus:outline-none appearance-none ${
                                      isReadOnly
                                        ? 'cursor-default'
                                        : 'hover:border-slate-300 cursor-pointer'
                                    }`}
                                  >
                                    <option value="">—</option>
                                    {g1Opts.map((opt) => (
                                      <option
                                        key={opt.value}
                                        value={opt.value}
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
                              <td className="py-1 px-2">
                                <div className="print:hidden space-y-0.5">
                                  <select
                                    aria-label={`Cross-Bearer ${day.isoDate}`}
                                    disabled={isReadOnly}
                                    value={toCanonSelectVal(day.crossBearer)}
                                    onChange={(e) =>
                                      handleAssignDayRole(
                                        day,
                                        'crossBearer',
                                        e.target.value,
                                      )
                                    }
                                    style={{ color: activeDesign.textColor }}
                                    className={`w-full bg-transparent border border-transparent px-0.5 text-[12.5px] focus:outline-none appearance-none ${
                                      isReadOnly
                                        ? 'cursor-default'
                                        : 'hover:border-slate-300 cursor-pointer'
                                    }`}
                                  >
                                    <option value="">Cross: —</option>
                                    {cbOpts.map((opt) => (
                                      <option
                                        key={opt.value}
                                        value={opt.value}
                                      >
                                        CB: {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                  <select
                                    aria-label={`Thurifer ${day.isoDate}`}
                                    disabled={isReadOnly}
                                    value={toCanonSelectVal(day.thurifer)}
                                    onChange={(e) =>
                                      handleAssignDayRole(
                                        day,
                                        'thurifer',
                                        e.target.value,
                                      )
                                    }
                                    style={{ color: activeDesign.textColor }}
                                    className={`w-full bg-transparent border border-transparent px-0.5 text-[12.5px] focus:outline-none appearance-none ${
                                      isReadOnly
                                        ? 'cursor-default'
                                        : 'hover:border-slate-300 cursor-pointer'
                                    }`}
                                  >
                                    <option value="">Thur: —</option>
                                    {thOpts.map((opt) => (
                                      <option
                                        key={opt.value}
                                        value={opt.value}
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
                  </div>
                ) : null;

              const notesBlock = (
                <div
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedElement('notes');
                  }}
                  title="Clic para editar formato de las notas en la barra superior"
                  className={`pt-4 space-y-2 cursor-pointer px-1 -mx-1 ${notesAlignCls} ${activeRingCls('notes')}`}
                >
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedElement('headings');
                    }}
                    className={`cursor-pointer ${headingsAlignCls} ${headingsWeightCls} ${headingsItalicCls} ${headingsUnderlineCls} ${activeRingCls('headings')}`}
                    style={{
                      fontSize: `${activeDesign.headingSizePx}px`,
                      color: sectionColor,
                      fontFamily: headingsFontCss,
                      textDecorationColor: activeDesign.accentColor,
                    }}
                  >
                    {sExp.notes}
                  </div>
                  <textarea
                    aria-label="Special Mass Notes"
                    readOnly={isReadOnly}
                    rows={Math.max(3, activeSchedule.notes.split('\n').length + 1)}
                    value={activeSchedule.notes}
                    onFocus={() => setSelectedElement('notes')}
                    onChange={(e) => {
                      if (!guardWritable()) return;
                      onSaveSchedule({
                        ...activeSchedule,
                        notes: e.target.value,
                        updatedAtIso: new Date().toISOString(),
                      });
                    }}
                    style={{
                      fontSize: `${Math.max(11, notesTextSize)}px`,
                      color: notesTextColor,
                      fontFamily: notesFontCss,
                    }}
                    className={`print:hidden w-full ${notesAlignCls} ${notesWeightCls} ${notesItalicCls} ${notesUnderlineCls} leading-relaxed bg-transparent border border-transparent focus:outline-none resize-none ${
                      isReadOnly
                        ? 'cursor-pointer'
                        : 'hover:border-slate-300/70 focus:border-slate-400'
                    }`}
                  />
                  <div
                    className={`hidden print:block w-full ${notesAlignCls} ${notesWeightCls} ${notesItalicCls} ${notesUnderlineCls} leading-relaxed whitespace-pre-wrap`}
                    style={{
                      fontSize: `${Math.max(11, notesTextSize)}px`,
                      color: notesTextColor,
                      fontFamily: notesFontCss,
                    }}
                  >
                    {activeSchedule.notes}
                  </div>
                  {activeDesign.mottoBottom.trim() && (
                    <p
                      className={`font-bold pt-1 ${headerAlignCls}`}
                      style={{
                        fontSize: `${Math.max(12, notesTextSize - 1)}px`,
                        color: activeDesign.subtitleColor,
                        fontFamily: headerFontCss,
                      }}
                    >
                      {activeDesign.mottoBottom}
                    </p>
                  )}
                </div>
              );

              const notesAtTop = activeDesign.notesPosition === 'top';
              const matrixPos = activeDesign.specialMatrixPosition ?? 'middle';

              return (
                <div
                  className={`print-sheet print-design-frame overflow-x-auto transition-colors ${paperPaddingCls}`}
                  style={{
                    fontFamily: bodyFontCss,
                    backgroundColor: activeDesign.paperBgColor,
                    color: activeDesign.textColor,
                    borderRadius:
                      activeDesign.borderRadiusPx !== undefined
                        ? `${activeDesign.borderRadiusPx}px`
                        : '2px',
                    borderStyle:
                      activeDesign.borderStyle === 'none'
                        ? 'none'
                        : activeDesign.borderStyle === 'double'
                          ? 'double'
                          : 'solid',
                    borderWidth:
                      activeDesign.borderStyle === 'none'
                        ? '0px'
                        : activeDesign.borderStyle === 'double'
                          ? '4px'
                          : activeDesign.borderStyle === 'ornate'
                            ? '2px'
                            : '1px',
                    borderColor: activeDesign.borderColor,
                    boxShadow:
                      activeDesign.borderStyle === 'ornate'
                        ? `inset 0 0 0 4px ${activeDesign.paperBgColor}, inset 0 0 0 6px ${activeDesign.accentColor}40`
                        : undefined,
                  }}
                >
                  <div
                    className={`min-w-[600px] max-w-[820px] mx-auto ${
                      activeDesign.density === 'compact'
                        ? 'space-y-3.5'
                        : activeDesign.density === 'airy'
                          ? 'space-y-7'
                          : 'space-y-5'
                    }`}
                  >
                    {headerBlock}
                    {notesAtTop && notesBlock}
                    {matrixPos === 'above' && dailyMatrixBlock}
                    {twoColumnBlock}
                    {matrixPos === 'middle' && dailyMatrixBlock}
                    {!notesAtTop && notesBlock}
                    {matrixPos === 'bottom' && dailyMatrixBlock}
                  </div>
                </div>
              );
            })()}
          </>
        )}
      </div>

      {/* 2. Panel lateral derecho de Temas y Estilo (estilo Slides / Canva) */}
      {sidebarOpen && activeSchedule && (
        <SpecialMassThemesSidebar
          design={activeDesign}
          activePresetId={activePresetId}
          designHistory={designHistory}
          scheduleTitle={activeSchedule.title}
          daysCount={activeSchedule.days.length}
          presets={designPresets}
          readOnly={designReadOnly}
          isGuestMode={isGuestMode}
          guestOwnedPresetIds={guestOwnedPresetIds}
          onUnlockReadOnly={handleUnlockEdit}
          onChangeDesign={(nextDesign, presetId, reason) =>
            updateScheduleDesign(nextDesign, presetId, reason)
          }
          onSavePreset={onSaveDesignPreset}
          onDeletePreset={onDeleteDesignPreset}
          onRestoreVersion={handleRestoreDesignVersion}
          onSaveCheckpoint={handleSaveDesignCheckpoint}
          onNotify={onNotify}
        />
      )}
      </div>

      {pendingSpecialConflict && activeSchedule && (() => {
        const cm = EXTRA_UI_STRINGS[language].conflictModal;
        const { dayIso, brotherName, desiredField, usages } = pendingSpecialConflict;
        const dayObj = activeSchedule.days.find((d) => d.isoDate === dayIso);
        const grp = dayObj
          ? activeSchedule.groups.find((g) => g.id === dayObj.groupId)
          : undefined;
        const desiredLabel = formatSpecialFieldLabel(desiredField, grp?.label);
        const keepNormSet = new Set([normalizeLiturgyName(brotherName)]);

        const slotViews = usages.map((u, idx) => ({
          key: String(idx),
          label: u.label,
          isSharedGroup: u.isSharedGroup,
          replacementOptions: getSpecialFieldReplacementOptions(
            applySpecialFieldValue(
              applySpecialFieldValue(activeSchedule, dayIso, desiredField, brotherName),
              dayIso,
              u.field,
              '',
            ),
            dayIso,
            u.field,
            effectiveBrothers,
            effectiveRules,
            keepNormSet,
          ),
        }));
        const desiredReplacementOptions = getSpecialFieldReplacementOptions(
          applySpecialFieldValue(activeSchedule, dayIso, desiredField, ''),
          dayIso,
          desiredField,
          effectiveBrothers,
          effectiveRules,
          keepNormSet,
        );

        return (
          <ConflictResolutionModal
            brotherName={brotherName}
            desiredLabel={desiredLabel}
            conflictingSlots={slotViews}
            desiredReplacementOptions={desiredReplacementOptions}
            allowKeepBoth={true}
            onAutoResolve={(keepChoice) => {
              if (keepChoice === 'new') {
                const res = resolveSpecialConflictAuto(
                  activeSchedule,
                  dayIso,
                  desiredField,
                  brotherName,
                  usages.map((u) => u.field),
                  effectiveBrothers,
                  effectiveRules,
                );
                onSaveSchedule(res.schedule);
                const summary = res.replacements
                  .map((r) => `${r.label} → ${r.replacement || cm.noReplacementNotice}`)
                  .join(' · ');
                onNotify?.(`${cm.autoResolvedPrefix} ${summary}`);
              } else {
                const res = resolveSpecialConflictAuto(
                  activeSchedule,
                  dayIso,
                  usages[0].field,
                  brotherName,
                  [desiredField],
                  effectiveBrothers,
                  effectiveRules,
                );
                onSaveSchedule(res.schedule);
                const summary = res.replacements
                  .map((r) => `${r.label} → ${r.replacement || cm.noReplacementNotice}`)
                  .join(' · ');
                onNotify?.(`${cm.autoResolvedPrefix} ${summary}`);
              }
              setPendingSpecialConflict(null);
            }}
            onManualResolve={(keepChoice, manualReplacements) => {
              if (keepChoice === 'new') {
                let next = applySpecialFieldValue(
                  activeSchedule,
                  dayIso,
                  desiredField,
                  brotherName,
                );
                usages.forEach((u, idx) => {
                  next = applySpecialFieldValue(
                    next,
                    dayIso,
                    u.field,
                    manualReplacements[String(idx)] ?? '',
                  );
                });
                onSaveSchedule(next);
              } else {
                const rep = manualReplacements['__desired__'] ?? '';
                onSaveSchedule(
                  applySpecialFieldValue(activeSchedule, dayIso, desiredField, rep),
                );
              }
              onNotify?.(cm.manualResolvedPrefix);
              setPendingSpecialConflict(null);
            }}
            onKeepBoth={() => {
              setAllowSpecialOverride(true);
              onSaveSchedule(
                applySpecialFieldValue(activeSchedule, dayIso, desiredField, brotherName),
              );
              onNotify?.(cm.keptBothNotice);
              setPendingSpecialConflict(null);
            }}
            onCancel={() => setPendingSpecialConflict(null)}
          />
        );
      })()}
    </div>
  );
}
