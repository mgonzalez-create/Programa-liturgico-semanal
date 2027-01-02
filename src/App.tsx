import { User } from 'firebase/auth';
import { BookOpen, Calendar, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Download, ExternalLink, Layers, Lock, LogOut, Monitor, Palette, PanelLeftClose, PanelLeftOpen, Pencil, Plus, RefreshCw, Save, Trash2, Upload, UserCheck, AlertTriangle, Wrench, X } from 'lucide-react';
import { ChangeEvent, useEffect, useMemo, useRef, useState } from 'react';
import { ChapelsView } from './components/ChapelsView';
import { ConflictResolutionModal } from './components/ConflictResolutionModal';
import { CongregationCalendarView } from './components/CongregationCalendarView';
import { ExemptionGroupsPanel } from './components/ExemptionGroupsPanel';
import { ImportSchedulesModal } from './components/ImportSchedulesModal';
import { DeviceModeSwitcher, LanguageSelector } from './components/LanguageAndDeviceControls';
import { LoginScreen } from './components/LoginScreen';
import { LiturgyGuideView } from './components/LiturgyGuideView';
import { ManualRepairModal } from './components/ManualRepairModal';
import { PriestsView } from './components/PriestsView';
import { ReadersView } from './components/ReadersView';
import { RosterView } from './components/RosterView';
import { RulesView } from './components/RulesView';
import { ScheduleSheet } from './components/ScheduleSheet';
import { ScopedRulesPanel } from './components/ScopedRulesPanel';
import { SpecialMassesView } from './components/SpecialMassesView';
import { StatisticsView } from './components/StatisticsView';
import {
  CHRISTMAS_SCHEDULE_ID,
  createInitialChristmasSchedule,
  DEFAULT_SPECIAL_FOLDERS,
} from './data/christmasSpecialData';
import { LC_CALENDAR_MONTHS, LC_CALENDAR_PDF_PATH } from './data/lcCalendar2027';
import { translateViolationMessage, translateViolationSection } from './i18n/dynamicDisplayTranslate';
import { EXTRA_UI_STRINGS, SHEET_EXPORT_STRINGS } from './i18n/extraStrings';
import { useI18n } from './i18n/I18nContext';
import {
  buildMergedCalendarMonths,
  CalendarMergeMode,
  fetchBundledBasicCalendar,
  fetchFullRawBasicCalendar,
  loadCalendarDataset,
  loadCalendarMergePrefs,
  MergedCalendarDay,
  parseUploadedCalendarFile,
  saveCalendarDataset,
  saveCalendarMergePrefs,
  StoredCalendarDataset,
} from './utils/calendarMerge';
import { OFFICIAL_HISTORICAL_SCHEDULES_2026 } from './data/historicalSchedules2026';
import {
  FR_ANDREAS_ORDINARY_ACOLYTES,
  OFFICIAL_BROTHERS,
  OFFICIAL_CHAPEL_SLOTS,
  OFFICIAL_PRIESTS,
  OFFICIAL_RULES,
} from './data/officialData';
import {
  deleteCloudSchedule,
  ensureUserWorkspace,
  googleSignIn,
  hasFirestoreConfigured,
  loadCloudWorkspace,
  logoutUser,
  saveCloudConfig,
  saveCloudSchedule,
  subscribeToAuth,
  testConnection,
} from './firebase';
import {
  AssignmentTarget,
  Brother,
  ChapelSlot,
  CrossBearerEntry,
  DesignVersionEntry,
  ExemptionGroup,
  HomilyAssignment,
  LiturgicalRule,
  Priest,
  PriestCohortMode,
  ServiceAdjustment,
  ServiceCategoryKey,
  SpecialMassDesignConfig,
  SpecialMassDesignPreset,
  SpecialMassFolder,
  SpecialMassSchedule,
  WeekType,
  WeeklySchedule,
} from './types/liturgy';
import {
  migrateExemptionGroups,
  resolveEffectiveBrothers,
  resolveEffectiveRules,
} from './utils/exemptionAndRuleUtils';
import {
  addDays,
  formatHomilyDateLabel,
  formatIsoDate,
  formatLiturgicalWeekHeadingLocalized,
  formatShortDateLocalized,
  getLiturgicalWeekInfo,
  getMondayOfWeek,
  parseIsoDate,
  translateWeekdayLabel,
} from './utils/liturgicalCalendar';
import {
  applyWeeklyTargetValue,
  canBrotherRead,
  findAssignmentConflict,
  findWeeklyBrotherUsages,
  formatWeeklyTargetLabel,
  generateWeeklySchedule,
  getEffectivePriestCohortMode,
  getExcludedNames,
  getWeeklySlotReplacementOptions,
  isBrotherOrdinaryForPriest,
  reconcileScheduleWithRoster,
  repairWeeklySchedule,
  resolveSlotPolicy,
  resolveWeeklyConflictAuto,
  sortHumanistsForEucharisticHour,
  validateSchedule,
  WeeklyUsageSlot,
} from './utils/schedulerEngine';
import {
  generateSpecialMassSchedule,
  sanitizeSpecialMassScheduleGroups,
} from './utils/specialMassEngine';
import {
  areDesignsEqual,
  BUILTIN_SPECIAL_DESIGN_PRESETS,
  cloneDesignConfig,
  pushDesignHistorySnapshot,
} from './utils/specialMassDesign';
import {
  DeletedIdsRegistry,
  EMPTY_DELETED_IDS,
  fetchServerWorkspace,
  loadSnapshotFromIndexedDb,
  mergeWorkspaceSnapshots,
  PersistedWorkspaceSnapshot,
  safeGetLocal,
  safeSetLocal,
  saveServerWorkspace,
  saveSnapshotToIndexedDb,
} from './utils/localBackupDb';

type NavTab =
  | 'calendar'
  | 'special_masses'
  | 'lc_calendar'
  | 'liturgy_guide'
  | 'readers'
  | 'rules'
  | 'roster'
  | 'priests'
  | 'chapels'
  | 'statistics';

const DEFAULT_TARGET_WEEK = '2026-12-14'; // Lunes 14 al domingo 20 de diciembre de 2026 (III Semana de Adviento)

const LS_KEYS = {
  brothers: 'ordo_brothers_v1',
  rules: 'ordo_rules_v1',
  chapels: 'ordo_chapels_v1',
  priests: 'ordo_priests_v1',
  schedules: 'ordo_schedules_v1',
  roleGroups: 'ordo_role_groups_v1',
  exemptionGroups: 'ordo_exemption_groups_v1',
  serviceAdjustments: 'ordo_service_adjustments_v1',
  specialFolders: 'ordo_special_folders_v1',
  specialMasses: 'ordo_special_masses_v1',
  specialDesigns: 'ordo_special_designs_v1',
  specialGlobalDesign: 'ordo_special_global_design_v1',
  importedSources: 'ordo_imported_sources_v1',
  deletedIds: 'ordo_deleted_ids_v1',
  workspaceUpdatedAt: 'ordo_workspace_updated_at_v1',
  freeEntry: 'ordo_free_entry_v1',
  rememberedDevice: 'ordo_remembered_device_v1',
};

const ANDREAS_ORDINARIES_MIGRATION_KEY = 'ordo_migrated_andreas_ordinaries_v1';
const SPECIAL_XMAS_MIXED_MIGRATION_KEY = 'ordo_migrated_special_xmas_mixed_v1';
const SPECIAL_XMAS_G1_SA_KEY = 'ordo_migrated_special_xmas_g1_sa_v1';

const SESSION_AUTH_KEY = 'ordo_sacristy_session_v1';
const SACRISTY_PASSWORD = 'LCsacristy';

function isWeekdayOnly(text: string): boolean {
  return /^(monday|tuesday|wednesday|thursday|friday|saturday|sunday|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/i.test(
    text.trim(),
  );
}

function isStrayDateOrWeekday(text: string): boolean {
  const n = text.trim().toLowerCase();
  if (!n) return false;
  if (isWeekdayOnly(n)) return true;
  if (/^(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\b.*\d/.test(n)) {
    return true;
  }
  return false;
}

function isBogusMassPlace(place: string): boolean {
  const n = place.trim().toLowerCase();
  if (!n) return false;
  if (/^(homil|altar\s*server|community$|gifts$|readers$|cross[\s-]*bearer|eucharistic|prayers|notes$|latin|through the kingdom)/.test(n)) {
    return true;
  }
  if (isStrayDateOrWeekday(n)) return true;
  if (/^(t\.?b\.?d\.?|open|deacon|\d{1,2}:\d{2})$/.test(n)) return true;
  if (/^(fr\.|br\.)\s*/.test(n)) return true;
  return false;
}

function migrateChapels(list: ChapelSlot[]): ChapelSlot[] {
  const sanitizedList = list.filter((c) => !isBogusMassPlace(c.place));
  const novicesSlot =
    sanitizedList.find((c) => c.id === 'novices-chapel-730') ??
    OFFICIAL_CHAPEL_SLOTS.find((c) => c.id === 'novices-chapel-730');

  // Remove Fr. Matthew Schneider & Fr. Miguel de la Torre, and ensure Fr. John Studer & Fr. Santiago Villafaña are placed
  const hasStuder = sanitizedList.some((c) => c.priest.toLowerCase().includes('studer'));
  const hasVillafana = sanitizedList.some((c) => c.priest.toLowerCase().includes('villaf'));
  let updated = sanitizedList.map((c) => {
    const pLower = c.priest.toLowerCase();
    if (pLower.includes('matthew') || pLower.includes('schneider')) {
      return {
        ...c,
        priest: hasStuder ? 'Open' : 'Fr. John Studer',
        needsAcolyte: !hasStuder,
      };
    }
    if (pLower.includes('miguel')) {
      return { ...c, priest: 'Open', needsAcolyte: false };
    }
    return c;
  });

  const mainSlot = updated.find((c) => c.id === 'main-chapel-730');
  const mainIsOpen = !mainSlot || !mainSlot.priest.trim() || mainSlot.priest.trim().toLowerCase() === 'open';
  const ivHasVillafana = updated.some(
    (c) => c.id === 'oratory-iv-635' && c.priest.toLowerCase().includes('villaf'),
  );

  if (mainIsOpen) {
    updated = updated.map((c) => {
      if (c.id === 'main-chapel-730') {
        const hasExplicitPolicy =
          c.acolytePolicy === 'always' ||
          c.acolytePolicy === 'assign' ||
          c.acolytePolicy === 'none';
        return {
          ...c,
          priest: !hasVillafana || ivHasVillafana ? 'Fr. Santiago Villafaña' : 'Fr. John Studer',
          needsAcolyte: hasExplicitPolicy ? c.acolytePolicy !== 'none' : false,
          acolytePolicy: hasExplicitPolicy ? c.acolytePolicy : 'none',
        };
      }
      if (c.id === 'oratory-iv-635' && ivHasVillafana) {
        return { ...c, priest: 'Open', needsAcolyte: false, acolytePolicy: 'none' };
      }
      return c;
    });
  } else {
    updated = updated.map((c) => {
      if (c.id !== 'main-chapel-730') return c;
      if (
        c.acolytePolicy === 'always' ||
        c.acolytePolicy === 'assign' ||
        c.acolytePolicy === 'none'
      ) {
        return c;
      }
      // Main Chapel celebrant is served by the Main Chapel altar servers by default
      return { ...c, needsAcolyte: false, acolytePolicy: 'none' };
    });
  }

  // One-time migration from the old default layout to Advent II & III fixed oratories
  const findSlot = (id: string) => updated.find((c) => c.id === id);
  const oldHum = findSlot('humanist-chapel-730');
  const oldOrV = findSlot('oratory-v-635');
  const oldOrIII = findSlot('oratory-iii-635');
  const oldOrI = findSlot('oratory-i-635');
  const matchesOldLayout =
    Boolean(oldHum && oldHum.priest.toLowerCase().includes('jim')) &&
    Boolean(oldOrV && oldOrV.priest.trim().toLowerCase() === 'open') &&
    Boolean(oldOrIII && oldOrIII.priest.toLowerCase().includes('studer')) &&
    Boolean(oldOrI && oldOrI.priest.trim().toLowerCase() === 'open');
  if (matchesOldLayout) {
    updated = updated.map((c) => {
      if (c.id === 'humanist-chapel-730') {
        return { ...c, priest: 'Fr. Santiago Villafaña', needsAcolyte: true };
      }
      if (c.id === 'oratory-v-635') {
        return {
          ...c,
          priest: 'Fr. John Studer',
          needsAcolyte: true,
          acolytePolicy: c.acolytePolicy === 'none' ? undefined : c.acolytePolicy,
        };
      }
      if (c.id === 'oratory-iii-635') {
        return { ...c, priest: 'Open', needsAcolyte: false, acolytePolicy: undefined };
      }
      if (c.id === 'oratory-i-635') {
        return {
          ...c,
          priest: 'Fr. Víctor Jiménez',
          needsAcolyte: true,
          acolytePolicy: c.acolytePolicy === 'none' ? undefined : c.acolytePolicy,
        };
      }
      return c;
    });
  }

  if (!novicesSlot) return updated;

  const hasNovices = updated.some((c) => c.id === 'novices-chapel-730');
  const humIdx = updated.findIndex((c) => c.id === 'humanist-chapel-730');
  const novIdx = updated.findIndex((c) => c.id === 'novices-chapel-730');
  const rcmcIdx = updated.findIndex((c) => c.id === 'rcmc-chapel-635');
  const mainIdx = updated.findIndex((c) => c.id === 'main-chapel-730');

  if (hasNovices && !(humIdx >= 0 && novIdx === humIdx + 1)) {
    return updated;
  }

  const withoutNovices = updated.filter((c) => c.id !== 'novices-chapel-730');
  const targetRcmcIdx = withoutNovices.findIndex((c) => c.id === 'rcmc-chapel-635');
  const targetMainIdx = withoutNovices.findIndex((c) => c.id === 'main-chapel-730');
  const insertAt =
    targetRcmcIdx >= 0
      ? targetRcmcIdx + 1
      : targetMainIdx >= 0
        ? targetMainIdx
        : rcmcIdx >= 0
          ? rcmcIdx + 1
          : mainIdx >= 0
            ? mainIdx
            : withoutNovices.length;

  const copy = [...withoutNovices];
  copy.splice(insertAt, 0, novicesSlot);
  return copy;
}

function migratePriests(list: Priest[]): Priest[] {
  const filtered = list.filter((p) => {
    const lower = p.name.toLowerCase();
    return !lower.includes('miguel') && !lower.includes('matthew') && !lower.includes('schneider');
  });

  const officialById = new Map(OFFICIAL_PRIESTS.map((p) => [p.id, p]));
  const merged: Priest[] = filtered.map((p) => {
    const off = officialById.get(p.id);
    const defaultChapel =
      (p.id === 'priest-santiago-villafana' &&
        (p.defaultChapel === 'Oratory IV (6:35)' || p.defaultChapel === 'Main Chapel (7:30)')) ||
      (p.id === 'priest-victor-jimenez' && p.defaultChapel === 'Humanist Chapel (7:30)') ||
      (p.id === 'priest-john-studer' && p.defaultChapel === 'Oratory III (6:35)')
        ? off?.defaultChapel
        : p.defaultChapel || off?.defaultChapel;
    const isAndreas =
      p.id === 'priest-andreas-kramarz' ||
      p.name.toLowerCase().includes('andreas kramarz');
    const ordinaryAcolytes =
      p.ordinaryAcolytes && p.ordinaryAcolytes.length > 0
        ? p.ordinaryAcolytes
        : isAndreas
          ? FR_ANDREAS_ORDINARY_ACOLYTES
          : off?.ordinaryAcolytes;
    const resolvedCohort: PriestCohortMode | null | undefined =
      'acolyteCohort' in p
        ? p.acolyteCohort
        : isAndreas
          ? 'currents'
          : p.allowOtherAcolytes
            ? 'both'
            : undefined;
    return {
      ...p,
      needsAcolyte: p.needsAcolyte !== false,
      homilyEligible: p.homilyEligible !== false,
      defaultChapel,
      ...(ordinaryAcolytes ? { ordinaryAcolytes } : {}),
      ...(isAndreas || ordinaryAcolytes
        ? { allowOtherAcolytes: p.allowOtherAcolytes ?? false }
        : {}),
      ...(resolvedCohort !== undefined ? { acolyteCohort: resolvedCohort } : {}),
    };
  });

  for (const off of OFFICIAL_PRIESTS) {
    if (!merged.some((p) => p.id === off.id || p.name.toLowerCase() === off.name.toLowerCase())) {
      merged.push(off);
    }
  }
  return merged;
}

function migrateScheduleOrder(
  s: WeeklySchedule,
  brotherList: Brother[] = OFFICIAL_BROTHERS,
): WeeklySchedule {
  const resolveRescuedHomilyDate = (rawDate: string): string => {
    const clean = rawDate.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;
    const months = [
      'january', 'february', 'march', 'april', 'may', 'june',
      'july', 'august', 'september', 'october', 'november', 'december',
    ];
    const m = clean.match(/\b([a-z]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?\b/i);
    if (m) {
      const mIdx = months.findIndex((name) => name.startsWith(m[1].toLowerCase().slice(0, 3)));
      const day = Number(m[2]);
      if (mIdx >= 0 && day >= 1 && day <= 31) {
        const base = parseIsoDate(s.startDate);
        let yr = base.getUTCFullYear();
        if (base.getUTCMonth() === 11 && mIdx === 0) yr += 1;
        if (base.getUTCMonth() === 0 && mIdx === 11) yr -= 1;
        return formatIsoDate(new Date(Date.UTC(yr, mIdx, day)));
      }
    }
    return clean;
  };

  const isValidHomilyPriestVal = (val: string): boolean => {
    const t = val.trim();
    if (!t) return false;
    if (isStrayDateOrWeekday(t)) return false;
    if (/^(open|\d{1,2}:\d{2})$/i.test(t)) return false;
    return true;
  };

  const rescuedHomilies: HomilyAssignment[] = [];
  for (const h of s.homilies ?? []) {
    const dRaw = h.date.trim();
    const pRaw = h.priest.trim();
    if (!dRaw || isWeekdayOnly(dRaw)) continue;
    if (pRaw && !isValidHomilyPriestVal(pRaw)) continue;
    const normalizedDate = resolveRescuedHomilyDate(dRaw);
    const label = formatHomilyDateLabel(normalizedDate).toLowerCase();
    const exists = rescuedHomilies.some(
      (x) =>
        formatHomilyDateLabel(x.date).toLowerCase() === label &&
        x.priest.trim().toLowerCase() === pRaw.toLowerCase(),
    );
    if (!exists) {
      rescuedHomilies.push({ ...h, date: normalizedDate });
    }
  }

  for (const r of s.massSchedule) {
    const placeIsDate = isStrayDateOrWeekday(r.place) && !isWeekdayOnly(r.place);
    const timeIsDate = isStrayDateOrWeekday(r.time) && !isWeekdayOnly(r.time);
    if (!placeIsDate && !timeIsDate) continue;

    const rawDateStr = placeIsDate ? r.place.trim() : r.time.trim();
    const candidates = placeIsDate
      ? [r.priest, r.time, r.acolyte]
      : [r.priest, r.acolyte];
    const candPriest = candidates.map((c) => c.trim()).find(isValidHomilyPriestVal) ?? '';

    if (candPriest) {
      const normalizedDate = resolveRescuedHomilyDate(rawDateStr);
      const label = formatHomilyDateLabel(normalizedDate).toLowerCase();
      const alreadyExists = rescuedHomilies.some(
        (h) =>
          formatHomilyDateLabel(h.date).toLowerCase() === label &&
          h.priest.trim().toLowerCase() === candPriest.toLowerCase(),
      );
      if (!alreadyExists) {
        rescuedHomilies.push({
          id: `rescued-${r.slotId}-${Math.random().toString(36).slice(2, 6)}`,
          date: normalizedDate,
          priest: candPriest,
        });
      }
    }
  }

  if (s.id === DEFAULT_TARGET_WEEK) {
    let restoreFlagSet = false;
    try {
      restoreFlagSet = localStorage.getItem('ordo_adv3_homilies_restored_v1') === 'true';
    } catch {
      restoreFlagSet = true;
    }
    const hasDec20Studer = rescuedHomilies.some(
      (h) =>
        (h.date === '2026-12-20' || /december\s+20/i.test(h.date)) &&
        h.priest.toLowerCase().includes('studer'),
    );
    if (!restoreFlagSet && hasDec20Studer) {
      const adv3Homilies: Array<{ date: string; priest: string }> = [
        { date: '2026-12-20', priest: 'Fr. John Studer' },
        { date: '2026-12-24', priest: 'Fr. John Bartunek' },
        { date: '2026-12-25', priest: 'T.B.D.' },
        { date: '2026-12-27', priest: 'T.B.D.' },
      ];
      for (const item of adv3Homilies) {
        const exists = rescuedHomilies.some(
          (h) =>
            formatHomilyDateLabel(h.date).toLowerCase() ===
            formatHomilyDateLabel(item.date).toLowerCase(),
        );
        if (!exists) {
          rescuedHomilies.push({
            id: `restored-adv3-${item.date}`,
            date: item.date,
            priest: item.priest,
          });
        }
      }
      try {
        localStorage.setItem('ordo_adv3_homilies_restored_v1', 'true');
      } catch {
        // Ignore storage errors
      }
    }
  }
  rescuedHomilies.sort((a, b) => a.date.localeCompare(b.date));

  let rows = s.massSchedule.filter((r) => {
    if (isBogusMassPlace(r.place)) return false;
    if (r.slotId.startsWith('imported-') && (!r.place.trim() || (!r.acolyte.trim() && r.priest.trim().toLowerCase() === 'open'))) {
      return false;
    }
    return true;
  });
  const hasStuder = rows.some((m) => m.priest.toLowerCase().includes('studer'));
  const hasVillafana = rows.some((m) => m.priest.toLowerCase().includes('villaf'));

  const usedNames = new Set<string>(
    [
      ...rows.map((m) => m.acolyte),
      s.altarServers.server1,
      s.altarServers.server2,
      s.altarServers.thurifer,
      ...s.gifts,
      ...(s.readers ?? []),
    ]
      .map((n) => n.trim().toLowerCase())
      .filter(Boolean),
  );

  const pickUnusedHumanist = (): string => {
    const candidate = brotherList.find(
      (b) =>
        b.active &&
        b.group === 'humanist' &&
        !b.excludeFromAcolyte &&
        !usedNames.has(b.name.trim().toLowerCase()),
    );
    if (!candidate) return '';
    usedNames.add(candidate.name.trim().toLowerCase());
    return candidate.name;
  };

  const mainRow = rows.find((m) => m.slotId === 'main-chapel-730');
  const mainMissingPriest =
    !mainRow || !mainRow.priest.trim() || mainRow.priest.trim().toLowerCase() === 'open';
  const ivRow = rows.find((m) => m.slotId === 'oratory-iv-635');
  const ivHasVillafana = !!ivRow && ivRow.priest.toLowerCase().includes('villaf');

  rows = rows.map((m) => {
    const pLower = m.priest.toLowerCase();
    if (pLower.includes('matthew') || pLower.includes('schneider')) {
      const nextPriest = hasStuder ? 'Open' : 'Fr. John Studer';
      const nextAcolyte =
        nextPriest === 'Open' ? '' : m.acolyte.trim() ? m.acolyte : pickUnusedHumanist();
      return { ...m, priest: nextPriest, acolyte: nextAcolyte };
    }
    if (m.slotId === 'main-chapel-730' && (pLower.includes('miguel') || mainMissingPriest)) {
      return {
        ...m,
        priest: !hasVillafana || ivHasVillafana ? 'Fr. Santiago Villafaña' : 'Fr. John Studer',
        acolyte: '',
      };
    }
    if (m.slotId === 'oratory-iv-635' && mainMissingPriest && ivHasVillafana) {
      return { ...m, priest: 'Open', acolyte: '' };
    }
    if (pLower.includes('miguel')) {
      return { ...m, priest: 'Open', acolyte: '' };
    }
    return m;
  });

  const humIdx = rows.findIndex((m) => m.slotId === 'humanist-chapel-730');
  const novIdx = rows.findIndex((m) => m.slotId === 'novices-chapel-730');
  if (humIdx >= 0 && novIdx === humIdx + 1) {
    const novRow = rows[novIdx];
    const without = rows.filter((m) => m.slotId !== 'novices-chapel-730');
    const rcmcIdx = without.findIndex((m) => m.slotId === 'rcmc-chapel-635');
    const mainIdx = without.findIndex((m) => m.slotId === 'main-chapel-730');
    const insertAt = rcmcIdx >= 0 ? rcmcIdx + 1 : mainIdx >= 0 ? mainIdx : without.length;
    const reordered = [...without];
    reordered.splice(insertAt, 0, novRow);
    rows = reordered;
  }

  let cleanedNotes = s.notes.replace(/\s*Humanists with Fr\. Miguel\./gi, '');
  if (
    cleanedNotes.includes('Br. José Luis Laporta') &&
    cleanedNotes.includes('acolyte practice on Sunday')
  ) {
    cleanedNotes =
      'Readings: Latin* / *Spanish\n' +
      'All readings and the sung Alleluia verse should be practiced beforehand.\n' +
      'Please be sure ask Br. Luca Giacometti if you have any doubts.';
  }
  let patchedCrossBearer = s.crossBearer;
  if (
    s.id === '2026-12-21' &&
    s.isHistorical &&
    s.crossBearer?.[0] === 'Br. Luca Giacometti' &&
    !s.crossBearer?.[1]
  ) {
    patchedCrossBearer = ['', 'Br. Luca Giacometti'];
  }
  return {
    ...s,
    massSchedule: rows,
    homilies: rescuedHomilies,
    crossBearer: patchedCrossBearer,
    notes: cleanedNotes,
  };
}

const INITIAL_PREACHED_EUCHARISTIC_IDS = new Set([
  'hum-s1-juan-pablo-pedraza',
  'hum-s2-yotzin-cardenas',
  'hum-s2-leonardo-torres',
  'hum-s15-andre-martins',
  'hum-s15-angel-torres',
  'hum-s2-luca-giacometti',
]);

function migrateBrothers(list: Brother[]): Brother[] {
  const officialById = new Map(OFFICIAL_BROTHERS.map((ob) => [ob.id, ob]));
  return list.map((b) => {
    const official = officialById.get(b.id);
    const syncedGroup = official ? official.group : b.group;
    const syncedYear = official ? official.year : b.year;
    const isH1Novice = syncedGroup === 'novice' && syncedYear === 'H1';
    const isH2Novice = syncedGroup === 'novice' && syncedYear === 'H2';
    const needsLangInit = b.canReadEs === undefined || b.canReadEn === undefined;
    return {
      ...b,
      group: syncedGroup,
      year: syncedYear,
      canRead: needsLangInit
        ? isH1Novice
          ? false
          : b.canRead !== undefined
            ? b.canRead
            : !b.excludeFromAcolyte
        : b.canRead !== undefined
          ? b.canRead
          : isH1Novice
            ? false
            : !b.excludeFromAcolyte,
      canReadEs:
        b.canReadEs !== undefined
          ? b.canReadEs
          : isH1Novice
            ? false
            : true,
      canReadEn:
        b.canReadEn !== undefined
          ? b.canReadEn
          : isH1Novice || isH2Novice
            ? false
            : true,
      canSing: b.canSing ?? false,
      preachedEucharisticHour:
        b.preachedEucharisticHour !== undefined
          ? b.preachedEucharisticHour
          : INITIAL_PREACHED_EUCHARISTIC_IDS.has(b.id),
    };
  });
}

function migrateRules(list: LiturgicalRule[]): LiturgicalRule[] {
  let copy = [...list];
  const insertMissingBeforeBlank = (ruleId: string) => {
    if (copy.some((r) => r.id === ruleId)) return;
    const found = OFFICIAL_RULES.find((r) => r.id === ruleId);
    if (!found) return;
    const blankIdx = copy.findIndex((r) => r.id === 'rule-blank-sections');
    copy.splice(blankIdx >= 0 ? blankIdx : copy.length, 0, found);
  };

  if (!copy.some((r) => r.id === 'rule-novices-chapel')) {
    const novicesRule = OFFICIAL_RULES.find((r) => r.id === 'rule-novices-chapel');
    if (novicesRule) {
      const idx = copy.findIndex((r) => r.id === 'rule-other-chapels-humanists');
      copy.splice(idx >= 0 ? idx : copy.length, 0, novicesRule);
    }
  }
  insertMissingBeforeBlank('rule-homily-priests-only');
  insertMissingBeforeBlank('rule-eucharistic-hour-humanists');
  insertMissingBeforeBlank('rule-no-contradictory-roles');
  insertMissingBeforeBlank('rule-diverse-rotation');
  insertMissingBeforeBlank('rule-novices-tuesday-only');
  const officialById = new Map(OFFICIAL_RULES.map((r) => [r.id, r]));
  copy = copy.map((r) => {
    const off = officialById.get(r.id);
    if (off && r.builtIn) {
      return { ...r, title: off.title, description: off.description };
    }
    return r;
  });
  return copy;
}

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const GUEST_DESIGNS_LS_KEY = 'ordo_guest_designs_v1';

interface GuestDesignEntry {
  design?: SpecialMassDesignConfig;
  designPresetId?: string;
  designHistory?: DesignVersionEntry[];
}

interface GuestDesignStore {
  presets: SpecialMassDesignPreset[];
  weeklyDesigns: Record<string, GuestDesignEntry>;
  specialDesigns: Record<string, GuestDesignEntry>;
  specialGlobalDesign?: GuestDesignEntry | null;
}

function loadGuestDesignStore(): GuestDesignStore {
  const raw = loadLocal<Partial<GuestDesignStore>>(GUEST_DESIGNS_LS_KEY, {});
  return {
    presets: Array.isArray(raw.presets) ? raw.presets : [],
    weeklyDesigns:
      raw.weeklyDesigns && typeof raw.weeklyDesigns === 'object' ? raw.weeklyDesigns : {},
    specialDesigns:
      raw.specialDesigns && typeof raw.specialDesigns === 'object' ? raw.specialDesigns : {},
    specialGlobalDesign:
      raw.specialGlobalDesign && typeof raw.specialGlobalDesign === 'object'
        ? raw.specialGlobalDesign
        : null,
  };
}

export default function App() {
  const { language, t, deviceMode, setDeviceMode } = useI18n();
  const pTxt = EXTRA_UI_STRINGS[language].panel;
  const sExpApp = SHEET_EXPORT_STRINGS[language];
  const vTxt = EXTRA_UI_STRINGS[language].views;
  const navGroupTxt = EXTRA_UI_STRINGS[language].navGroups;
  const isCompactPreview = deviceMode === 'phone' || deviceMode === 'tablet';
  const [schedulePanelOpen, setSchedulePanelOpen] = useState<boolean>(true);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState<boolean>(false);
  const [schedulePanelTab, setSchedulePanelTab] = useState<
    'week' | 'groups' | 'rules' | 'extra' | 'calendar' | 'history'
  >('week');
  const toastTimerRef = useRef<number | null>(null);

  // Dual-calendar merge state (LC 2026-2027 PDF + basic.txt ICS + custom uploads)
  const initialCalPrefs = useMemo(() => loadCalendarMergePrefs(), []);
  const [calPrimaryCustom, setCalPrimaryCustom] = useState<StoredCalendarDataset | null>(null);
  const [calSecondary, setCalSecondary] = useState<StoredCalendarDataset | null>(null);
  const [calSecondaryEnabled, setCalSecondaryEnabled] = useState<boolean>(
    initialCalPrefs.secondaryEnabled,
  );
  const [calMergeMode, setCalMergeMode] = useState<CalendarMergeMode>(
    initialCalPrefs.mergeMode,
  );
  const [calLoadingSecondary, setCalLoadingSecondary] = useState<boolean>(false);
  const [calStatusMessage, setCalStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const initCalendars = async () => {
      const [storedPrimary, storedSecondary] = await Promise.all([
        loadCalendarDataset('primary'),
        loadCalendarDataset('secondary'),
      ]);
      if (cancelled) return;
      if (storedPrimary) setCalPrimaryCustom(storedPrimary);
      if (storedSecondary) {
        setCalSecondary(storedSecondary);
        return;
      }
      setCalLoadingSecondary(true);
      const bundled = await fetchBundledBasicCalendar();
      if (!cancelled) {
        if (bundled) {
          setCalSecondary(bundled);
          void saveCalendarDataset('secondary', bundled);
        }
        setCalLoadingSecondary(false);
      }
    };
    void initCalendars();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    saveCalendarMergePrefs({
      mergeMode: calMergeMode,
      secondaryEnabled: calSecondaryEnabled,
    });
  }, [calMergeMode, calSecondaryEnabled]);

  const mergedCalendarMonths = useMemo(
    () =>
      buildMergedCalendarMonths(
        LC_CALENDAR_MONTHS,
        calPrimaryCustom,
        calSecondary,
        calMergeMode,
        calSecondaryEnabled,
      ),
    [calPrimaryCustom, calSecondary, calMergeMode, calSecondaryEnabled],
  );

  const handleUpdatePrimaryCalendar = async (file: File) => {
    try {
      const text = await file.text();
      const dataset = parseUploadedCalendarFile(file.name, text, 'primary');
      setCalPrimaryCustom(dataset);
      await saveCalendarDataset('primary', dataset);
      setCalStatusMessage(`Calendario 1 actualizado: ${dataset.sourceName} (${dataset.eventCount})`);
      window.setTimeout(() => setCalStatusMessage(null), 4500);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Error al cargar Calendario 1.');
    }
  };

  const handleResetPrimaryCalendar = async () => {
    setCalPrimaryCustom(null);
    await saveCalendarDataset('primary', null);
    setCalStatusMessage('Calendario 1 restaurado al PDF oficial LC 2026–2027.');
    window.setTimeout(() => setCalStatusMessage(null), 3500);
  };

  const handleUpdateSecondaryCalendar = async (file: File) => {
    try {
      const text = await file.text();
      const dataset = parseUploadedCalendarFile(file.name, text, 'secondary');
      setCalSecondary(dataset);
      setCalSecondaryEnabled(true);
      await saveCalendarDataset('secondary', dataset);
      setCalStatusMessage(`Calendario 2 actualizado: ${dataset.sourceName} (${dataset.eventCount})`);
      window.setTimeout(() => setCalStatusMessage(null), 4500);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Error al cargar Calendario 2.');
    }
  };

  const handleLoadFullBasicArchive = async () => {
    setCalLoadingSecondary(true);
    try {
      const full = await fetchFullRawBasicCalendar();
      setCalSecondary(full);
      setCalSecondaryEnabled(true);
      await saveCalendarDataset('secondary', full);
      setCalStatusMessage(`Archivo basic.txt completo cargado (${full.eventCount} eventos, 2021–2027).`);
      window.setTimeout(() => setCalStatusMessage(null), 5000);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'No se pudo cargar basic.txt completo.');
    } finally {
      setCalLoadingSecondary(false);
    }
  };

  const handleClearSecondaryCalendar = async () => {
    setCalSecondary(null);
    await saveCalendarDataset('secondary', null);
    setCalStatusMessage('Calendario 2 eliminado.');
    window.setTimeout(() => setCalStatusMessage(null), 3000);
  };

  const [freeEntry, setFreeEntry] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LS_KEYS.freeEntry) === 'true';
    } catch {
      return false;
    }
  });
  const [authRole, setAuthRole] = useState<'editor' | 'guest' | null>(() => {
    try {
      if (
        localStorage.getItem(LS_KEYS.freeEntry) === 'true' ||
        localStorage.getItem(LS_KEYS.rememberedDevice) === 'true' ||
        sessionStorage.getItem(SESSION_AUTH_KEY) === 'authenticated'
      ) {
        return 'editor';
      }
      if (sessionStorage.getItem(SESSION_AUTH_KEY) === 'guest') {
        return 'guest';
      }
      return null;
    } catch {
      return null;
    }
  });
  const isGuestMode = authRole === 'guest' && !freeEntry;
  const isUnlocked = authRole !== null || freeEntry;
  const [guestDesigns, setGuestDesigns] = useState<GuestDesignStore>(() =>
    loadGuestDesignStore(),
  );
  useEffect(() => {
    safeSetLocal(GUEST_DESIGNS_LS_KEY, JSON.stringify(guestDesigns));
  }, [guestDesigns]);
  const [specialGlobalDesignEntry, setSpecialGlobalDesignEntry] =
    useState<GuestDesignEntry | null>(() =>
      loadLocal<GuestDesignEntry | null>(LS_KEYS.specialGlobalDesign, null),
    );
  useEffect(() => {
    if (specialGlobalDesignEntry === null) return;
    safeSetLocal(
      LS_KEYS.specialGlobalDesign,
      JSON.stringify(specialGlobalDesignEntry),
    );
  }, [specialGlobalDesignEntry]);
  const [activeTab, setActiveTab] = useState<NavTab>('calendar');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [serverSyncAvailable, setServerSyncAvailable] = useState<boolean>(false);
  const hasHydratedWorkspaceRef = useRef(false);
  const backupFileInputRef = useRef<HTMLInputElement | null>(null);
  const [deletedIds, setDeletedIds] = useState<DeletedIdsRegistry>(() => ({
    ...EMPTY_DELETED_IDS,
    ...loadLocal<Partial<DeletedIdsRegistry>>(LS_KEYS.deletedIds, {}),
  }));
  const [workspaceUpdatedAtIso, setWorkspaceUpdatedAtIso] = useState<string>(() =>
    safeGetLocal(LS_KEYS.workspaceUpdatedAt) || '',
  );

  const needsAndreasMigration = (() => {
    try {
      return localStorage.getItem(ANDREAS_ORDINARIES_MIGRATION_KEY) !== 'true';
    } catch {
      return false;
    }
  })();

  const [serviceAdjustments, setServiceAdjustments] = useState<ServiceAdjustment[]>(() =>
    loadLocal<ServiceAdjustment[]>(LS_KEYS.serviceAdjustments, []),
  );

  const [brothers, setBrothers] = useState<Brother[]>(() =>
    migrateBrothers(loadLocal(LS_KEYS.brothers, OFFICIAL_BROTHERS)),
  );
  const [rules, setRules] = useState<LiturgicalRule[]>(() => {
    const migrated = migrateRules(loadLocal(LS_KEYS.rules, OFFICIAL_RULES));
    if (!needsAndreasMigration) return migrated;
    return migrated.map((r) => (r.id === 'rule-rcmc-blank' ? { ...r, enabled: false } : r));
  });
  const [chapels, setChapels] = useState<ChapelSlot[]>(() => {
    const migrated = migrateChapels(loadLocal(LS_KEYS.chapels, OFFICIAL_CHAPEL_SLOTS));
    if (!needsAndreasMigration) return migrated;
    return migrated.map((c) =>
      c.id === 'rcmc-chapel-635' || c.isRcmcChapel ? { ...c, needsAcolyte: true } : c,
    );
  });
  const [priests, setPriests] = useState<Priest[]>(() =>
    migratePriests(loadLocal(LS_KEYS.priests, OFFICIAL_PRIESTS)),
  );

  const [exemptionGroups, setExemptionGroups] = useState<ExemptionGroup[]>(() => {
    const stored = loadLocal<ExemptionGroup[] | null>(LS_KEYS.exemptionGroups, null);
    const legacy = loadLocal<
      Partial<Record<'sacristans' | 'organists' | 'chantDirectors', string[]>>
    >(LS_KEYS.roleGroups, {});
    return migrateExemptionGroups(stored, legacy);
  });

  const [specialFolders, setSpecialFolders] = useState<SpecialMassFolder[]>(() => {
    const stored = loadLocal<SpecialMassFolder[]>(LS_KEYS.specialFolders, []);
    if (Array.isArray(stored) && stored.length > 0) return stored;
    return DEFAULT_SPECIAL_FOLDERS;
  });

  const [specialMasses, setSpecialMasses] = useState<SpecialMassSchedule[]>(() => {
    const stored = loadLocal<SpecialMassSchedule[]>(LS_KEYS.specialMasses, []);
    const sanitizeForSchedule = (sched: SpecialMassSchedule): SpecialMassSchedule => {
      const folder = specialFolders.find((f) => f.id === sched.folderId);
      const scopes = [...(folder ? [folder] : []), sched];
      const effBros = resolveEffectiveBrothers(brothers, exemptionGroups, scopes);
      const effRules = resolveEffectiveRules(rules, scopes);
      return sanitizeSpecialMassScheduleGroups(sched, effBros, effRules);
    };

    if (!Array.isArray(stored) || stored.length === 0) {
      const defFolder = specialFolders[0] ?? DEFAULT_SPECIAL_FOLDERS[0];
      const effBros = resolveEffectiveBrothers(
        brothers,
        exemptionGroups,
        defFolder ? [defFolder] : [],
      );
      const effRules = resolveEffectiveRules(rules, defFolder ? [defFolder] : []);
      return [createInitialChristmasSchedule(effBros, effRules)];
    }

    let needsMixedMigration = false;
    let needsG1SaMigration = false;
    try {
      needsMixedMigration = localStorage.getItem(SPECIAL_XMAS_MIXED_MIGRATION_KEY) !== 'true';
      needsG1SaMigration = localStorage.getItem(SPECIAL_XMAS_G1_SA_KEY) !== 'true';
    } catch {
      needsMixedMigration = false;
      needsG1SaMigration = false;
    }

    const migrated =
      !needsMixedMigration && !needsG1SaMigration
        ? stored
        : stored.map((s) => {
            if (s.id !== CHRISTMAS_SCHEDULE_ID) return s;
            const g1PinnedGroups = s.groups.map((g) => {
              if (g.id === 'g1-humanistas') {
                return {
                  ...g,
                  acolytes: ['Br. Santiago Donaire', 'Br. Alfredo Arias González'] as [
                    string,
                    string,
                  ],
                };
              }
              const cleaned = g.acolytes.map((a) =>
                /santiago\s+donaire|alfredo\s+arias/i.test(a) ? '' : a,
              ) as [string, string];
              return { ...g, acolytes: cleaned };
            });
            return generateSpecialMassSchedule(
              { ...s, groups: g1PinnedGroups },
              brothers,
              rules,
              0,
              !needsMixedMigration,
            );
          });

    return migrated.map(sanitizeForSchedule);
  });

  const [specialDesignPresets, setSpecialDesignPresets] = useState<
    SpecialMassDesignPreset[]
  >(() => {
    const stored = loadLocal<SpecialMassDesignPreset[]>(LS_KEYS.specialDesigns, []);
    const customOnly = Array.isArray(stored)
      ? stored.filter((p) => !p.builtIn)
      : [];
    return [...BUILTIN_SPECIAL_DESIGN_PRESETS, ...customOnly];
  });

  const buildWorkspaceSnapshot = (
    overrides: Partial<PersistedWorkspaceSnapshot> = {},
    markUserData = true,
  ): PersistedWorkspaceSnapshot => {
    const nextUpdatedAt = overrides.updatedAtIso || new Date().toISOString();
    const customDesigns = (
      overrides.specialDesignPresets ?? specialDesignPresets
    ).filter((p) => !p.builtIn);
    const localImportedSources = loadLocal<string[]>(LS_KEYS.importedSources, []);
    return {
      version: 1,
      updatedAtIso: nextUpdatedAt,
      hasUserData: overrides.hasUserData ?? markUserData,
      brothers: overrides.brothers ?? brothers,
      rules: overrides.rules ?? rules,
      chapels: overrides.chapels ?? chapels,
      priests: overrides.priests ?? priests,
      savedSchedules: overrides.savedSchedules ?? savedSchedules,
      specialFolders: overrides.specialFolders ?? specialFolders,
      specialMasses: overrides.specialMasses ?? specialMasses,
      specialDesignPresets: customDesigns,
      exemptionGroups: overrides.exemptionGroups ?? exemptionGroups,
      serviceAdjustments: overrides.serviceAdjustments ?? serviceAdjustments,
      importedSources: overrides.importedSources ?? localImportedSources,
      deletedIds: overrides.deletedIds ?? deletedIds,
    };
  };

  const persistWorkspaceEverywhere = async (
    overrides: Partial<PersistedWorkspaceSnapshot> = {},
    immediateServer = false,
  ): Promise<boolean> => {
    if (isGuestMode) return false;
    const snapshot = buildWorkspaceSnapshot(overrides, true);
    setWorkspaceUpdatedAtIso(snapshot.updatedAtIso);
    safeSetLocal(LS_KEYS.workspaceUpdatedAt, snapshot.updatedAtIso);
    safeSetLocal(LS_KEYS.deletedIds, JSON.stringify(snapshot.deletedIds));
    safeSetLocal(LS_KEYS.importedSources, JSON.stringify(snapshot.importedSources));
    void saveSnapshotToIndexedDb(snapshot);
    if (immediateServer) {
      const res = await saveServerWorkspace(snapshot);
      if (res.available) setServerSyncAvailable(true);
      return res.saved;
    }
    return false;
  };

  const recordDeletedId = (
    category: keyof DeletedIdsRegistry,
    id: string,
  ): DeletedIdsRegistry => {
    const nextList = Array.from(new Set([...(deletedIds[category] ?? []), id])).slice(-250);
    const nextDeleted: DeletedIdsRegistry = {
      ...deletedIds,
      [category]: nextList,
    };
    if (!isGuestMode) {
      setDeletedIds(nextDeleted);
      safeSetLocal(LS_KEYS.deletedIds, JSON.stringify(nextDeleted));
    }
    return nextDeleted;
  };

  const handleSaveSpecialDesignPreset = (
    name: string,
    description: string | undefined,
    design: SpecialMassDesignConfig,
    source?: SpecialMassDesignPreset['source'],
  ) => {
    if (isGuestMode) {
      const id = `guest-design-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
      const created: SpecialMassDesignPreset = {
        id,
        name,
        description,
        builtIn: false,
        source: source ?? 'custom',
        design,
        createdAtIso: new Date().toISOString(),
      };
      setGuestDesigns((prev) => ({
        ...prev,
        presets: [...prev.presets, created],
      }));
      showToast(`Diseño personal "${name}" guardado en Tus Diseños`);
      return id;
    }
    const id = `design-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const created: SpecialMassDesignPreset = {
      id,
      name,
      description,
      builtIn: false,
      source: source ?? 'custom',
      design,
      createdAtIso: new Date().toISOString(),
    };
    const nextPresets = [...specialDesignPresets, created];
    setSpecialDesignPresets(nextPresets);
    void persistWorkspaceEverywhere({ specialDesignPresets: nextPresets }, true);
    showToast(`Formato "${name}" guardado`);
    return id;
  };

  const handleDeleteSpecialDesignPreset = (presetId: string) => {
    if (isGuestMode) {
      const isOwnPreset = guestDesigns.presets.some((p) => p.id === presetId);
      if (!isOwnPreset) {
        showToast('Modo invitado: solo puedes eliminar tus propios diseños guardados.');
        return;
      }
      setGuestDesigns((prev) => ({
        ...prev,
        presets: prev.presets.filter((p) => p.id !== presetId),
      }));
      showToast('Diseño personal eliminado');
      return;
    }
    const nextPresets = specialDesignPresets.filter(
      (p) => p.id !== presetId || p.builtIn,
    );
    const nextDeleted = recordDeletedId('specialDesignPresets', presetId);
    setSpecialDesignPresets(nextPresets);
    void persistWorkspaceEverywhere(
      { specialDesignPresets: nextPresets, deletedIds: nextDeleted },
      true,
    );
    showToast('Formato eliminado');
  };

  useEffect(() => {
    safeSetLocal(SPECIAL_XMAS_MIXED_MIGRATION_KEY, 'true');
    safeSetLocal(SPECIAL_XMAS_G1_SA_KEY, 'true');
  }, []);

  useEffect(() => {
    if (isGuestMode) return;
    safeSetLocal(LS_KEYS.specialFolders, JSON.stringify(specialFolders));
  }, [specialFolders, isGuestMode]);

  useEffect(() => {
    if (isGuestMode) return;
    safeSetLocal(LS_KEYS.specialMasses, JSON.stringify(specialMasses));
  }, [specialMasses, isGuestMode]);

  useEffect(() => {
    if (isGuestMode) return;
    const customOnly = specialDesignPresets.filter((p) => !p.builtIn);
    safeSetLocal(LS_KEYS.specialDesigns, JSON.stringify(customOnly));
  }, [specialDesignPresets, isGuestMode]);

  useEffect(() => {
    if (!needsAndreasMigration) return;
    safeSetLocal(ANDREAS_ORDINARIES_MIGRATION_KEY, 'true');
  }, [needsAndreasMigration]);

  const getSeededStoredSchedules = (): WeeklySchedule[] => {
    const existing = loadLocal<WeeklySchedule[]>(LS_KEYS.schedules, []);
    let alreadySeeded = false;
    try {
      alreadySeeded = localStorage.getItem('ordo_seeded_2026_history_v1') === 'true';
    } catch {
      alreadySeeded = false;
    }
    if (existing.length === 0) {
      try {
        localStorage.setItem(LS_KEYS.schedules, JSON.stringify(OFFICIAL_HISTORICAL_SCHEDULES_2026));
        localStorage.setItem('ordo_seeded_2026_history_v1', 'true');
      } catch {
        // Ignore storage errors
      }
      return OFFICIAL_HISTORICAL_SCHEDULES_2026;
    }
    if (!alreadySeeded) {
      const byId = new Map<string, WeeklySchedule>();
      for (const s of existing) byId.set(s.id, s);
      for (const hist of OFFICIAL_HISTORICAL_SCHEDULES_2026) {
        const cur = byId.get(hist.id);
        if (!cur) {
          byId.set(hist.id, hist);
        } else if (
          hist.id === DEFAULT_TARGET_WEEK &&
          existing.length === 1 &&
          !cur.isHistorical &&
          (cur.homilies ?? []).length === 0
        ) {
          byId.set(hist.id, hist);
        }
      }
      const merged = Array.from(byId.values()).sort((a, b) =>
        b.startDate.localeCompare(a.startDate),
      );
      try {
        localStorage.setItem(LS_KEYS.schedules, JSON.stringify(merged));
        localStorage.setItem('ordo_seeded_2026_history_v1', 'true');
      } catch {
        // Ignore storage errors
      }
      return merged;
    }
    return existing;
  };

  const [savedSchedules, setSavedSchedules] = useState<WeeklySchedule[]>(() => {
    const rawChapels = migrateChapels(loadLocal(LS_KEYS.chapels, OFFICIAL_CHAPEL_SLOTS));
    const initialChapels = needsAndreasMigration
      ? rawChapels.map((c) =>
          c.id === 'rcmc-chapel-635' || c.isRcmcChapel ? { ...c, needsAcolyte: true } : c,
        )
      : rawChapels;
    const rawRules = migrateRules(loadLocal(LS_KEYS.rules, OFFICIAL_RULES));
    const initialRules = needsAndreasMigration
      ? rawRules.map((r) => (r.id === 'rule-rcmc-blank' ? { ...r, enabled: false } : r))
      : rawRules;
    const initialBrothers = migrateBrothers(loadLocal(LS_KEYS.brothers, OFFICIAL_BROTHERS));
    const initialPriests = migratePriests(loadLocal(LS_KEYS.priests, OFFICIAL_PRIESTS));
    const existing = getSeededStoredSchedules();
    if (existing.length > 0) {
      return existing.map((s) => {
        if (s.isHistorical) {
          return migrateScheduleOrder(s, initialBrothers);
        }
        const base = s.massSchedule.some((m) => m.slotId === 'novices-chapel-730')
          ? migrateScheduleOrder(s, initialBrothers)
          : generateWeeklySchedule({
              startDate: s.startDate,
              weekType: s.weekType,
              brothers: initialBrothers,
              chapels: initialChapels,
              rules: initialRules,
              priests: initialPriests,
              history: [],
              seedOffset: 0,
              existingNotes: s.notes,
            });
        return reconcileScheduleWithRoster(
          base,
          initialBrothers,
          initialChapels,
          initialRules,
          initialPriests,
          existing,
          { fillEmptyReaders: true, resolveContradictions: true },
          serviceAdjustments,
        );
      });
    }
    return OFFICIAL_HISTORICAL_SCHEDULES_2026;
  });

  const [activeSchedule, setActiveSchedule] = useState<WeeklySchedule>(() => {
    const rawChapels = migrateChapels(loadLocal(LS_KEYS.chapels, OFFICIAL_CHAPEL_SLOTS));
    const initialChapels = needsAndreasMigration
      ? rawChapels.map((c) =>
          c.id === 'rcmc-chapel-635' || c.isRcmcChapel ? { ...c, needsAcolyte: true } : c,
        )
      : rawChapels;
    const rawRules = migrateRules(loadLocal(LS_KEYS.rules, OFFICIAL_RULES));
    const initialRules = needsAndreasMigration
      ? rawRules.map((r) => (r.id === 'rule-rcmc-blank' ? { ...r, enabled: false } : r))
      : rawRules;
    const initialBrothers = migrateBrothers(loadLocal(LS_KEYS.brothers, OFFICIAL_BROTHERS));
    const initialPriests = migratePriests(loadLocal(LS_KEYS.priests, OFFICIAL_PRIESTS));
    const existing = getSeededStoredSchedules();
    const decWeek = existing.find((s) => s.id === DEFAULT_TARGET_WEEK);
    if (decWeek) {
      if (decWeek.isHistorical) {
        return migrateScheduleOrder(decWeek, initialBrothers);
      }
      if (decWeek.massSchedule.some((m) => m.slotId === 'novices-chapel-730')) {
        const migrated = migrateScheduleOrder(decWeek, initialBrothers);
        return reconcileScheduleWithRoster(
          migrated,
          initialBrothers,
          initialChapels,
          initialRules,
          initialPriests,
          existing,
          { fillEmptyReaders: true, resolveContradictions: true },
          serviceAdjustments,
        );
      }
    }
    return generateWeeklySchedule({
      startDate: DEFAULT_TARGET_WEEK,
      weekType: 'novices',
      brothers: initialBrothers,
      chapels: initialChapels,
      rules: initialRules,
      priests: initialPriests,
      history: existing,
      seedOffset: 0,
      serviceAdjustments,
    });
  });

  const [seedOffset, setSeedOffset] = useState(0);
  const [allowManualOverride, setAllowManualOverride] = useState(false);
  const [manualRepairOpen, setManualRepairOpen] = useState(false);
  const [pendingWeeklyConflict, setPendingWeeklyConflict] = useState<{
    brotherName: string;
    desiredTarget: AssignmentTarget;
    usages: WeeklyUsageSlot[];
  } | null>(null);
  const [isEditUnlocked, setIsEditUnlocked] = useState(false);
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);
  const [eucharisticBoxOpen, setEucharisticBoxOpen] = useState(false);
  const [eucharisticSlotIdx, setEucharisticSlotIdx] = useState<0 | 1>(0);
  const [homiliesBoxOpen, setHomiliesBoxOpen] = useState(false);
  const [homilyDraftDate, setHomilyDraftDate] = useState('');
  const [lcDirectivesOpen, setLcDirectivesOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
  useEffect(() => {
    if (isGuestMode) return;
    safeSetLocal(LS_KEYS.exemptionGroups, JSON.stringify(exemptionGroups));
  }, [exemptionGroups, isGuestMode]);

  const handleCreateExemptionGroup = (
    title: string,
    description: string | undefined,
    defaultActive: boolean,
  ) => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para modificar grupos.');
      return;
    }
    const created: ExemptionGroup = {
      id: `exempt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      title,
      description,
      memberIds: [],
      builtIn: false,
      defaultActive,
    };
    const nextGroups = [...exemptionGroups, created];
    setExemptionGroups(nextGroups);
    void persistWorkspaceEverywhere({ exemptionGroups: nextGroups }, true);
    showToast(`Grupo "${title}" creado`);
  };

  const handleDeleteExemptionGroup = (groupId: string) => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para modificar grupos.');
      return;
    }
    const nextGroups = exemptionGroups.filter((g) => g.id !== groupId || g.builtIn);
    const nextDeleted = recordDeletedId('exemptionGroups', groupId);
    setExemptionGroups(nextGroups);
    void persistWorkspaceEverywhere(
      { exemptionGroups: nextGroups, deletedIds: nextDeleted },
      true,
    );
    showToast('Grupo de exentos eliminado');
  };

  const handleAddExemptionMember = (groupId: string, brotherId: string) => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para modificar grupos.');
      return;
    }
    if (!brotherId) return;
    setExemptionGroups((prev) =>
      prev.map((g) =>
        g.id === groupId && !g.memberIds.includes(brotherId)
          ? { ...g, memberIds: [...g.memberIds, brotherId] }
          : g,
      ),
    );
  };

  const handleRemoveExemptionMember = (groupId: string, brotherId: string) => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para modificar grupos.');
      return;
    }
    setExemptionGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? { ...g, memberIds: g.memberIds.filter((id) => id !== brotherId) }
          : g,
      ),
    );
  };

  const savedScheduleIds = useMemo(
    () => new Set(savedSchedules.map((s) => s.id)),
    [savedSchedules],
  );

  const savedCopyForActive = useMemo(
    () => savedSchedules.find((s) => s.id === activeSchedule.id),
    [savedSchedules, activeSchedule.id],
  );

  const isSavedOrHistorical = Boolean(activeSchedule.isHistorical || savedCopyForActive);
  const isReadOnlySchedule = isGuestMode || (isSavedOrHistorical && !isEditUnlocked);

  const hasUnsavedChanges = useMemo(() => {
    if (!savedCopyForActive) return true;
    const stripMeta = (s: WeeklySchedule) => {
      const { updatedAtIso: _u, ...rest } = s;
      return JSON.stringify(rest);
    };
    return stripMeta(activeSchedule) !== stripMeta(savedCopyForActive);
  }, [activeSchedule, savedCopyForActive]);

  // Persist locally on change (safely guarded against storage quota errors and Guest Mode)
  useEffect(() => {
    if (isGuestMode) return;
    safeSetLocal(LS_KEYS.brothers, JSON.stringify(brothers));
  }, [brothers, isGuestMode]);

  useEffect(() => {
    if (isGuestMode) return;
    safeSetLocal(LS_KEYS.rules, JSON.stringify(rules));
  }, [rules, isGuestMode]);

  useEffect(() => {
    if (isGuestMode) return;
    safeSetLocal(LS_KEYS.chapels, JSON.stringify(chapels));
  }, [chapels, isGuestMode]);

  useEffect(() => {
    if (isGuestMode) return;
    safeSetLocal(LS_KEYS.priests, JSON.stringify(priests));
  }, [priests, isGuestMode]);

  useEffect(() => {
    if (isGuestMode) return;
    safeSetLocal(LS_KEYS.schedules, JSON.stringify(savedSchedules));
  }, [savedSchedules, isGuestMode]);

  useEffect(() => {
    if (isGuestMode) return;
    safeSetLocal(LS_KEYS.serviceAdjustments, JSON.stringify(serviceAdjustments));
  }, [serviceAdjustments, isGuestMode]);

  const applyMergedWorkspaceSnapshot = (merged: PersistedWorkspaceSnapshot) => {
    const nextBros = migrateBrothers(
      Array.isArray(merged.brothers) && merged.brothers.length > 0
        ? merged.brothers
        : OFFICIAL_BROTHERS,
    );
    const nextRules = migrateRules(
      Array.isArray(merged.rules) && merged.rules.length > 0
        ? merged.rules
        : OFFICIAL_RULES,
    );
    const nextChapels = migrateChapels(
      Array.isArray(merged.chapels) && merged.chapels.length > 0
        ? merged.chapels
        : OFFICIAL_CHAPEL_SLOTS,
    );
    const nextPriests = migratePriests(
      Array.isArray(merged.priests) && merged.priests.length > 0
        ? merged.priests
        : OFFICIAL_PRIESTS,
    );
    const nextExemptions = migrateExemptionGroups(
      merged.exemptionGroups,
      loadLocal(LS_KEYS.roleGroups, {}),
    );
    const nextFolders =
      Array.isArray(merged.specialFolders) && merged.specialFolders.length > 0
        ? merged.specialFolders
        : DEFAULT_SPECIAL_FOLDERS;
    const nextSpecials = (merged.specialMasses ?? []).map((sched) => {
      const folder = nextFolders.find((f) => f.id === sched.folderId);
      const scopes = [...(folder ? [folder] : []), sched];
      return sanitizeSpecialMassScheduleGroups(
        sched,
        resolveEffectiveBrothers(nextBros, nextExemptions, scopes),
        resolveEffectiveRules(nextRules, scopes),
      );
    });
    const customDesigns = (merged.specialDesignPresets ?? []).filter((p) => !p.builtIn);
    const nextDesigns = [...BUILTIN_SPECIAL_DESIGN_PRESETS, ...customDesigns];
    const nextSchedules = (merged.savedSchedules ?? [])
      .map((s) => migrateScheduleOrder(s, nextBros))
      .sort((a, b) => b.startDate.localeCompare(a.startDate));
    const nextAdjustments = merged.serviceAdjustments ?? [];
    const nextDeleted = merged.deletedIds ?? EMPTY_DELETED_IDS;
    const nextSources = merged.importedSources ?? [];

    setBrothers(nextBros);
    setRules(nextRules);
    setChapels(nextChapels);
    setPriests(nextPriests);
    setExemptionGroups(nextExemptions);
    setSpecialFolders(nextFolders);
    if (nextSpecials.length > 0) setSpecialMasses(nextSpecials);
    setSpecialDesignPresets(nextDesigns);
    if (nextSchedules.length > 0) {
      setSavedSchedules(nextSchedules);
      const matchingActive =
        nextSchedules.find((s) => s.id === activeSchedule.id) ??
        nextSchedules.find((s) => s.id === DEFAULT_TARGET_WEEK) ??
        nextSchedules[0];
      if (matchingActive) setActiveSchedule(matchingActive);
    }
    setServiceAdjustments(nextAdjustments);
    setDeletedIds(nextDeleted);
    setWorkspaceUpdatedAtIso(merged.updatedAtIso);

    safeSetLocal(LS_KEYS.brothers, JSON.stringify(nextBros));
    safeSetLocal(LS_KEYS.rules, JSON.stringify(nextRules));
    safeSetLocal(LS_KEYS.chapels, JSON.stringify(nextChapels));
    safeSetLocal(LS_KEYS.priests, JSON.stringify(nextPriests));
    safeSetLocal(LS_KEYS.exemptionGroups, JSON.stringify(nextExemptions));
    safeSetLocal(LS_KEYS.specialFolders, JSON.stringify(nextFolders));
    if (nextSpecials.length > 0) {
      safeSetLocal(LS_KEYS.specialMasses, JSON.stringify(nextSpecials));
    }
    safeSetLocal(LS_KEYS.specialDesigns, JSON.stringify(customDesigns));
    if (nextSchedules.length > 0) {
      safeSetLocal(LS_KEYS.schedules, JSON.stringify(nextSchedules));
    }
    safeSetLocal(LS_KEYS.serviceAdjustments, JSON.stringify(nextAdjustments));
    safeSetLocal(LS_KEYS.deletedIds, JSON.stringify(nextDeleted));
    safeSetLocal(LS_KEYS.importedSources, JSON.stringify(nextSources));
    safeSetLocal(LS_KEYS.workspaceUpdatedAt, merged.updatedAtIso);

    void saveSnapshotToIndexedDb({
      ...merged,
      brothers: nextBros,
      rules: nextRules,
      chapels: nextChapels,
      priests: nextPriests,
      exemptionGroups: nextExemptions,
      specialFolders: nextFolders,
      specialMasses: nextSpecials.length > 0 ? nextSpecials : specialMasses,
      specialDesignPresets: customDesigns,
      savedSchedules: nextSchedules.length > 0 ? nextSchedules : savedSchedules,
      serviceAdjustments: nextAdjustments,
      deletedIds: nextDeleted,
      importedSources: nextSources,
    });
  };

  // Startup hydration from IndexedDB + Server (/api/workspace) so uploaded docs stay saved online
  useEffect(() => {
    let cancelled = false;
    const hydrateWorkspace = async () => {
      try {
        const localInitial = buildWorkspaceSnapshot(
          { updatedAtIso: workspaceUpdatedAtIso || '' },
          Boolean(workspaceUpdatedAtIso),
        );
        const idbSnap = await loadSnapshotFromIndexedDb();
        let currentBase = localInitial;
        if (idbSnap) {
          const { merged } = mergeWorkspaceSnapshots(localInitial, idbSnap);
          currentBase = merged;
        }

        const serverRes = await fetchServerWorkspace();
        if (cancelled) return;
        setServerSyncAvailable(serverRes.available);

        if (serverRes.exists && serverRes.workspace) {
          const { merged, needsServerPush } = mergeWorkspaceSnapshots(
            currentBase,
            serverRes.workspace,
          );
          applyMergedWorkspaceSnapshot(merged);
          if (needsServerPush) {
            void saveServerWorkspace({ ...merged, hasUserData: true });
          }
        } else {
          if (idbSnap) {
            applyMergedWorkspaceSnapshot(currentBase);
          }
          if (serverRes.available) {
            // Seed server store with current workspace (including any prior localStorage uploads)
            const initialPush: PersistedWorkspaceSnapshot = {
              ...currentBase,
              updatedAtIso: currentBase.updatedAtIso || new Date().toISOString(),
            };
            void saveServerWorkspace(initialPush);
          } else {
            // Static hosting fallback (e.g. GitHub Pages): optionally load ./workspace-seed.json if present
            try {
              const seedRes = await fetch('./workspace-seed.json', { cache: 'no-store' });
              const cType = seedRes.headers.get('content-type') || '';
              if (seedRes.ok && cType.includes('application/json')) {
                const seedJson = (await seedRes.json()) as PersistedWorkspaceSnapshot;
                if (seedJson && typeof seedJson === 'object' && !cancelled) {
                  const { merged } = mergeWorkspaceSnapshots(currentBase, seedJson);
                  applyMergedWorkspaceSnapshot(merged);
                }
              }
            } catch {
              // No static workspace-seed.json provided
            }
          }
        }
      } finally {
        if (!cancelled) {
          hasHydratedWorkspaceRef.current = true;
        }
      }
    };

    void hydrateWorkspace();
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced background sync to IndexedDB & Server after initial hydration (disabled in Guest Mode)
  useEffect(() => {
    if (!hasHydratedWorkspaceRef.current || isGuestMode) return;
    const snapshot = buildWorkspaceSnapshot({}, true);
    void saveSnapshotToIndexedDb(snapshot);
    if (!serverSyncAvailable) return;
    const timer = window.setTimeout(() => {
      void saveServerWorkspace(snapshot);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [
    brothers,
    rules,
    chapels,
    priests,
    savedSchedules,
    specialFolders,
    specialMasses,
    specialDesignPresets,
    exemptionGroups,
    serviceAdjustments,
    serverSyncAvailable,
    isGuestMode,
  ]);

  // Startup connection check & Auth subscription
  useEffect(() => {
    if (hasFirestoreConfigured) {
      testConnection();
    }
    const unsub = subscribeToAuth(async (u) => {
      setUser(u);
      setAuthLoading(false);
      if (u) {
        try {
          await ensureUserWorkspace(u);
          const cloud = await loadCloudWorkspace(u.uid);
          const nextBrothers = cloud.brothers ? migrateBrothers(cloud.brothers) : brothers;
          const nextRules = cloud.rules ? migrateRules(cloud.rules) : rules;
          const nextChapels = cloud.chapels ? migrateChapels(cloud.chapels) : chapels;
          const nextPriests = cloud.priests ? migratePriests(cloud.priests) : priests;
          if (cloud.brothers) setBrothers(nextBrothers);
          if (cloud.rules) setRules(nextRules);
          if (cloud.chapels) setChapels(nextChapels);
          if (cloud.priests) setPriests(nextPriests);
          if (cloud.brothers || cloud.rules) {
            setSpecialMasses((prev) =>
              prev.map((sched) => {
                const folder = specialFolders.find((f) => f.id === sched.folderId);
                const scopes = [...(folder ? [folder] : []), sched];
                return sanitizeSpecialMassScheduleGroups(
                  sched,
                  resolveEffectiveBrothers(nextBrothers, exemptionGroups, scopes),
                  resolveEffectiveRules(nextRules, scopes),
                );
              }),
            );
          }
          if (cloud.schedules.length > 0) {
            const migratedCloud = cloud.schedules.map((s) => migrateScheduleOrder(s, nextBrothers));
            const localSaved = loadLocal<WeeklySchedule[]>(LS_KEYS.schedules, []).map((s) =>
              migrateScheduleOrder(s, nextBrothers),
            );
            const mergedById = new Map<string, WeeklySchedule>();
            for (const ls of localSaved) mergedById.set(ls.id, ls);
            for (const cs of migratedCloud) mergedById.set(cs.id, cs);
            const rawMerged = Array.from(mergedById.values()).sort((a, b) =>
              b.startDate.localeCompare(a.startDate),
            );
            const mergedList = rawMerged.map((s) =>
              s.isHistorical
                ? s
                : reconcileScheduleWithRoster(
                    s,
                    nextBrothers,
                    nextChapels,
                    nextRules,
                    nextPriests,
                    rawMerged,
                    { fillEmptyReaders: true, resolveContradictions: true },
                  ),
            );
            setSavedSchedules(mergedList);
            const target =
              mergedList.find((s) => s.id === activeSchedule.id) ??
              mergedList.find((s) => s.id === DEFAULT_TARGET_WEEK) ??
              mergedList[0];
            if (target) {
              setActiveSchedule(target);
            }
          } else {
            setActiveSchedule((prev) =>
              prev.isHistorical
                ? prev
                : reconcileScheduleWithRoster(
                    prev,
                    nextBrothers,
                    nextChapels,
                    nextRules,
                    nextPriests,
                    savedSchedules,
                    { fillEmptyReaders: true, resolveContradictions: true },
                  ),
            );
          }
        } catch (err) {
          setSyncError(err instanceof Error ? err.message : 'Error loading cloud data.');
        }
      }
    });
    return unsub;
  }, []);

  const showToast = (msg: string) => {
    setSyncNotice(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setSyncNotice(null);
      toastTimerRef.current = null;
    }, 2800);
  };

  const handleAuthAction = async () => {
    setSyncError(null);
    if (user) {
      await logoutUser();
      showToast('Signed out');
      return;
    }
    try {
      const signedUser = await googleSignIn();
      showToast(`Signed in as ${signedUser.displayName || signedUser.email}`);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Could not sign in with Google.');
    }
  };

  const effectiveActiveRules = useMemo(
    () => resolveEffectiveRules(rules, [activeSchedule]),
    [rules, activeSchedule],
  );

  const effectiveActiveBrothers = useMemo(
    () => resolveEffectiveBrothers(brothers, exemptionGroups, [activeSchedule]),
    [brothers, exemptionGroups, activeSchedule],
  );

  // Live validation of the active schedule against effective scoped rules and exemption groups
  const violations = useMemo(
    () =>
      validateSchedule(
        activeSchedule,
        effectiveActiveBrothers,
        chapels,
        effectiveActiveRules,
        priests,
      ),
    [activeSchedule, effectiveActiveBrothers, chapels, effectiveActiveRules, priests],
  );

  const litInfo = useMemo(
    () => getLiturgicalWeekInfo(activeSchedule.startDate),
    [activeSchedule.startDate],
  );

  const mergedWeekDays = useMemo<MergedCalendarDay[]>(() => {
    const monIso = formatIsoDate(getMondayOfWeek(parseIsoDate(activeSchedule.startDate)));
    const sunIso = formatIsoDate(addDays(parseIsoDate(monIso), 6));
    const list: MergedCalendarDay[] = [];
    for (const m of mergedCalendarMonths) {
      for (const d of m.days as MergedCalendarDay[]) {
        if (d.dateIso >= monIso && d.dateIso <= sunIso) list.push(d);
      }
    }
    return list;
  }, [activeSchedule.startDate, mergedCalendarMonths]);

  const eucharisticCandidates = useMemo(
    () =>
      sortHumanistsForEucharisticHour(
        effectiveActiveBrothers.filter((b) => b.active && !b.preachedEucharisticHour),
      ),
    [effectiveActiveBrothers],
  );

  const openWeeklyConflictIfAny = (
    target: AssignmentTarget,
    brotherName: string,
  ): boolean => {
    if (!brotherName.trim()) return false;
    const usages = findWeeklyBrotherUsages(
      activeSchedule,
      brotherName,
      target,
      effectiveActiveBrothers,
      chapels,
    );
    if (usages.length === 0) return false;
    setSyncError(null);
    setPendingWeeklyConflict({
      brotherName,
      desiredTarget: target,
      usages,
    });
    return true;
  };

  const handleChangeEucharisticHour = (index: 0 | 1, brotherName: string) => {
    if (isReadOnlySchedule) {
      showToast('Documento en solo lectura. Pulsa "Editar" para modificar.');
      return;
    }
    const target: AssignmentTarget = { section: 'eucharisticHour', index };
    if (openWeeklyConflictIfAny(target, brotherName)) return;
    const conflict = findAssignmentConflict(
      activeSchedule,
      target,
      brotherName,
      effectiveActiveRules,
      effectiveActiveBrothers,
      chapels,
      allowManualOverride,
    );
    if (conflict) {
      setSyncError(conflict);
      return;
    }
    setSyncError(null);
    setActiveSchedule((prev) => applyWeeklyTargetValue(prev, target, brotherName));
  };

  const handleChangeReader = (dayIndex: number, brotherName: string) => {
    if (isReadOnlySchedule) return;
    const target: AssignmentTarget = { section: 'reader', dayIndex };
    if (openWeeklyConflictIfAny(target, brotherName)) return;
    const conflict = findAssignmentConflict(
      activeSchedule,
      target,
      brotherName,
      effectiveActiveRules,
      effectiveActiveBrothers,
      chapels,
      allowManualOverride,
    );
    if (conflict) {
      setSyncError(conflict);
      return;
    }
    setSyncError(null);
    setActiveSchedule((prev) => applyWeeklyTargetValue(prev, target, brotherName));
  };

  const handleChangeCrossBearer = (index: 0 | 1, brotherName: string) => {
    if (isReadOnlySchedule) return;
    const target: AssignmentTarget = { section: 'crossBearer', index };
    if (openWeeklyConflictIfAny(target, brotherName)) return;
    const conflict = findAssignmentConflict(
      activeSchedule,
      target,
      brotherName,
      effectiveActiveRules,
      effectiveActiveBrothers,
      chapels,
      allowManualOverride,
    );
    if (conflict) {
      setSyncError(conflict);
      return;
    }
    setSyncError(null);
    setActiveSchedule((prev) => applyWeeklyTargetValue(prev, target, brotherName));
  };

  const handleAddExtraCrossBearer = (date: string, brotherName: string) => {
    if (isReadOnlySchedule) return;
    const cleanDate = date.trim();
    if (!cleanDate) return;
    const entry: CrossBearerEntry = {
      id: `cb-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: cleanDate,
      brother: brotherName.trim(),
    };
    setActiveSchedule((prev) => ({
      ...prev,
      extraCrossBearers: [...(prev.extraCrossBearers ?? []), entry].sort((a, b) =>
        a.date.localeCompare(b.date),
      ),
    }));
  };

  const handleChangeExtraCrossBearerDate = (entryId: string, date: string) => {
    if (isReadOnlySchedule) return;
    setActiveSchedule((prev) => ({
      ...prev,
      extraCrossBearers: (prev.extraCrossBearers ?? [])
        .map((c) => (c.id === entryId ? { ...c, date } : c))
        .sort((a, b) => a.date.localeCompare(b.date)),
    }));
  };

  const handleChangeExtraCrossBearerBrother = (entryId: string, brotherName: string) => {
    if (isReadOnlySchedule) return;
    setActiveSchedule((prev) => ({
      ...prev,
      extraCrossBearers: (prev.extraCrossBearers ?? []).map((c) =>
        c.id === entryId ? { ...c, brother: brotherName } : c,
      ),
    }));
  };

  const handleRemoveExtraCrossBearer = (entryId: string) => {
    if (isReadOnlySchedule) return;
    setActiveSchedule((prev) => ({
      ...prev,
      extraCrossBearers: (prev.extraCrossBearers ?? []).filter((c) => c.id !== entryId),
    }));
  };

  const handleChangePrayersOfTheFaithful = (dayIndex: number, brotherName: string) => {
    if (isReadOnlySchedule) return;
    const target: AssignmentTarget = { section: 'prayersOfTheFaithful', dayIndex };
    if (openWeeklyConflictIfAny(target, brotherName)) return;
    const conflict = findAssignmentConflict(
      activeSchedule,
      target,
      brotherName,
      effectiveActiveRules,
      effectiveActiveBrothers,
      chapels,
      allowManualOverride,
    );
    if (conflict) {
      setSyncError(conflict);
      return;
    }
    setSyncError(null);
    setActiveSchedule((prev) => applyWeeklyTargetValue(prev, target, brotherName));
  };

  const eligibleHomilyPriests = useMemo(
    () =>
      [...priests.filter((p) => p.active && p.homilyEligible !== false)].sort((a, b) =>
        a.name.localeCompare(b.name, 'es'),
      ),
    [priests],
  );

  const handleAddHomily = (date: string, priestName: string) => {
    if (isReadOnlySchedule) return;
    const cleanDate = date.trim();
    const cleanPriest = priestName.trim();
    if (!cleanDate || !cleanPriest) return;
    const newEntry: HomilyAssignment = {
      id: `hom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: cleanDate,
      priest: cleanPriest,
    };
    setActiveSchedule((prev) => ({
      ...prev,
      homilies: [...(prev.homilies ?? []), newEntry].sort((a, b) => a.date.localeCompare(b.date)),
    }));
    showToast(`${cleanPriest} assigned for homily (${formatHomilyDateLabel(cleanDate)})`);
  };

  const handleRemoveHomily = (homilyId: string) => {
    if (isReadOnlySchedule) return;
    setActiveSchedule((prev) => ({
      ...prev,
      homilies: (prev.homilies ?? []).filter((h) => h.id !== homilyId),
    }));
  };

  const handleChangeHomilyPriest = (homilyId: string, priestName: string) => {
    if (isReadOnlySchedule) return;
    setActiveSchedule((prev) => ({
      ...prev,
      homilies: (prev.homilies ?? []).map((h) =>
        h.id === homilyId ? { ...h, priest: priestName } : h,
      ),
    }));
  };

  const handleChangeHomilyDate = (homilyId: string, date: string) => {
    if (isReadOnlySchedule) return;
    setActiveSchedule((prev) => ({
      ...prev,
      homilies: (prev.homilies ?? [])
        .map((h) => (h.id === homilyId ? { ...h, date } : h))
        .sort((a, b) => a.date.localeCompare(b.date)),
    }));
  };

  // Switch week date (snaps to Monday)
  const handleSelectDate = (isoDate: string, overrideWeekType?: WeekType) => {
    if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return;
    const monday = formatIsoDate(getMondayOfWeek(parseIsoDate(isoDate)));
    const nextType = overrideWeekType ?? activeSchedule.weekType;
    const found = overrideWeekType
      ? savedSchedules.find((s) => s.id === monday && s.weekType === overrideWeekType)
      : savedSchedules.find((s) => s.id === monday);
    if (found && !overrideWeekType) {
      setSeedOffset(0);
      setSyncError(null);
      setIsEditUnlocked(false);
      setAllowManualOverride(false);
      setActiveSchedule(migrateScheduleOrder(found, brothers));
      return;
    }
    const effectiveHistory =
      activeSchedule.id === monday
        ? savedSchedules
        : [activeSchedule, ...savedSchedules.filter((s) => s.id !== activeSchedule.id)];
    const defaultBros = resolveEffectiveBrothers(brothers, exemptionGroups, []);
    const generated = generateWeeklySchedule({
      startDate: monday,
      weekType: nextType,
      brothers: defaultBros,
      chapels,
      rules,
      priests,
      serviceAdjustments,
      history: effectiveHistory,
      seedOffset: 0,
      existingNotes: activeSchedule.notes,
    });
    setSeedOffset(0);
    setSyncError(null);
    setIsEditUnlocked(false);
    setAllowManualOverride(false);
    setActiveSchedule(generated);
  };

  const handleStepWeek = (deltaWeeks: number) => {
    const mon = parseIsoDate(activeSchedule.startDate);
    const nextMon = formatIsoDate(addDays(mon, deltaWeeks * 7));
    handleSelectDate(nextMon);
  };

  const handleRegenerate = (nextType?: WeekType) => {
    if (isReadOnlySchedule) return;
    const nextOffset = nextType ? seedOffset : seedOffset + 1;
    setSeedOffset(nextOffset);
    setSyncError(null);
    const regenerated = generateWeeklySchedule({
      startDate: activeSchedule.startDate,
      weekType: nextType ?? activeSchedule.weekType,
      brothers: effectiveActiveBrothers,
      chapels,
      rules: effectiveActiveRules,
      priests,
      serviceAdjustments,
      history: savedSchedules,
      seedOffset: nextOffset,
      existingNotes: activeSchedule.notes,
      existingCrossBearer: activeSchedule.crossBearer,
      existingHomilies: activeSchedule.homilies,
      existingEucharisticHour: activeSchedule.eucharisticHour,
    });
    setActiveSchedule({
      ...regenerated,
      ...(nextType && activeSchedule.design ? { design: activeSchedule.design } : {}),
      ...(nextType && activeSchedule.designPresetId
        ? { designPresetId: activeSchedule.designPresetId }
        : {}),
      ...(activeSchedule.isHistorical ? { isHistorical: true } : {}),
      ...(activeSchedule.extraCrossBearers?.length
        ? { extraCrossBearers: activeSchedule.extraCrossBearers }
        : {}),
      ...(activeSchedule.ruleOverrides
        ? { ruleOverrides: activeSchedule.ruleOverrides }
        : {}),
      ...(activeSchedule.customRules?.length
        ? { customRules: activeSchedule.customRules }
        : {}),
      ...(activeSchedule.exemptionGroupOverrides
        ? { exemptionGroupOverrides: activeSchedule.exemptionGroupOverrides }
        : {}),
    });
  };

  const handleSaveSchedule = async () => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para guardar semanas.');
      return;
    }
    setIsSavingSchedule(true);
    setSyncError(null);
    const wasAlreadySaved = savedSchedules.some((s) => s.id === activeSchedule.id);
    const toSave: WeeklySchedule = {
      ...activeSchedule,
      sourceLanguage: activeSchedule.sourceLanguage ?? 'en',
      updatedAtIso: new Date().toISOString(),
    };
    const nextSaved = [toSave, ...savedSchedules.filter((s) => s.id !== toSave.id)].sort((a, b) =>
      b.startDate.localeCompare(a.startDate),
    );
    setSavedSchedules(nextSaved);
    safeSetLocal(LS_KEYS.schedules, JSON.stringify(nextSaved));
    setActiveSchedule(toSave);
    setIsEditUnlocked(false);
    setAllowManualOverride(false);

    try {
      const savedOnServer = await persistWorkspaceEverywhere(
        { savedSchedules: nextSaved },
        true,
      );
      if (user && hasFirestoreConfigured) {
        await saveCloudSchedule(user.uid, toSave);
        showToast(
          wasAlreadySaved
            ? 'Week updated in history and cloud'
            : 'Week saved to history and cloud',
        );
      } else if (savedOnServer) {
        showToast(
          wasAlreadySaved
            ? 'Week updated and saved online'
            : 'Week saved to history and online',
        );
      } else {
        showToast(
          wasAlreadySaved
            ? 'Changes saved to history'
            : 'Week saved to history',
        );
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Error saving schedule.');
    } finally {
      setIsSavingSchedule(false);
    }
  };

  const handleDeleteSavedSchedule = async (id: string) => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para eliminar semanas.');
      return;
    }
    const nextSaved = savedSchedules.filter((s) => s.id !== id);
    const nextDeleted = recordDeletedId('schedules', id);
    setSavedSchedules(nextSaved);
    safeSetLocal(LS_KEYS.schedules, JSON.stringify(nextSaved));
    void persistWorkspaceEverywhere(
      { savedSchedules: nextSaved, deletedIds: nextDeleted },
      true,
    );
    showToast('Week removed from history');
    if (user && hasFirestoreConfigured) {
      try {
        await deleteCloudSchedule(user.uid, id);
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Error deleting from Firestore.');
      }
    }
  };

  const handleImportWeeks = async (
    incoming: WeeklySchedule[],
    sourceKeys: string[] = [],
  ) => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para importar semanas.');
      return;
    }
    if (incoming.length === 0) return;
    setSyncError(null);
    const cleanedIncoming: WeeklySchedule[] = incoming.map((imp) => ({
      ...migrateScheduleOrder(imp, brothers),
      isHistorical: true,
      updatedAtIso: new Date().toISOString(),
    }));
    const byId = new Map<string, WeeklySchedule>();
    for (const s of savedSchedules) byId.set(s.id, s);
    for (const imp of cleanedIncoming) {
      byId.set(imp.id, imp);
    }
    const nextSaved = Array.from(byId.values()).sort((a, b) =>
      b.startDate.localeCompare(a.startDate),
    );
    setSavedSchedules(nextSaved);
    safeSetLocal(LS_KEYS.schedules, JSON.stringify(nextSaved));

    const prevSources = loadLocal<string[]>(LS_KEYS.importedSources, []);
    const mergedSources = Array.from(new Set([...prevSources, ...sourceKeys]));
    safeSetLocal(LS_KEYS.importedSources, JSON.stringify(mergedSources));

    // If active week was imported, update it on screen too (locked in read-only mode)
    const updatedActive = cleanedIncoming.find((s) => s.id === activeSchedule.id);
    if (updatedActive) {
      setActiveSchedule(updatedActive);
      setIsEditUnlocked(false);
      setAllowManualOverride(false);
    }

    const savedOnServer = await persistWorkspaceEverywhere(
      { savedSchedules: nextSaved, importedSources: mergedSources },
      true,
    );

    if (user && hasFirestoreConfigured) {
      try {
        for (const imp of cleanedIncoming) {
          await saveCloudSchedule(user.uid, imp);
        }
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Error syncing imported weeks to cloud.');
      }
    }

    showToast(
      savedOnServer
        ? `Imported and saved online: ${incoming.length} ${incoming.length === 1 ? 'week' : 'weeks'}`
        : `Imported ${incoming.length} ${incoming.length === 1 ? 'week' : 'weeks'} into rotation history (read-only)`,
    );
  };

  const handleExportFullBackup = () => {
    const snapshot = buildWorkspaceSnapshot({}, true);
    const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ordo-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Respaldo completo descargado (.json)');
  };

  const handleImportFullBackup = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para restaurar respaldos.');
      return;
    }
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PersistedWorkspaceSnapshot;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.savedSchedules)) {
        setSyncError('El archivo seleccionado no es un respaldo válido del Ordo.');
        return;
      }
      const current = buildWorkspaceSnapshot({}, true);
      const { merged } = mergeWorkspaceSnapshots(current, {
        ...parsed,
        updatedAtIso: new Date().toISOString(),
        hasUserData: true,
      });
      applyMergedWorkspaceSnapshot(merged);
      await saveServerWorkspace(merged);
      showToast(
        `Respaldo restaurado (${merged.savedSchedules.length} semanas, ${merged.specialMasses.length} programas especiales).`,
      );
    } catch {
      setSyncError('No se pudo leer el archivo de respaldo (.json).');
    }
  };

  const handleUnlockEdit = () => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para modificar horarios.');
      return;
    }
    setIsEditUnlocked(true);
    setSyncError(null);
  };

  const handleCancelReadOnlyEdit = () => {
    if (savedCopyForActive) {
      setActiveSchedule(migrateScheduleOrder(savedCopyForActive, brothers));
    }
    setAllowManualOverride(false);
    setSyncError(null);
    setIsEditUnlocked(false);
  };

  // Config mutators with optional cloud persistence
  const persistConfig = async (
    type: 'roster' | 'rules' | 'chapels' | 'priests',
    items: Brother[] | LiturgicalRule[] | ChapelSlot[] | Priest[],
  ) => {
    if (!user || isGuestMode) return;
    try {
      await saveCloudConfig(user.uid, type, items);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Sync error.');
    }
  };

  const updateBrothers = (next: Brother[], nextRulesOverride?: LiturgicalRule[]) => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para guardar cambios.');
      return;
    }
    setBrothers(next);
    void persistConfig('roster', next);
    const baseRules = nextRulesOverride ?? rules;
    setActiveSchedule((prev) => {
      if (prev.isHistorical || (savedSchedules.some((s) => s.id === prev.id) && !isEditUnlocked)) {
        return prev;
      }
      const prevEffRules = resolveEffectiveRules(baseRules, [prev]);
      const prevEffBros = resolveEffectiveBrothers(next, exemptionGroups, [prev]);
      return reconcileScheduleWithRoster(
        prev,
        prevEffBros,
        chapels,
        prevEffRules,
        priests,
        savedSchedules,
        {
          fillEmptyReaders: true,
          resolveContradictions: !allowManualOverride,
        },
        serviceAdjustments,
      );
    });
  };

  const handleToggleExcludeBrother = (id: string) => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para guardar cambios.');
      return;
    }
    let turningOnExclusion = false;
    const next = brothers.map((item) => {
      if (item.id !== id) return item;
      const nextExcluded = !item.excludeFromAcolyte;
      if (nextExcluded) turningOnExclusion = true;
      return {
        ...item,
        excludeFromAcolyte: nextExcluded,
        canRead: !nextExcluded,
      };
    });
    let nextRules = rules;
    if (turningOnExclusion) {
      const exclRule = rules.find((r) => r.id === 'rule-acolyte-exclusions');
      if (exclRule && !exclRule.enabled) {
        nextRules = rules.map((r) =>
          r.id === 'rule-acolyte-exclusions' ? { ...r, enabled: true } : r,
        );
        setRules(nextRules);
        void persistConfig('rules', nextRules);
      }
    }
    updateBrothers(next, nextRules);
  };

  const handleToggleCanReadBrother = (id: string) => {
    const next = brothers.map((item) =>
      item.id === id ? { ...item, canRead: !canBrotherRead(item) } : item,
    );
    updateBrothers(next);
  };

  const handleToggleCanReadEs = (id: string) => {
    const next = brothers.map((item) =>
      item.id === id ? { ...item, canReadEs: item.canReadEs === false } : item,
    );
    updateBrothers(next);
  };

  const handleToggleCanReadEn = (id: string) => {
    const next = brothers.map((item) =>
      item.id === id ? { ...item, canReadEn: item.canReadEn === false } : item,
    );
    updateBrothers(next);
  };

  const handleToggleCanSing = (id: string) => {
    const next = brothers.map((item) =>
      item.id === id ? { ...item, canSing: !item.canSing } : item,
    );
    updateBrothers(next);
  };

  const updateRules = (next: LiturgicalRule[]) => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para cambiar reglas.');
      return;
    }
    setRules(next);
    void persistConfig('rules', next);
    setActiveSchedule((prev) => {
      if (prev.isHistorical || (savedSchedules.some((s) => s.id === prev.id) && !isEditUnlocked)) {
        return prev;
      }
      const prevEffRules = resolveEffectiveRules(next, [prev]);
      const prevEffBros = resolveEffectiveBrothers(brothers, exemptionGroups, [prev]);
      return reconcileScheduleWithRoster(
        prev,
        prevEffBros,
        chapels,
        prevEffRules,
        priests,
        savedSchedules,
        {
          fillEmptyReaders: true,
          resolveContradictions: !allowManualOverride,
        },
        serviceAdjustments,
      );
    });
  };

  const updateChapels = (next: ChapelSlot[]) => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para cambiar capillas.');
      return;
    }
    setChapels(next);
    void persistConfig('chapels', next);
  };

  const updatePriests = (next: Priest[]) => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para cambiar padres.');
      return;
    }
    setPriests(next);
    void persistConfig('priests', next);
    setActiveSchedule((prev) => {
      if (prev.isHistorical || (savedSchedules.some((s) => s.id === prev.id) && !isEditUnlocked)) {
        return prev;
      }
      const prevEffRules = resolveEffectiveRules(rules, [prev]);
      const prevEffBros = resolveEffectiveBrothers(brothers, exemptionGroups, [prev]);
      return reconcileScheduleWithRoster(
        prev,
        prevEffBros,
        chapels,
        prevEffRules,
        next,
        savedSchedules,
        {
          fillEmptyReaders: true,
          resolveContradictions: !allowManualOverride,
        },
        serviceAdjustments,
      );
    });
  };

  const handleSetPriestCohort = (
    priestId: string,
    cohort: PriestCohortMode | null,
  ) => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para cambiar grupos de padres.');
      return;
    }
    const next = priests.map((p) =>
      p.id === priestId
        ? {
            ...p,
            acolyteCohort: cohort,
            allowOtherAcolytes: cohort === 'both',
          }
        : p,
    );
    updatePriests(next);
  };

  const handleRepairWeeklySchedule = () => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para reparar.');
      return;
    }
    if (isReadOnlySchedule) {
      setIsEditUnlocked(true);
    }
    const repaired = repairWeeklySchedule(
      activeSchedule,
      effectiveActiveBrothers,
      chapels,
      effectiveActiveRules,
      priests,
      savedSchedules,
      serviceAdjustments,
    );
    const remaining = validateSchedule(
      repaired,
      effectiveActiveBrothers,
      chapels,
      effectiveActiveRules,
      priests,
    );
    setAllowManualOverride(false);
    setSyncError(null);
    setActiveSchedule(repaired);
    showToast(
      remaining.length === 0
        ? 'Horario reparado: todas las reglas se cumplen.'
        : `Horario reparado según las reglas (${remaining.length} aviso(s) restante(s)).`,
    );
  };

  const applyActiveSchedulePolicyUpdate = (nextSchedule: WeeklySchedule) => {
    if (isReadOnlySchedule) {
      showToast('Documento en solo lectura. Pulsa "Editar" para modificar.');
      return;
    }
    const nextEffRules = resolveEffectiveRules(rules, [nextSchedule]);
    const nextEffBros = resolveEffectiveBrothers(
      brothers,
      exemptionGroups,
      [nextSchedule],
    );
    setSyncError(null);
    setActiveSchedule(
      reconcileScheduleWithRoster(
        nextSchedule,
        nextEffBros,
        chapels,
        nextEffRules,
        priests,
        savedSchedules,
        {
          fillEmptyReaders: true,
          resolveContradictions: !allowManualOverride,
        },
        serviceAdjustments,
      ),
    );
  };

  const handleChangeMassAcolyte = (slotId: string, acolyteName: string) => {
    if (isReadOnlySchedule) {
      showToast('Documento en solo lectura. Pulsa "Editar" para modificar.');
      return;
    }
    const target: AssignmentTarget = { section: 'acolyte', slotId };
    if (openWeeklyConflictIfAny(target, acolyteName)) return;
    const conflict = findAssignmentConflict(
      activeSchedule,
      target,
      acolyteName,
      effectiveActiveRules,
      effectiveActiveBrothers,
      chapels,
      allowManualOverride,
      priests,
    );
    if (conflict) {
      setSyncError(conflict);
      return;
    }
    setSyncError(null);
    setActiveSchedule((prev) => applyWeeklyTargetValue(prev, target, acolyteName));
  };

  const handleSelectOtherAcolyteForPriest = (
    priestId: string,
    slotId: string,
    acolyteName: string,
  ) => {
    if (isReadOnlySchedule) {
      showToast('Documento en solo lectura. Pulsa "Editar" para modificar.');
      return;
    }
    const targetPriest = priests.find((p) => p.id === priestId);
    const needsEnableOpenMode =
      Boolean(acolyteName.trim()) &&
      Boolean(targetPriest?.ordinaryAcolytes?.length) &&
      !targetPriest?.allowOtherAcolytes &&
      !isBrotherOrdinaryForPriest(acolyteName, targetPriest);

    const effectivePriests = needsEnableOpenMode
      ? priests.map((p) =>
          p.id === priestId ? { ...p, allowOtherAcolytes: true } : p,
        )
      : priests;

    const conflict = findAssignmentConflict(
      activeSchedule,
      { section: 'acolyte', slotId },
      acolyteName,
      effectiveActiveRules,
      effectiveActiveBrothers,
      chapels,
      false,
      effectivePriests,
    );
    if (conflict) {
      setSyncError(conflict);
      return;
    }

    if (needsEnableOpenMode) {
      setPriests(effectivePriests);
      void persistConfig('priests', effectivePriests);
    }

    setSyncError(null);
    setActiveSchedule((prev) => ({
      ...prev,
      massSchedule: prev.massSchedule.map((r) =>
        r.slotId === slotId ? { ...r, acolyte: acolyteName } : r,
      ),
    }));
    if (acolyteName.trim()) {
      showToast(`${acolyteName} asignado a ${targetPriest?.name ?? 'sacerdote'}`);
    }
  };

  const handleAddServiceAdjustment = (
    adj: Omit<ServiceAdjustment, 'id' | 'createdAtIso'>,
  ) => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para registrar ajustes.');
      return;
    }
    const created: ServiceAdjustment = {
      ...adj,
      id: `adj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAtIso: new Date().toISOString(),
    };
    setServiceAdjustments((prev) => [created, ...prev]);
    showToast(`Ajuste registrado para ${adj.brotherName}`);
  };

  const handleAddSwapAdjustment = (params: {
    originalBrotherName: string;
    replacementBrotherName: string;
    category: ServiceCategoryKey;
    scheduleId?: string;
    priestName?: string;
    reason: string;
  }) => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para registrar cambios.');
      return;
    }
    const now = new Date().toISOString();
    const baseRand = Math.random().toString(36).slice(2, 6);
    const deduct: ServiceAdjustment = {
      id: `adj-sub-${Date.now()}-${baseRand}`,
      brotherName: params.originalBrotherName,
      category: params.category,
      delta: -1,
      scheduleId: params.scheduleId,
      priestName: params.priestName,
      replacementBrotherName: params.replacementBrotherName,
      reason: params.reason,
      createdAtIso: now,
    };
    const credit: ServiceAdjustment = {
      id: `adj-add-${Date.now()}-${baseRand}`,
      brotherName: params.replacementBrotherName,
      category: params.category,
      delta: 1,
      scheduleId: params.scheduleId,
      priestName: params.priestName,
      replacementBrotherName: params.originalBrotherName,
      reason: params.reason,
      createdAtIso: now,
    };
    setServiceAdjustments((prev) => [credit, deduct, ...prev]);
    showToast(
      `Cambio registrado: ${params.originalBrotherName} → ${params.replacementBrotherName}`,
    );
  };

  const handleRemoveServiceAdjustment = (adjustmentId: string) => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para eliminar ajustes.');
      return;
    }
    const nextAdjustments = serviceAdjustments.filter((a) => a.id !== adjustmentId);
    const nextDeleted = recordDeletedId('serviceAdjustments', adjustmentId);
    setServiceAdjustments(nextAdjustments);
    void persistWorkspaceEverywhere(
      { serviceAdjustments: nextAdjustments, deletedIds: nextDeleted },
      true,
    );
    showToast('Ajuste eliminado');
  };

  const handleVerifyPassword = (input: string, rememberDevice: boolean): boolean => {
    if (input === SACRISTY_PASSWORD) {
      try {
        sessionStorage.setItem(SESSION_AUTH_KEY, 'authenticated');
        if (rememberDevice) {
          localStorage.setItem(LS_KEYS.rememberedDevice, 'true');
        } else {
          localStorage.removeItem(LS_KEYS.rememberedDevice);
        }
      } catch {
        // Ignore storage errors in restricted environments
      }
      setAuthRole('editor');
      return true;
    }
    return false;
  };

  const handleLoginAsGuest = () => {
    try {
      sessionStorage.setItem(SESSION_AUTH_KEY, 'guest');
    } catch {
      // Ignore storage errors
    }
    setAllowManualOverride(false);
    setIsEditUnlocked(false);
    setAuthRole('guest');
  };

  const handleSacristyLogout = () => {
    try {
      sessionStorage.removeItem(SESSION_AUTH_KEY);
      localStorage.removeItem(LS_KEYS.rememberedDevice);
    } catch {
      // Ignore storage errors
    }
    setAllowManualOverride(false);
    setIsEditUnlocked(false);
    setAuthRole(null);
  };

  const handleToggleFreeEntry = () => {
    if (isGuestMode) {
      showToast('Modo invitado (solo lectura). Ingresa como Editor para cambiar acceso libre.');
      return;
    }
    const next = !freeEntry;
    setFreeEntry(next);
    try {
      if (next) {
        localStorage.setItem(LS_KEYS.freeEntry, 'true');
        sessionStorage.setItem(SESSION_AUTH_KEY, 'authenticated');
      } else {
        localStorage.removeItem(LS_KEYS.freeEntry);
        sessionStorage.setItem(SESSION_AUTH_KEY, 'authenticated');
      }
    } catch {
      // Ignore storage errors
    }
    setAuthRole('editor');
    showToast(
      next
        ? 'Free entry enabled on this browser'
        : 'Sacristy password re-enabled',
    );
  };

  const displayedSpecialDesignPresets = useMemo(
    () => (isGuestMode ? [...specialDesignPresets, ...guestDesigns.presets] : specialDesignPresets),
    [isGuestMode, specialDesignPresets, guestDesigns.presets],
  );

  const guestOwnedPresetIds = useMemo(
    () => guestDesigns.presets.map((p) => p.id),
    [guestDesigns.presets],
  );

  // Schedule strictly keeps its fixed original format across all views
  const displayedWeeklySchedule = useMemo(
    () => ({
      ...activeSchedule,
      design: undefined,
      designPresetId: undefined,
      designHistory: undefined,
    }),
    [activeSchedule],
  );

  const activeSpecialGlobalEntry = useMemo(
    () => (isGuestMode ? (guestDesigns.specialGlobalDesign ?? null) : specialGlobalDesignEntry),
    [isGuestMode, guestDesigns.specialGlobalDesign, specialGlobalDesignEntry],
  );

  const displayedSpecialMasses = useMemo(() => {
    if (activeSpecialGlobalEntry) {
      return specialMasses.map((s) => ({
        ...s,
        design: activeSpecialGlobalEntry.design,
        designPresetId: activeSpecialGlobalEntry.designPresetId,
        designHistory: activeSpecialGlobalEntry.designHistory,
      }));
    }
    if (!isGuestMode) return specialMasses;
    return specialMasses.map((s) => {
      if (!Object.prototype.hasOwnProperty.call(guestDesigns.specialDesigns, s.id)) {
        return s;
      }
      const entry = guestDesigns.specialDesigns[s.id];
      return {
        ...s,
        design: entry.design,
        designPresetId: entry.designPresetId,
        designHistory: entry.designHistory,
      };
    });
  }, [activeSpecialGlobalEntry, isGuestMode, specialMasses, guestDesigns.specialDesigns]);

  const weeklyErrorCount = useMemo(
    () => violations.filter((v) => v.severity === 'error').length,
    [violations],
  );
  const weeklyWarningCount = useMemo(
    () => violations.filter((v) => v.severity === 'warning').length,
    [violations],
  );
  const hasAnyRuleAlert = violations.length > 0;
  const hasRuleErrors = weeklyErrorCount > 0;

  if (!isUnlocked && !freeEntry) {
    return (
      <LoginScreen
        onVerifyPassword={handleVerifyPassword}
        onLoginAsGuest={handleLoginAsGuest}
      />
    );
  }

  return (
    <div
      className={
        isCompactPreview
          ? 'min-h-screen bg-slate-200/80 py-3 px-2 md:py-5 flex flex-col items-center'
          : 'min-h-screen bg-slate-50 text-slate-900 flex flex-col'
      }
    >
      <div
        className={
          deviceMode === 'phone'
            ? 'w-full max-w-[400px] min-h-[calc(100vh-2rem)] bg-slate-50 text-slate-900 flex flex-col rounded-[2rem] border-4 border-slate-800 shadow-2xl overflow-x-clip device-preview-frame'
            : deviceMode === 'tablet'
              ? 'w-full max-w-[820px] min-h-[calc(100vh-2rem)] bg-slate-50 text-slate-900 flex flex-col rounded-2xl border border-slate-300 shadow-2xl overflow-x-clip device-preview-frame'
              : 'min-h-screen bg-slate-50 text-slate-900 flex flex-col w-full'
        }
      >
        {isCompactPreview && (
          <div className="no-print bg-slate-900 text-slate-100 px-3 py-1.5 flex items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 font-medium truncate">
              <Monitor className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
              <span className="truncate">
                {deviceMode === 'phone' ? t.phoneModeBanner : t.tabletModeBanner}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setDeviceMode('desktop')}
              className="px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600 text-white font-medium whitespace-nowrap shrink-0 transition-colors"
            >
              {t.exitPreview}
            </button>
          </div>
        )}

        {/* Top Bar Contract: 3 responsive zones */}
        <header
          className={`no-print bg-white border-b border-slate-200 ${
            isCompactPreview ? 'px-3 py-2.5' : 'px-4 lg:px-6 py-3'
          }`}
        >
          <div
            className={`max-w-[1600px] mx-auto flex flex-wrap items-center justify-between ${
              isCompactPreview ? 'gap-2' : 'gap-x-6 gap-y-2'
            }`}
          >
            {/* Zone 1: Brand wordmark only */}
            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className={`font-serif font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left ${
                deviceMode === 'phone' ? 'text-base' : 'text-lg lg:text-xl'
              }`}
            >
              Weekly Liturgical Ordo
            </button>

            {/* Zone 3 (right controls, stays accessible across phone, tablet, and desktop) */}
            <div
              className={`flex items-center gap-2 shrink-0 flex-wrap ${
                isCompactPreview ? 'order-2' : 'order-2 xl:order-3'
              }`}
            >
              <DeviceModeSwitcher compact={deviceMode === 'phone'} />
              <LanguageSelector compact={deviceMode === 'phone'} />
              {isGuestMode ? (
                <>
                  <span className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-indigo-200 bg-indigo-50 text-indigo-800 whitespace-nowrap">
                    <Palette className="w-3 h-3 shrink-0" />
                    {t.auth.guestBadge}
                  </span>
                  <button
                    type="button"
                    onClick={handleSacristyLogout}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-indigo-200 bg-indigo-700 text-white hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0"
                  >
                    {t.auth.enterAsEditor}
                  </button>
                </>
              ) : (
                !freeEntry && (
                  <button
                    type="button"
                    onClick={handleSacristyLogout}
                    title={t.auth.signOut}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.auth.signOut}</span>
                  </button>
                )
              )}
            </div>

            {/* Zone 2: Simplified 3-group primary navigation */}
            {(() => {
              const navGroups = [
                {
                  id: 'schedules' as const,
                  label: navGroupTxt.schedules,
                  items: [
                    { id: 'calendar' as const, label: t.nav.calendar },
                    { id: 'special_masses' as const, label: t.nav.special_masses },
                  ],
                },
                {
                  id: 'reference' as const,
                  label: navGroupTxt.reference,
                  items: [
                    { id: 'lc_calendar' as const, label: t.nav.lc_calendar },
                    { id: 'liturgy_guide' as const, label: t.nav.liturgy_guide },
                  ],
                },
                {
                  id: 'setup' as const,
                  label: navGroupTxt.setup,
                  items: [
                    { id: 'roster' as const, label: t.nav.roster },
                    { id: 'priests' as const, label: t.nav.priests },
                    { id: 'readers' as const, label: t.nav.readers },
                    { id: 'chapels' as const, label: t.nav.chapels },
                    { id: 'rules' as const, label: t.nav.rules },
                    { id: 'statistics' as const, label: t.nav.statistics },
                  ],
                },
              ];
              const currentGroup =
                navGroups.find((g) => g.items.some((item) => item.id === activeTab)) ??
                navGroups[0];

              return (
                <>
                  <nav
                    aria-label="Primary navigation"
                    className={`flex items-center gap-1.5 ${
                      isCompactPreview
                        ? 'order-3 w-full border-t border-slate-100 pt-2'
                        : 'order-3 xl:order-2 w-full xl:w-auto xl:flex-1 xl:justify-center border-t xl:border-t-0 border-slate-100 pt-2 xl:pt-0'
                    }`}
                  >
                    {navGroups.map((group) => {
                      const isActiveGroup = currentGroup.id === group.id;
                      const showGroupAlert = group.id === 'setup' && hasAnyRuleAlert;
                      return (
                        <button
                          key={group.id}
                          type="button"
                          onClick={() => {
                            if (!isActiveGroup) {
                              setActiveTab(group.items[0].id);
                            }
                            setMobileDrawerOpen(false);
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs lg:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                            isActiveGroup
                              ? 'bg-indigo-700 text-white shadow-xs font-semibold'
                              : 'text-slate-700 bg-slate-100/80 hover:bg-slate-200/70 hover:text-slate-900'
                          }`}
                        >
                          <span>{group.label}</span>
                          {showGroupAlert && (
                            <span
                              title={
                                hasRuleErrors
                                  ? `${weeklyErrorCount} ${EXTRA_UI_STRINGS[language].rulesAlert.errorsBadge}`
                                  : `${weeklyWarningCount} ${EXTRA_UI_STRINGS[language].rulesAlert.warningsBadge}`
                              }
                              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                                hasRuleErrors
                                  ? isActiveGroup
                                    ? 'bg-rose-500 text-white'
                                    : 'bg-rose-100 text-rose-800 border border-rose-200'
                                  : isActiveGroup
                                    ? 'bg-amber-400 text-slate-900'
                                    : 'bg-amber-100 text-amber-800 border border-amber-200'
                              }`}
                            >
                              <AlertTriangle className="w-3 h-3" />
                              {hasRuleErrors ? weeklyErrorCount : violations.length}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </nav>

                  {/* Calm wrapping sub-navigation strip for active group */}
                  <div
                    role="tablist"
                    aria-label={currentGroup.label}
                    className="order-4 w-full border-t border-slate-100 pt-2 flex flex-wrap items-center gap-1.5"
                  >
                    {currentGroup.items.map((tab) => {
                      const isCurrent = activeTab === tab.id;
                      const showRulesAlert = tab.id === 'rules' && hasAnyRuleAlert;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={isCurrent}
                          onClick={() => {
                            setActiveTab(tab.id);
                            setMobileDrawerOpen(false);
                          }}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
                            isCurrent
                              ? 'bg-indigo-50 text-indigo-800 border-indigo-200 font-semibold'
                              : showRulesAlert && hasRuleErrors
                                ? 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                                : 'bg-white text-slate-600 border-slate-200 hover:text-slate-900 hover:bg-slate-50'
                          }`}
                        >
                          <span>{tab.label}</span>
                          {showRulesAlert && (
                            <span
                              className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                                hasRuleErrors
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              <AlertTriangle className="w-2.5 h-2.5" />
                              {hasRuleErrors ? weeklyErrorCount : violations.length}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </>
              );
            })()}
          </div>
        </header>

        {/* Subtle feedback bar when toast or error exists */}
        {(syncNotice || syncError) && (
          <div className="no-print bg-white border-b border-slate-200 px-4 lg:px-6 py-2">
            <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-3 text-xs">
              {syncError ? (
                <span className="text-rose-700 font-medium">{syncError}</span>
              ) : (
                <span className="text-emerald-700 font-medium">{syncNotice}</span>
              )}
              <button
                type="button"
                onClick={() => {
                  setSyncError(null);
                  setSyncNotice(null);
                }}
                className="text-slate-400 hover:text-slate-600 shrink-0"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        )}

        {/* Main Content */}
        <main
          className={`flex-1 ${
            isCompactPreview ? 'px-2.5 py-3' : 'px-3 sm:px-5 lg:px-6 py-4 lg:py-6'
          }`}
        >
          {activeTab === 'calendar' && (
            <div className="max-w-[1600px] mx-auto space-y-3">
              {/* Collapsible Left Panel Toolbar & Quick Shortcuts */}
              <div className="no-print bg-white border border-slate-200 rounded-lg px-3 py-2 flex flex-wrap items-center gap-2 shadow-xs">
                <button
                  type="button"
                  onClick={() => {
                    if (isCompactPreview) {
                      setMobileDrawerOpen((v) => !v);
                    } else if (window.innerWidth < 1280) {
                      setMobileDrawerOpen((v) => !v);
                    } else {
                      setSchedulePanelOpen((v) => !v);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-indigo-700 text-white hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {(!isCompactPreview && schedulePanelOpen) || mobileDrawerOpen ? (
                    <PanelLeftClose className="w-3.5 h-3.5" />
                  ) : (
                    <PanelLeftOpen className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {(!isCompactPreview && schedulePanelOpen) || mobileDrawerOpen
                      ? t.common.hidePanel
                      : t.common.openPanel}
                  </span>
                </button>

                <div className="flex flex-wrap items-center gap-1 flex-1 min-w-0">
                  {(
                    [
                      { id: 'week', label: t.schedule.tabs.week },
                      { id: 'groups', label: t.schedule.tabs.groups },
                      { id: 'rules', label: t.schedule.tabs.rules },
                      { id: 'extra', label: t.schedule.tabs.extra },
                      { id: 'calendar', label: t.schedule.tabs.calendar },
                      { id: 'history', label: t.schedule.tabs.history },
                    ] as const
                  ).map((item) => {
                    const isActive =
                      schedulePanelTab === item.id &&
                      ((!isCompactPreview && schedulePanelOpen) || mobileDrawerOpen);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSchedulePanelTab(item.id);
                          if (item.id === 'extra') {
                            setEucharisticBoxOpen(true);
                            setHomiliesBoxOpen(true);
                          }
                          if (isCompactPreview || window.innerWidth < 1280) {
                            setMobileDrawerOpen(true);
                          } else {
                            setSchedulePanelOpen(true);
                          }
                        }}
                        className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                          isActive
                            ? 'bg-indigo-50 text-indigo-800 border border-indigo-200'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
                        }`}
                      >
                        {item.label}
                        {item.id === 'rules' && violations.length > 0 && (
                          <span
                            className={`ml-1 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                              weeklyErrorCount > 0
                                ? 'bg-rose-600 text-white'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            <AlertTriangle className="w-2.5 h-2.5" />
                            {weeklyErrorCount > 0 ? weeklyErrorCount : violations.length}
                          </span>
                        )}
                        {item.id === 'history' && (
                          <span className="ml-1 text-[10px] text-slate-400">
                            ({savedSchedules.length})
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Drawer backdrop for compact/mobile/tablet */}
              {mobileDrawerOpen && (
                <div
                  className="no-print fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[1px]"
                  onClick={() => setMobileDrawerOpen(false)}
                />
              )}

              <div className="flex items-start gap-4 lg:gap-6">
                {/* Collapsible Left Rail / Slide-out Drawer */}
                <aside
                  className={
                    mobileDrawerOpen
                      ? 'no-print fixed inset-y-0 left-0 z-50 w-[min(390px,92vw)] bg-white shadow-2xl border-r border-slate-200 flex flex-col overflow-hidden'
                      : !isCompactPreview && schedulePanelOpen
                        ? 'no-print hidden xl:flex w-[370px] shrink-0 bg-white border border-slate-200 rounded-xl shadow-xs xl:sticky xl:top-4 xl:max-h-[calc(100vh-2rem)] flex-col overflow-hidden'
                        : 'hidden'
                  }
                >
                  {/* Panel Header */}
                  <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
                    <div className="min-w-0">
                      <h1 className="font-serif text-base font-bold text-slate-900 truncate">
                        {t.schedule.title}
                      </h1>
                      <p className="text-[11px] text-slate-500 truncate">
                        {t.schedule.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label={t.common.hidePanel}
                      onClick={() => {
                        if (mobileDrawerOpen) setMobileDrawerOpen(false);
                        else setSchedulePanelOpen(false);
                      }}
                      className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 transition-colors shrink-0"
                    >
                      {mobileDrawerOpen ? (
                        <X className="w-4 h-4" />
                      ) : (
                        <PanelLeftClose className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* Panel Section Tabs */}
                  <div className="grid grid-cols-3 gap-1 p-2 bg-slate-50/70 border-b border-slate-200 shrink-0">
                    {(
                      [
                        { id: 'week', label: t.schedule.tabs.week },
                        { id: 'groups', label: t.schedule.tabs.groups },
                        { id: 'rules', label: t.schedule.tabs.rules },
                        { id: 'extra', label: t.schedule.tabs.extra },
                        { id: 'calendar', label: t.schedule.tabs.calendar },
                        { id: 'history', label: t.schedule.tabs.history },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setSchedulePanelTab(tab.id);
                          if (tab.id === 'extra') {
                            setEucharisticBoxOpen(true);
                            setHomiliesBoxOpen(true);
                          }
                        }}
                        className={`px-2 py-1.5 text-[11px] font-semibold rounded-md transition-colors truncate ${
                          schedulePanelTab === tab.id
                            ? 'bg-indigo-700 text-white shadow-xs'
                            : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {tab.label}
                        {tab.id === 'rules' && violations.length > 0 && (
                          <span
                            className={`ml-1 inline-flex items-center gap-0.5 px-1 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                              schedulePanelTab === tab.id
                                ? weeklyErrorCount > 0
                                  ? 'bg-rose-500 text-white'
                                  : 'bg-amber-400 text-slate-900'
                                : weeklyErrorCount > 0
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            <AlertTriangle className="w-2.5 h-2.5" />
                            {weeklyErrorCount > 0 ? weeklyErrorCount : violations.length}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Panel Scrollable Body */}
                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    <div className={schedulePanelTab === 'week' ? 'space-y-4' : 'hidden'}>
                      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-4">
                        <div className="space-y-1">
                          <h2 className="font-serif text-lg font-bold text-slate-900">
                            {t.schedule.title}
                          </h2>
                          <p className="text-xs text-slate-500">
                            {t.schedule.subtitle}
                          </p>
                        </div>

                {/* Week Picker */}
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-700">
                    {t.schedule.weekLabel}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={t.schedule.prevWeek}
                      onClick={() => handleStepWeek(-1)}
                      className="p-2 border border-slate-200 rounded-md hover:bg-slate-50 text-slate-600"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="relative flex-1">
                      <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="date"
                        value={activeSchedule.startDate}
                        onChange={(e) => handleSelectDate(e.target.value)}
                        className="w-full pl-9 pr-3 py-2 text-sm font-mono tabular-nums bg-white border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
                      />
                    </div>
                    <button
                      type="button"
                      aria-label={t.schedule.nextWeek}
                      onClick={() => handleStepWeek(1)}
                      className="p-2 border border-slate-200 rounded-md hover:bg-slate-50 text-slate-600"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isGuestMode ? (
                  <div className="rounded-md border border-indigo-200 bg-indigo-50/70 px-3 py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-indigo-900 min-w-0">
                      <Palette className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
                      <span className="font-medium">
                        {t.schedule.guestReadOnlyNote}
                      </span>
                    </div>
                  </div>
                ) : (
                  isReadOnlySchedule && (
                    <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-slate-700 min-w-0">
                        <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                        <span className="font-medium truncate">{t.schedule.historyReadOnly}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleUnlockEdit}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 transition-colors shrink-0"
                      >
                        <Pencil className="w-3 h-3" />
                        {t.common.edit}
                      </button>
                    </div>
                  )
                )}

                {/* Week Type Segmented Control */}
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-700">
                    {t.schedule.weekModeLabel}
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      disabled={isReadOnlySchedule}
                      onClick={() => handleRegenerate('novices')}
                      className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                        activeSchedule.weekType === 'novices'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.schedule.novicesWeek}
                    </button>
                    <button
                      type="button"
                      disabled={isReadOnlySchedule}
                      onClick={() => handleRegenerate('humanists')}
                      className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                        activeSchedule.weekType === 'humanists'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {t.schedule.humanistsWeek}
                    </button>
                  </div>
                </div>

                {/* Liturgical Season Info + Title Override */}
                <div className="space-y-2 pt-1 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs text-slate-600 gap-2">
                    <span className="shrink-0">{t.schedule.liturgicalSeason}</span>
                    <span className="font-medium text-slate-900 text-right truncate">
                      {formatLiturgicalWeekHeadingLocalized(litInfo.liturgicalWeekEn, language)}
                    </span>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-700">
                      {t.schedule.sheetHeading}
                    </label>
                    <input
                      type="text"
                      value={activeSchedule.liturgicalWeekEn}
                      readOnly={isReadOnlySchedule}
                      onChange={(e) => {
                        if (isReadOnlySchedule) return;
                        setActiveSchedule((prev) => ({
                          ...prev,
                          liturgicalWeekEn: e.target.value,
                        }));
                      }}
                      className={`w-full px-3 py-1.5 text-xs font-medium border border-slate-200 rounded-md focus:outline-none ${
                        isReadOnlySchedule
                          ? 'bg-slate-100/70 text-slate-700 cursor-default'
                          : 'bg-slate-50 focus:border-indigo-600 focus:bg-white'
                      }`}
                    />
                  </div>
                </div>

                {/* Primary Actions */}
                <div className="space-y-2 pt-1">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      disabled={isReadOnlySchedule}
                      onClick={() => handleRegenerate()}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed disabled:hover:bg-indigo-700"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      {t.schedule.generateRotation}
                    </button>
                    <button
                      type="button"
                      disabled={isSavingSchedule || isReadOnlySchedule}
                      onClick={handleSaveSchedule}
                      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap disabled:opacity-60 disabled:cursor-not-allowed ${
                        hasUnsavedChanges
                          ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      <Save className="w-3.5 h-3.5" />
                      {isSavingSchedule
                        ? t.schedule.saving
                        : !savedCopyForActive
                          ? t.schedule.saveWeek
                          : hasUnsavedChanges
                            ? t.schedule.saveChanges
                            : t.schedule.savedInHistory}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setImportModalOpen(true)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5 text-indigo-700" />
                    {t.schedule.importPastWeeks}
                  </button>
                  <p className="text-[11px] text-slate-500">
                    {isReadOnlySchedule
                      ? pTxt.historyReadOnlyNote
                      : !savedCopyForActive
                        ? pTxt.saveToHistoryNote
                        : hasUnsavedChanges
                          ? pTxt.unsavedChangesNote
                          : `${pTxt.inHistoryPrefix} (${savedSchedules.length} ${savedSchedules.length === 1 ? pTxt.weeksSingular : pTxt.weeksPlural}) · ${pTxt.rotationFromHistory}`}
                  </p>
                </div>
              </div>
                    </div>

                    <div className={schedulePanelTab === 'calendar' ? 'space-y-4' : 'hidden'}>
              {/* Congregation Monthly Calendar Weekly Guide */}
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <BookOpen className="w-4 h-4 text-indigo-700 shrink-0" />
                      <span>{t.schedule.lcCalendarGuide}</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {litInfo.lcWeek.coveredInCalendar
                        ? litInfo.lcWeek.monthData?.liturgicalCycleNote || pTxt.activeCalendar
                        : pTxt.notCoveredCalendar}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('lc_calendar')}
                    className="text-xs font-medium text-indigo-700 hover:text-indigo-900 whitespace-nowrap shrink-0"
                  >
                    {t.schedule.viewMonth}
                  </button>
                </div>

                {litInfo.lcWeek.coveredInCalendar && (
                  <>
                    {litInfo.lcWeek.notableDays.length === 0 ? (
                      <p className="text-xs text-slate-600">
                        {pTxt.ordinaryFerialWeek}
                      </p>
                    ) : (
                      <ul className="space-y-2 divide-y divide-slate-100">
                        {litInfo.lcWeek.notableDays.map((d) => {
                          const dayNum = d.dateIso.slice(8, 10);
                          return (
                            <li key={d.dateIso} className="pt-2 first:pt-0 text-xs space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-semibold text-slate-900 leading-snug">
                                  {translateWeekdayLabel(d.dayOfWeekEn, language)} {dayNum}: {d.title}
                                </span>
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {d.isFeastday && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-indigo-50 text-indigo-800 border-indigo-200">
                                    FEASTDAY
                                  </span>
                                )}
                                {d.cmLatin && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-amber-50 text-amber-800 border-amber-200">
                                    CM: Latin
                                  </span>
                                )}
                                {d.cmLatinOptional && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-amber-50 text-amber-800 border-amber-200">
                                    CM: Optional Latin
                                  </span>
                                )}
                                {d.cmSolemnMass && !d.cmLatin && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-amber-50 text-amber-800 border-amber-200">
                                    CM: Solemn
                                  </span>
                                )}
                                {d.threeReadingsOrSequence && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-rose-50 text-rose-800 border-rose-200">
                                    3 Readings / Sequence
                                  </span>
                                )}
                                {d.devotionalRenewalOfVows && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-emerald-50 text-emerald-800 border-emerald-200">
                                    Renewal of Vows
                                  </span>
                                )}
                                {d.consecrationAndAnthem && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-slate-100 text-slate-700 border-slate-200">
                                    Consecration & Anthem
                                  </span>
                                )}
                                {d.litanyOfSacredHeart && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-slate-100 text-slate-700 border-slate-200">
                                    Sacred Heart Litany
                                  </span>
                                )}
                                {d.sacredHeartFirstFriday && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-slate-100 text-slate-700 border-slate-200">
                                    1st Friday SH
                                  </span>
                                )}
                                {d.fastAndAbstinence && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-purple-50 text-purple-800 border-purple-200">
                                    Fast/Abstinence
                                  </span>
                                )}
                                {d.noAbstinence && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-slate-50 text-slate-600 border-slate-200">
                                    No Abstinence
                                  </span>
                                )}
                              </div>
                              {d.flowersOrganNote && (
                                <p className="text-[11px] text-amber-800 font-medium">
                                  {d.flowersOrganNote}
                                </p>
                              )}
                              {d.notes && d.notes.length > 0 && (
                                <p className="text-[11px] text-slate-600 leading-relaxed">
                                  {d.notes[0]}
                                </p>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}

                    {litInfo.lcWeek.activeDirectives.length > 0 && (
                      <div className="pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => setLcDirectivesOpen((v) => !v)}
                          className="w-full flex items-center justify-between text-xs font-medium text-slate-700 hover:text-slate-900"
                        >
                          <span>{t.schedule.seasonDirectives}</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 transition-transform ${
                              lcDirectivesOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </button>
                        {lcDirectivesOpen && (
                          <div className="mt-2 space-y-2">
                            {litInfo.lcWeek.activeDirectives.map((dir) => (
                              <div key={dir.title} className="space-y-1">
                                <div className="text-[11px] font-semibold text-indigo-800">
                                  {dir.title}
                                </div>
                                <ul className="space-y-1 text-[11px] text-slate-600 list-disc pl-4">
                                  {dir.items.map((it, idx) => (
                                    <li key={idx}>{it}</li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                      <a
                        href={LC_CALENDAR_PDF_PATH}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900"
                      >
                        <ExternalLink className="w-3 h-3" />
                        {t.schedule.openPdf}
                      </a>
                      {litInfo.lcWeek.suggestedSheetNotes.length > 0 && (
                        <button
                          type="button"
                          disabled={isReadOnlySchedule}
                          onClick={() => {
                            if (isReadOnlySchedule) return;
                            const summaryLine = `*LC Calendar: ${litInfo.lcWeek.suggestedSheetNotes.join(' ')}`;
                            setActiveSchedule((prev) => {
                              const current = prev.notes.trim();
                              if (current.includes(summaryLine)) return prev;
                              return {
                                ...prev,
                                notes: current ? `${current}\n${summaryLine}` : summaryLine,
                              };
                            });
                            showToast(pTxt.openNoteAdded);
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded hover:bg-indigo-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          {t.schedule.addNoteToNotes}
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>

                    {/* Combined basic.txt (ICS) week rubrics */}
                    {mergedWeekDays.some(
                      (md) =>
                        md.candles ||
                        md.hasIncense ||
                        md.mealAntiphon ||
                        md.eucharisticPrayer ||
                        md.preface ||
                        (md.secondaryTitles && md.secondaryTitles.length > 0),
                    ) && (
                      <div className="bg-indigo-50/50 border border-indigo-200 rounded-lg p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-900">
                            <Layers className="w-3.5 h-3.5 shrink-0" />
                            <span>{pTxt.combinedCalendarTitle}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('lc_calendar');
                              setMobileDrawerOpen(false);
                            }}
                            className="text-[11px] font-medium text-indigo-700 hover:underline whitespace-nowrap"
                          >
                            {t.schedule.viewMonth}
                          </button>
                        </div>
                        <ul className="space-y-2 divide-y divide-indigo-100">
                          {mergedWeekDays
                            .filter(
                              (md) =>
                                md.candles ||
                                md.hasIncense ||
                                md.mealAntiphon ||
                                md.eucharisticPrayer ||
                                md.preface ||
                                (md.secondaryTitles && md.secondaryTitles.length > 0),
                            )
                            .map((md) => (
                              <li key={`merged-${md.dateIso}`} className="pt-2 first:pt-0 text-[11px] space-y-1">
                                <div className="font-semibold text-slate-900">
                                  {translateWeekdayLabel(md.dayOfWeekEn, language)} {md.dateIso.slice(8, 10)}: {md.title}
                                </div>
                                {md.secondaryTitles && md.secondaryTitles.length > 0 && (
                                  <div className="text-indigo-800">
                                    + {md.secondaryTitles.join(' · ')}
                                  </div>
                                )}
                                <div className="flex flex-wrap gap-1 text-[10px]">
                                  {md.candles && (
                                    <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900">
                                      {pTxt.candles}: {md.candles}
                                    </span>
                                  )}
                                  {md.hasIncense && (
                                    <span className="px-1.5 py-0.5 rounded bg-purple-50 border border-purple-200 text-purple-900">
                                      {pTxt.incense}
                                    </span>
                                  )}
                                  {md.eucharisticPrayer && (
                                    <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                                      {pTxt.ep}: {md.eucharisticPrayer}
                                    </span>
                                  )}
                                  {md.mealAntiphon && (
                                    <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                                      {pTxt.meal}: {md.mealAntiphon}
                                    </span>
                                  )}
                                  {md.preface && (
                                    <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                                      {pTxt.preface}: {md.preface}
                                    </span>
                                  )}
                                </div>
                              </li>
                            ))}
                        </ul>
                      </div>
                    )}
                    </div>

                    <div className={schedulePanelTab === 'rules' ? 'space-y-4' : 'hidden'}>
              {/* Comprobador de reglas + Reparar + Insistir */}
              <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-slate-900">
                    {t.schedule.ruleChecker}
                  </h2>
                  {violations.length === 0 ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t.schedule.allGood}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {weeklyErrorCount > 0 ? `${weeklyErrorCount}` : `${violations.length}`}
                    </span>
                  )}
                </div>

                {violations.length > 0 && !isGuestMode && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleRepairWeeklySchedule}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-indigo-700 text-white hover:bg-indigo-800 transition-colors"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      {EXTRA_UI_STRINGS[language].manualRepair.btnAuto}
                    </button>
                    <button
                      type="button"
                      onClick={() => setManualRepairOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 transition-colors"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      {EXTRA_UI_STRINGS[language].manualRepair.btnManual}
                    </button>
                    <button
                      type="button"
                      aria-pressed={allowManualOverride}
                      onClick={() => {
                        if (isReadOnlySchedule) setIsEditUnlocked(true);
                        setAllowManualOverride((v) => {
                          const next = !v;
                          if (next) {
                            showToast(EXTRA_UI_STRINGS[language].manualRepair.insistToast);
                          }
                          return next;
                        });
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                        allowManualOverride
                          ? 'border-amber-400 bg-amber-50 text-amber-900 font-semibold'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {allowManualOverride
                        ? EXTRA_UI_STRINGS[language].manualRepair.btnInsisting
                        : EXTRA_UI_STRINGS[language].manualRepair.btnInsist}
                    </button>
                  </div>
                )}

                {allowManualOverride && !isReadOnlySchedule && (
                  <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
                    {pTxt.insistBanner}
                  </p>
                )}

                {violations.length === 0 ? (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {pTxt.allRulesOkDesc}
                  </p>
                ) : (
                  <ul className="space-y-2 divide-y divide-slate-100">
                    {violations.map((v) => {
                      const dupBrother =
                        v.id.startsWith('v-dup-')
                          ? v.id.slice('v-dup-'.length)
                          : '';
                      const dupUsages =
                        dupBrother && !isReadOnlySchedule
                          ? findWeeklyBrotherUsages(
                              activeSchedule,
                              dupBrother,
                              null,
                              effectiveActiveBrothers,
                              chapels,
                            )
                          : [];
                      return (
                        <li key={v.id} className="pt-2 first:pt-0 text-xs space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`font-semibold ${
                                v.severity === 'error' ? 'text-rose-700' : 'text-amber-700'
                              }`}
                            >
                              {translateViolationSection(v.section, language)}
                            </span>
                            {dupUsages.length > 1 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingWeeklyConflict({
                                    brotherName: dupBrother,
                                    desiredTarget: dupUsages[0].target,
                                    usages: dupUsages.slice(1),
                                  })
                                }
                                className="px-2 py-0.5 text-[11px] font-semibold rounded border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 transition-colors shrink-0"
                              >
                                {EXTRA_UI_STRINGS[language].conflictModal.resolveButton}
                              </button>
                            )}
                          </div>
                          <p className="text-slate-600">
                            {translateViolationMessage(v.message, language)}
                          </p>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Scoped Rule Overrides & Local Rules for This Week Only */}
              <ScopedRulesPanel
                scopeTitle={vTxt.scopedRulesTitle}
                scopeDescription={vTxt.scopedRulesDesc}
                scopeKind="weekly"
                globalRules={rules}
                inheritedScopeLabel="Generales"
                currentOverrides={activeSchedule.ruleOverrides}
                currentCustomRules={activeSchedule.customRules}
                brothers={brothers}
                chapels={chapels}
                readOnly={isReadOnlySchedule}
                onUnlockReadOnly={handleUnlockEdit}
                onSetRuleOverride={(ruleId, enabled) => {
                  const nextOverrides = { ...(activeSchedule.ruleOverrides ?? {}) };
                  if (enabled === undefined) delete nextOverrides[ruleId];
                  else nextOverrides[ruleId] = enabled;
                  applyActiveSchedulePolicyUpdate({
                    ...activeSchedule,
                    ruleOverrides: nextOverrides,
                  });
                }}
                onAddCustomRule={(rule) => {
                  applyActiveSchedulePolicyUpdate({
                    ...activeSchedule,
                    customRules: [...(activeSchedule.customRules ?? []), rule],
                  });
                  showToast(`Regla "${rule.title}" añadida solo a esta semana`);
                }}
                onToggleCustomRule={(ruleId) => {
                  applyActiveSchedulePolicyUpdate({
                    ...activeSchedule,
                    customRules: (activeSchedule.customRules ?? []).map((r) =>
                      r.id === ruleId ? { ...r, enabled: !r.enabled } : r,
                    ),
                  });
                }}
                onDeleteCustomRule={(ruleId) => {
                  applyActiveSchedulePolicyUpdate({
                    ...activeSchedule,
                    customRules: (activeSchedule.customRules ?? []).filter(
                      (r) => r.id !== ruleId,
                    ),
                  });
                }}
                onResetAllOverrides={() => {
                  applyActiveSchedulePolicyUpdate({
                    ...activeSchedule,
                    ruleOverrides: {},
                  });
                  showToast('Reglas de esta semana restauradas a las generales');
                }}
              />
                    </div>

                    <div className={schedulePanelTab === 'extra' ? 'space-y-4' : 'hidden'}>
              {/* Eucharistic Hour expandable selector box */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <button
                  type="button"
                  aria-expanded={eucharisticBoxOpen}
                  onClick={() => setEucharisticBoxOpen((v) => !v)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-sm font-semibold text-slate-900">{t.schedule.eucharisticHour}</div>
                    <p className="text-xs text-slate-500">
                      {t.schedule.eucharisticDesc}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-md shrink-0 whitespace-nowrap">
                    {t.schedule.selectBtn}
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        eucharisticBoxOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>

                {eucharisticBoxOpen && (
                  <div className="px-5 pb-4 pt-2 border-t border-slate-100 space-y-3">
                    {isReadOnlySchedule && (
                      <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 flex items-center justify-between gap-2">
                        <span>{pTxt.readOnlyEditHint}</span>
                        <button
                          type="button"
                          onClick={handleUnlockEdit}
                          className="font-semibold underline shrink-0"
                        >
                          {t.common.edit}
                        </button>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-1.5">
                      {litInfo.upcomingThursdays.map((thuLabel, idx) => {
                        const slotIdx = idx as 0 | 1;
                        const thuIso = idx === 0 ? litInfo.currentWeekDays[3]?.isoDate : litInfo.nextWeekDays[3]?.isoDate;
                        const thuDisplay = thuIso ? formatShortDateLocalized(parseIsoDate(thuIso), language) : thuLabel;
                        const assigned = activeSchedule.eucharisticHour?.[slotIdx] ?? '';
                        const selected = eucharisticSlotIdx === slotIdx;
                        return (
                          <button
                            key={thuLabel}
                            type="button"
                            onClick={() => setEucharisticSlotIdx(slotIdx)}
                            className={`px-2.5 py-2 rounded-md border text-left transition-colors ${
                              selected
                                ? 'border-indigo-600 bg-indigo-50/70'
                                : 'border-slate-200 bg-white hover:bg-slate-50'
                            }`}
                          >
                            <div className="text-[11px] font-semibold text-slate-500">
                              {thuDisplay}
                            </div>
                            <div className="text-xs font-medium text-slate-900 truncate">
                              {assigned || pTxt.unassigned}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="border border-slate-200 rounded-md max-h-60 overflow-y-auto divide-y divide-slate-100">
                      <button
                        type="button"
                        disabled={isReadOnlySchedule}
                        onClick={() => handleChangeEucharisticHour(eucharisticSlotIdx, '')}
                        className="w-full px-3 py-1.5 text-left text-xs text-slate-500 hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {pTxt.leaveBlank}
                      </button>
                      {(['H2', 'H1'] as const).map((yr) => {
                        const groupList = eucharisticCandidates.filter((b) => b.year === yr);
                        if (groupList.length === 0) return null;
                        return (
                          <div key={yr}>
                            <div className="px-3 py-1 bg-slate-50 text-[11px] font-semibold text-slate-600">
                              {yr === 'H2' ? pTxt.secondYear : pTxt.firstYear}
                            </div>
                            {groupList.map((b) => {
                              const currentAssigned =
                                activeSchedule.eucharisticHour?.[eucharisticSlotIdx] === b.name;
                              return (
                                <button
                                  key={b.id}
                                  type="button"
                                  disabled={isReadOnlySchedule}
                                  onClick={() =>
                                    handleChangeEucharisticHour(eucharisticSlotIdx, b.name)
                                  }
                                  className={`w-full px-3 py-1.5 text-left text-xs transition-colors flex items-center justify-between disabled:opacity-60 disabled:cursor-not-allowed ${
                                    currentAssigned
                                      ? 'bg-indigo-700 text-white font-medium'
                                      : 'text-slate-800 hover:bg-slate-50'
                                  }`}
                                >
                                  <span>{b.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        );
                      })}
                      {eucharisticCandidates.length === 0 && (
                        <div className="px-3 py-3 text-xs text-slate-500 text-center">
                          {pTxt.noPendingHumanists}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Homilies expandable Select box */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <button
                  type="button"
                  aria-expanded={homiliesBoxOpen}
                  onClick={() => setHomiliesBoxOpen((v) => !v)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-sm font-semibold text-slate-900">{t.schedule.homilies}</div>
                    <p className="text-xs text-slate-500">
                      {t.schedule.homiliesDesc}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-md shrink-0 whitespace-nowrap">
                    {t.schedule.selectBtn}
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        homiliesBoxOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>

                {homiliesBoxOpen && (
                  <div className="px-5 pb-4 pt-2 border-t border-slate-100 space-y-3">
                    {isReadOnlySchedule && (
                      <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 flex items-center justify-between gap-2">
                        <span>{pTxt.readOnlyEditHint}</span>
                        <button
                          type="button"
                          onClick={handleUnlockEdit}
                          className="font-semibold underline shrink-0"
                        >
                          {t.common.edit}
                        </button>
                      </div>
                    )}
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-600">
                        {pTxt.homilyDate}
                      </label>
                      <input
                        type="date"
                        disabled={isReadOnlySchedule}
                        value={homilyDraftDate || activeSchedule.startDate}
                        min={activeSchedule.startDate}
                        max={formatIsoDate(addDays(parseIsoDate(activeSchedule.startDate), 20))}
                        onChange={(e) => setHomilyDraftDate(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:border-indigo-600 disabled:bg-slate-100 disabled:text-slate-500"
                      />
                    </div>

                    <div className="border border-slate-200 rounded-md max-h-52 overflow-y-auto divide-y divide-slate-100">
                      {eligibleHomilyPriests.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          disabled={isReadOnlySchedule}
                          onClick={() =>
                            handleAddHomily(homilyDraftDate || activeSchedule.startDate, p.name)
                          }
                          className="w-full px-3 py-1.5 text-left text-xs text-slate-800 hover:bg-indigo-50/70 transition-colors flex items-center justify-between gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <span className="font-medium truncate">{p.name}</span>
                          <span className="text-[11px] text-indigo-700 font-medium shrink-0">
                            + {t.schedule.selectBtn}
                          </span>
                        </button>
                      ))}
                      {eligibleHomilyPriests.length === 0 && (
                        <div className="px-3 py-3 text-xs text-slate-500 text-center">
                          {pTxt.noEligiblePriests}
                        </div>
                      )}
                    </div>

                    {(activeSchedule.homilies ?? []).length > 0 && (
                      <div className="space-y-1 pt-1">
                        <div className="text-[11px] font-semibold text-slate-500">
                          {pTxt.assignedThisWeek}
                        </div>
                        <div className="divide-y divide-slate-100 border border-slate-100 rounded-md">
                          {[...(activeSchedule.homilies ?? [])]
                            .sort((a, b) => a.date.localeCompare(b.date))
                            .map((h) => (
                              <div
                                key={h.id}
                                className="px-2.5 py-1.5 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="min-w-0 truncate">
                                  <span className="font-medium text-slate-900">{h.priest}</span>
                                  <span className="text-slate-500 ml-1.5">
                                    · {formatHomilyDateLabel(h.date, language)}
                                  </span>
                                </div>
                                {!isReadOnlySchedule && (
                                  <button
                                    type="button"
                                    aria-label={`Remove homily for ${h.priest}`}
                                    onClick={() => handleRemoveHomily(h.id)}
                                    className="text-slate-400 hover:text-rose-600 p-0.5 shrink-0"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
                    </div>

                    <div className={schedulePanelTab === 'groups' ? 'space-y-4' : 'hidden'}>
              {/* Exemption Groups (Sacristans, Organists, Chant directors + custom groups) */}
              <ExemptionGroupsPanel
                exemptionGroups={exemptionGroups}
                brothers={brothers}
                scopeLabel="esta semana"
                currentOverrides={activeSchedule.exemptionGroupOverrides}
                readOnly={isReadOnlySchedule}
                defaultExpandedCards={true}
                onUnlockReadOnly={handleUnlockEdit}
                onToggleScopeOverride={(groupId, nextVal) => {
                  const nextOverrides = {
                    ...(activeSchedule.exemptionGroupOverrides ?? {}),
                  };
                  if (nextVal === undefined) delete nextOverrides[groupId];
                  else nextOverrides[groupId] = nextVal;
                  applyActiveSchedulePolicyUpdate({
                    ...activeSchedule,
                    exemptionGroupOverrides: nextOverrides,
                  });
                }}
                onCreateGroup={handleCreateExemptionGroup}
                onDeleteGroup={handleDeleteExemptionGroup}
                onAddMember={handleAddExemptionMember}
                onRemoveMember={handleRemoveExemptionMember}
                onToggleCanRead={handleToggleCanReadBrother}
                onToggleExcludeBrother={handleToggleExcludeBrother}
              />
                    </div>

                    <div className={schedulePanelTab === 'history' ? 'space-y-4' : 'hidden'}>
              {/* Saved Weeks History */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-slate-900">
                    {t.schedule.savedWeeksHistory} ({savedSchedules.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setImportModalOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:text-indigo-900 whitespace-nowrap"
                  >
                    <Upload className="w-3 h-3" />
                    {t.schedule.importShort}
                  </button>
                </div>
                {savedSchedules.length === 0 ? (
                  <div className="px-5 py-4 text-xs text-slate-500">
                    {t.schedule.noSavedWeeks}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                    {savedSchedules.map((s) => {
                      const isCurrent = s.id === activeSchedule.id;
                      const altarSummary = [
                        s.altarServers.server1,
                        s.altarServers.server2,
                        s.altarServers.thurifer,
                      ]
                        .map((n) => n.replace(/^Br\.\s*/i, '').trim())
                        .filter(Boolean)
                        .join(', ');
                      const giftsSummary = (s.gifts ?? [])
                        .map((n) => n.replace(/^Br\.\s*/i, '').trim())
                        .filter(Boolean)
                        .join(', ');
                      return (
                        <div
                          key={s.id}
                          className={`px-5 py-2.5 flex items-start justify-between gap-2 text-xs ${
                            isCurrent ? 'bg-indigo-50/60' : 'hover:bg-slate-50'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setSeedOffset(0);
                              setSyncError(null);
                              setIsEditUnlocked(false);
                              setAllowManualOverride(false);
                              setActiveSchedule(migrateScheduleOrder(s, brothers));
                            }}
                            className="text-left flex-1 min-w-0 space-y-0.5"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-medium text-slate-900 truncate">
                                {formatLiturgicalWeekHeadingLocalized(
                                  s.liturgicalWeekEn || s.liturgicalWeekEs,
                                  language,
                                )}
                              </span>
                              {isCurrent && (
                                <span className="text-[10px] font-semibold text-indigo-700 shrink-0">
                                  · {t.common.active}
                                </span>
                              )}
                            </div>
                            <div className="text-slate-500 tabular-nums">
                              {s.startDate} · {s.weekType === 'novices' ? sExpApp.novices : sExpApp.humanists}
                            </div>
                            {(altarSummary || giftsSummary) && (
                              <div className="text-[11px] text-slate-500 truncate">
                                {altarSummary ? `${sExpApp.altarServer}: ${altarSummary}` : ''}
                                {altarSummary && giftsSummary ? ' · ' : ''}
                                {giftsSummary ? `${sExpApp.gifts}: ${giftsSummary}` : ''}
                              </div>
                            )}
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete week ${s.startDate}`}
                            onClick={() => handleDeleteSavedSchedule(s.id)}
                            className="p-1 text-slate-400 hover:text-rose-600 shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
                <div className="px-5 py-2.5 bg-slate-50/70 border-t border-slate-100 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500">
                      {user
                        ? `${pTxt.googleConnected}: ${user.displayName?.split(' ')[0] || 'OK'}`
                        : serverSyncAvailable
                          ? pTxt.savedOnlineLocal
                          : pTxt.savedInBrowser}
                    </span>
                    <button
                      type="button"
                      disabled={authLoading}
                      onClick={handleAuthAction}
                      className="text-[11px] font-medium text-indigo-700 hover:text-indigo-900 whitespace-nowrap"
                    >
                      {user ? t.schedule.disconnectGoogle : t.schedule.connectGoogle}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                    <input
                      ref={backupFileInputRef}
                      type="file"
                      accept=".json,application/json"
                      onChange={(e) => void handleImportFullBackup(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={handleExportFullBackup}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-indigo-800 whitespace-nowrap"
                    >
                      <Download className="w-3 h-3" />
                      {t.schedule.exportBackup}
                    </button>
                    <button
                      type="button"
                      onClick={() => backupFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-indigo-800 whitespace-nowrap"
                    >
                      <Upload className="w-3 h-3" />
                      {t.schedule.restoreBackup}
                    </button>
                  </div>
                </div>
              </div>
                    </div>
                  </div>
                </aside>

                {/* Main Viewport: Exact Spreadsheet Sheet */}
                <div className="flex-1 min-w-0">
              <ScheduleSheet
                schedule={displayedWeeklySchedule}
                brothers={effectiveActiveBrothers}
                chapels={chapels}
                priests={priests}
                rules={effectiveActiveRules}
                allowManualOverride={allowManualOverride}
                onToggleManualOverride={() => {
                  if (isReadOnlySchedule) return;
                  setAllowManualOverride((v) => !v);
                }}
                isSavedSchedule={isSavedOrHistorical}
                readOnly={isReadOnlySchedule}
                hasUnsavedChanges={hasUnsavedChanges}
                onUnlockEdit={handleUnlockEdit}
                onCancelEdit={handleCancelReadOnlyEdit}
                onChangeAcolyte={handleChangeMassAcolyte}
                onChangeMassPriest={(slotId, priestName) => {
                  if (isReadOnlySchedule) return;
                  const slot = chapels.find((c) => c.id === slotId);
                  const cleanPriest = priestName.trim();
                  const isOpen = !cleanPriest || cleanPriest.toLowerCase() === 'open';
                  if (slot?.isMainChapel && isOpen) {
                    setSyncError('Main Chapel must always have an assigned celebrant priest.');
                    return;
                  }
                  setSyncError(null);

                  const norm = (s: string) =>
                    s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
                  const selectedPriestObj = priests.find((p) => norm(p.name) === norm(cleanPriest));
                  const priestNoAcolyte =
                    Boolean(selectedPriestObj?.active) &&
                    selectedPriestObj?.needsAcolyte === false;

                  const slotPolicyLocal = slot
                    ? slot.acolytePolicy ?? (slot.needsAcolyte ? 'assign' : 'none')
                    : 'assign';
                  const effectiveNeedsLocal = slot?.isMainChapel
                    ? slotPolicyLocal === 'always'
                      ? true
                      : slotPolicyLocal === 'none'
                        ? false
                        : !priestNoAcolyte
                    : !isOpen &&
                      (slot?.priest.trim().toLowerCase() === 'open'
                        ? true
                        : slotPolicyLocal === 'always' ||
                          (slotPolicyLocal !== 'none' &&
                            (selectedPriestObj?.acolytePolicy === 'always' || !priestNoAcolyte)));
                  const effectiveSlot: ChapelSlot = slot
                    ? {
                        ...slot,
                        priest: isOpen ? 'Open' : cleanPriest,
                        needsAcolyte: effectiveNeedsLocal,
                        acolytePolicy:
                          slotPolicyLocal === 'always'
                            ? 'always'
                            : effectiveNeedsLocal
                              ? 'assign'
                              : 'none',
                      }
                    : {
                        id: slotId,
                        place: '',
                        time: '',
                        priest: isOpen ? 'Open' : cleanPriest,
                        isOratory: true,
                        needsAcolyte: !isOpen,
                      };
                  const policy = resolveSlotPolicy(effectiveSlot, effectiveActiveRules);
                  const excluded = getExcludedNames(
                    effectiveActiveBrothers,
                    effectiveActiveRules,
                  );

                  setActiveSchedule((prev) => {
                    const isMainChange = Boolean(slot?.isMainChapel) && !isOpen;
                    const prevMainRow = isMainChange
                      ? prev.massSchedule.find((r) => r.slotId === slotId)
                      : undefined;
                    const prevMainPriest = prevMainRow?.priest?.trim() ?? '';
                    const prevMainNorm = norm(prevMainPriest);
                    const cleanNorm = norm(cleanPriest);
                    const prevMainAlreadyPlacedElsewhere =
                      Boolean(prevMainNorm) &&
                      prevMainNorm !== 'open' &&
                      prev.massSchedule.some(
                        (r) => r.slotId !== slotId && norm(r.priest) === prevMainNorm,
                      );

                    const nextRows = prev.massSchedule.map((r) => {
                      if (r.slotId !== slotId) {
                        if (isMainChange && norm(r.priest) === cleanNorm) {
                          // Vacate the priest's usual oratory / Novices Chapel / RCMC Chapel / Humanist Chapel
                          return { ...r, priest: 'Open', acolyte: '' };
                        }
                        if (
                          isMainChange &&
                          prevMainNorm &&
                          prevMainNorm !== 'open' &&
                          prevMainNorm !== cleanNorm &&
                          !prevMainAlreadyPlacedElsewhere &&
                          norm(r.priest) === 'open'
                        ) {
                          const fixedSlot = chapels.find((c) => c.id === r.slotId);
                          if (fixedSlot && !fixedSlot.isMainChapel && norm(fixedSlot.priest) === prevMainNorm) {
                            return { ...r, priest: prevMainPriest, acolyte: '' };
                          }
                        }
                        return r;
                      }
                      if (policy.leaveBlank) {
                        return { ...r, priest: isOpen ? 'Open' : cleanPriest, acolyte: '' };
                      }
                      if (policy.pinnedBrother) {
                        const pinConflict = findAssignmentConflict(
                          prev,
                          { section: 'acolyte', slotId },
                          policy.pinnedBrother,
                          effectiveActiveRules,
                          effectiveActiveBrothers,
                          chapels,
                          allowManualOverride,
                          priests,
                        );
                        if (!pinConflict) {
                          return { ...r, priest: cleanPriest, acolyte: policy.pinnedBrother };
                        }
                      }
                      const cohortMode = getEffectivePriestCohortMode(selectedPriestObj);
                      const curBro = effectiveActiveBrothers.find((b) => b.name === r.acolyte);
                      const cohortAllowsBro = (b: Brother): boolean => {
                        if (cohortMode === 'currents') {
                          return isBrotherOrdinaryForPriest(b.name, selectedPriestObj);
                        }
                        if (cohortMode === 'novice') {
                          return b.group === 'novice';
                        }
                        if (cohortMode === 'humanist') {
                          return b.group === 'humanist';
                        }
                        if (cohortMode === 'both') {
                          return true;
                        }
                        return !policy.requiredGroup || b.group === policy.requiredGroup;
                      };
                      const curValid =
                        Boolean(r.acolyte.trim()) &&
                        Boolean(curBro?.active) &&
                        curBro !== undefined &&
                        (!excluded.has(r.acolyte) ||
                          isBrotherOrdinaryForPriest(r.acolyte, selectedPriestObj)) &&
                        cohortAllowsBro(curBro);
                      if (curValid) {
                        return { ...r, priest: cleanPriest };
                      }
                      const replacement = effectiveActiveBrothers.find(
                        (b) =>
                          b.active &&
                          cohortAllowsBro(b) &&
                          !excluded.has(b.name) &&
                          !findAssignmentConflict(
                            {
                              ...prev,
                              massSchedule: prev.massSchedule.map((mr) =>
                                mr.slotId === slotId ? { ...mr, priest: cleanPriest } : mr,
                              ),
                            },
                            { section: 'acolyte', slotId },
                            b.name,
                            effectiveActiveRules,
                            effectiveActiveBrothers,
                            chapels,
                            false,
                            priests,
                          ),
                      );
                      return {
                        ...r,
                        priest: cleanPriest,
                        acolyte: replacement?.name ?? '',
                      };
                    });

                    // If we restored the outgoing Main Chapel priest back to their fixed slot, assign them a valid acolyte if needed
                    if (isMainChange && prevMainNorm && prevMainNorm !== 'open' && !prevMainAlreadyPlacedElsewhere) {
                      const restoredIdx = nextRows.findIndex(
                        (r) => r.slotId !== slotId && norm(r.priest) === prevMainNorm && !r.acolyte.trim(),
                      );
                      if (restoredIdx >= 0) {
                        const restoredRow = nextRows[restoredIdx];
                        const rSlot = chapels.find((c) => c.id === restoredRow.slotId);
                        const rPriestObj = priests.find((p) => norm(p.name) === prevMainNorm);
                        if (rSlot) {
                          const rSlotPolicy = rSlot.acolytePolicy ?? (rSlot.needsAcolyte ? 'assign' : 'none');
                          const rPriestNoAc =
                            Boolean(rPriestObj?.active) && rPriestObj?.needsAcolyte === false;
                          const rNeeds =
                            rSlotPolicy === 'always' ||
                            (rSlotPolicy !== 'none' &&
                              (rPriestObj?.acolytePolicy === 'always' || !rPriestNoAc));
                          const rPolicy = resolveSlotPolicy(
                            {
                              ...rSlot,
                              priest: restoredRow.priest,
                              needsAcolyte: rNeeds,
                              acolytePolicy: rSlotPolicy === 'always' ? 'always' : rNeeds ? 'assign' : 'none',
                            },
                            effectiveActiveRules,
                          );
                          if (!rPolicy.leaveBlank) {
                            const tempSched: WeeklySchedule = { ...prev, massSchedule: nextRows };
                            const rCohort = getEffectivePriestCohortMode(rPriestObj);
                            const rReplacement = effectiveActiveBrothers.find(
                              (b) =>
                                b.active &&
                                (rCohort === 'currents'
                                  ? isBrotherOrdinaryForPriest(b.name, rPriestObj)
                                  : rCohort === 'novice'
                                    ? b.group === 'novice'
                                    : rCohort === 'humanist'
                                      ? b.group === 'humanist'
                                      : rCohort === 'both'
                                        ? true
                                        : !rPolicy.requiredGroup || b.group === rPolicy.requiredGroup) &&
                                (!excluded.has(b.name) ||
                                  isBrotherOrdinaryForPriest(b.name, rPriestObj)) &&
                                !findAssignmentConflict(
                                  tempSched,
                                  { section: 'acolyte', slotId: restoredRow.slotId },
                                  b.name,
                                  effectiveActiveRules,
                                  effectiveActiveBrothers,
                                  chapels,
                                  false,
                                  priests,
                                ),
                            );
                            if (rReplacement) {
                              nextRows[restoredIdx] = { ...restoredRow, acolyte: rReplacement.name };
                            }
                          }
                        }
                      }
                    }

                    return { ...prev, massSchedule: nextRows };
                  });
                }}
                onChangeAltarServer={(field, brotherName) => {
                  if (isReadOnlySchedule) return;
                  const target: AssignmentTarget = { section: 'altarServer', field };
                  if (openWeeklyConflictIfAny(target, brotherName)) return;
                  const conflict = findAssignmentConflict(
                    activeSchedule,
                    target,
                    brotherName,
                    effectiveActiveRules,
                    effectiveActiveBrothers,
                    chapels,
                    allowManualOverride,
                  );
                  if (conflict) {
                    setSyncError(conflict);
                    return;
                  }
                  setSyncError(null);
                  setActiveSchedule((prev) => applyWeeklyTargetValue(prev, target, brotherName));
                }}
                onChangeGift={(index, brotherName) => {
                  if (isReadOnlySchedule) return;
                  const target: AssignmentTarget = { section: 'gifts', index };
                  if (openWeeklyConflictIfAny(target, brotherName)) return;
                  const conflict = findAssignmentConflict(
                    activeSchedule,
                    target,
                    brotherName,
                    effectiveActiveRules,
                    effectiveActiveBrothers,
                    chapels,
                    allowManualOverride,
                  );
                  if (conflict) {
                    setSyncError(conflict);
                    return;
                  }
                  setSyncError(null);
                  setActiveSchedule((prev) => applyWeeklyTargetValue(prev, target, brotherName));
                }}
                onChangeHomilyPriest={handleChangeHomilyPriest}
                onChangeHomilyDate={handleChangeHomilyDate}
                onAddHomily={handleAddHomily}
                onRemoveHomily={handleRemoveHomily}
                onChangeReader={handleChangeReader}
                onChangeCrossBearer={handleChangeCrossBearer}
                onAddExtraCrossBearer={handleAddExtraCrossBearer}
                onChangeExtraCrossBearerDate={handleChangeExtraCrossBearerDate}
                onChangeExtraCrossBearerBrother={handleChangeExtraCrossBearerBrother}
                onRemoveExtraCrossBearer={handleRemoveExtraCrossBearer}
                onChangePrayersOfTheFaithful={handleChangePrayersOfTheFaithful}
                onChangeEucharisticHour={handleChangeEucharisticHour}
                onChangeNotes={(notes) => {
                  if (isReadOnlySchedule) return;
                  setActiveSchedule((prev) => ({ ...prev, notes }));
                }}
              />
            </div>
              </div>
            </div>
        )}

        {activeTab === 'lc_calendar' && (
          <CongregationCalendarView
            activeStartDate={activeSchedule.startDate}
            onSelectWeek={(isoDate) => {
              handleSelectDate(isoDate);
              setActiveTab('calendar');
            }}
            mergedMonths={mergedCalendarMonths}
            primaryCustom={calPrimaryCustom}
            secondary={calSecondary}
            secondaryEnabled={calSecondaryEnabled}
            mergeMode={calMergeMode}
            isLoadingSecondary={calLoadingSecondary}
            calendarStatusMessage={calStatusMessage}
            onUpdatePrimaryCalendar={handleUpdatePrimaryCalendar}
            onResetPrimaryCalendar={handleResetPrimaryCalendar}
            onUpdateSecondaryCalendar={handleUpdateSecondaryCalendar}
            onLoadFullBasicArchive={handleLoadFullBasicArchive}
            onToggleSecondaryEnabled={() => setCalSecondaryEnabled((v) => !v)}
            onClearSecondaryCalendar={handleClearSecondaryCalendar}
            onChangeMergeMode={(mode) => setCalMergeMode(mode)}
          />
        )}

        {activeTab === 'liturgy_guide' && <LiturgyGuideView />}

        {activeTab === 'rules' && (
          <RulesView
            rules={rules}
            brothers={brothers}
            chapels={chapels}
            freeEntryEnabled={freeEntry}
            errorCount={weeklyErrorCount}
            warningCount={weeklyWarningCount}
            isGuestMode={isGuestMode}
            allowManualOverride={allowManualOverride}
            onRepairSchedule={handleRepairWeeklySchedule}
            onManualRepair={() => setManualRepairOpen(true)}
            onToggleInsist={() => {
              if (isGuestMode) return;
              if (isReadOnlySchedule) setIsEditUnlocked(true);
              setAllowManualOverride((v) => {
                const next = !v;
                if (next) {
                  showToast(EXTRA_UI_STRINGS[language].manualRepair.insistToast);
                }
                return next;
              });
            }}
            onToggleFreeEntry={handleToggleFreeEntry}
            onToggleRule={(id) => {
              const next = rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
              updateRules(next);
            }}
            onAddRule={(rule) => {
              const next = [...rules, rule];
              updateRules(next);
              showToast('New rule added');
            }}
            onDeleteRule={(id) => {
              const next = rules.filter((r) => r.id !== id);
              updateRules(next);
            }}
            onResetRules={() => {
              updateRules(OFFICIAL_RULES);
              showToast('Official rules restored');
            }}
          />
        )}

        {activeTab === 'roster' && (
          <RosterView
            brothers={brothers}
            eucharisticHour={activeSchedule.eucharisticHour ?? ['', '']}
            upcomingThursdays={litInfo.upcomingThursdays}
            onSelectEucharisticHour={(idx, brotherName) => {
              handleChangeEucharisticHour(idx, brotherName);
              if (brotherName) {
                showToast(`${brotherName} selected for ${litInfo.upcomingThursdays[idx]}`);
              }
            }}
            onToggleActive={(id) => {
              const next = brothers.map((b) => (b.id === id ? { ...b, active: !b.active } : b));
              updateBrothers(next);
            }}
            onToggleExcludeAcolyte={handleToggleExcludeBrother}
            onToggleCanRead={handleToggleCanReadBrother}
            onTogglePreachedEucharisticHour={(id) => {
              const next = brothers.map((b) =>
                b.id === id
                  ? { ...b, preachedEucharisticHour: !b.preachedEucharisticHour }
                  : b,
              );
              updateBrothers(next);
            }}
            onUpdateBrotherSize={(id, size) => {
              const next = brothers.map((b) => (b.id === id ? { ...b, size } : b));
              updateBrothers(next);
            }}
            onAddBrother={(b) => {
              const isH1Nov = b.group === 'novice' && b.year === 'H1';
              const enriched: Brother = {
                ...b,
                canRead: !b.excludeFromAcolyte && !isH1Nov,
                canReadEs: !isH1Nov,
                canReadEn: b.group === 'humanist',
                canSing: false,
              };
              const next = [...brothers, enriched];
              updateBrothers(next);
              showToast(`${b.name} added to the roster`);
            }}
            onDeleteBrother={(id) => {
              const next = brothers.filter((b) => b.id !== id);
              updateBrothers(next);
            }}
            onResetRoster={() => {
              updateBrothers(OFFICIAL_BROTHERS);
              showToast('Official rosters restored');
            }}
          />
        )}

        {activeTab === 'readers' && (
          <ReadersView
            brothers={brothers}
            onToggleCanRead={handleToggleCanReadBrother}
            onToggleCanReadEs={handleToggleCanReadEs}
            onToggleCanReadEn={handleToggleCanReadEn}
            onToggleCanSing={handleToggleCanSing}
          />
        )}

        {activeTab === 'priests' && (
          <PriestsView
            priests={priests}
            brothers={effectiveActiveBrothers}
            chapels={chapels}
            rules={effectiveActiveRules}
            homilies={activeSchedule.homilies ?? []}
            activeSchedule={activeSchedule}
            savedSchedules={savedSchedules}
            serviceAdjustments={serviceAdjustments}
            isReadOnlySchedule={isReadOnlySchedule}
            isGuestMode={isGuestMode}
            weekStartDate={activeSchedule.startDate}
            weekEndDate={activeSchedule.endDate}
            onToggleActive={(id) => {
              const next = priests.map((p) => (p.id === id ? { ...p, active: !p.active } : p));
              updatePriests(next);
            }}
            onToggleNeedsAcolyte={(id) => {
              const next = priests.map((p) =>
                p.id === id
                  ? {
                      ...p,
                      needsAcolyte: p.needsAcolyte === false,
                      acolytePolicy: p.needsAcolyte === false ? ('assign' as const) : ('none' as const),
                    }
                  : p,
              );
              updatePriests(next);
            }}
            onSetPriestAcolytePolicy={(id, policy) => {
              const next = priests.map((p) =>
                p.id === id
                  ? {
                      ...p,
                      acolytePolicy: policy,
                      needsAcolyte: policy !== 'none',
                    }
                  : p,
              );
              updatePriests(next);
            }}
            onToggleHomilyEligible={(id) => {
              const next = priests.map((p) =>
                p.id === id ? { ...p, homilyEligible: p.homilyEligible === false } : p,
              );
              updatePriests(next);
            }}
            onAddHomily={handleAddHomily}
            onRemoveHomily={handleRemoveHomily}
            onAddPriest={(p) => {
              const next = [...priests, p];
              updatePriests(next);
              showToast(`${p.name} added to the list`);
            }}
            onDeletePriest={(id) => {
              const next = priests.filter((p) => p.id !== id);
              updatePriests(next);
            }}
            onResetPriests={() => {
              updatePriests(OFFICIAL_PRIESTS);
              showToast('Official priests list restored');
            }}
            onChangeMassAcolyte={handleChangeMassAcolyte}
            onSelectOtherAcolyteForPriest={handleSelectOtherAcolyteForPriest}
            onUpdatePriestOrdinaryAcolytes={(priestId, nextOrdinaries) => {
              const next = priests.map((p) =>
                p.id === priestId ? { ...p, ordinaryAcolytes: nextOrdinaries } : p,
              );
              updatePriests(next);
              showToast('Lista de acólitos ordinarios actualizada');
            }}
            onTogglePriestAllowOtherAcolytes={(priestId) => {
              const next = priests.map((p) =>
                p.id === priestId
                  ? { ...p, allowOtherAcolytes: !p.allowOtherAcolytes }
                  : p,
              );
              updatePriests(next);
            }}
            onSetPriestCohort={handleSetPriestCohort}
            onUnlockScheduleEdit={() => {
              handleUnlockEdit();
              showToast('Edición desbloqueada para la semana activa');
            }}
          />
        )}

        {activeTab === 'chapels' && (
          <ChapelsView
            chapels={chapels}
            priests={priests}
            onUpdateSlot={(slotId, patch) => {
              const next = chapels.map((c) => {
                if (c.id !== slotId) return c;
                if (c.isMainChapel) {
                  const nextPriest =
                    patch.priest && patch.priest.trim().toLowerCase() !== 'open'
                      ? patch.priest
                      : c.priest;
                  return { ...c, ...patch, priest: nextPriest };
                }
                return { ...c, ...patch };
              });
              updateChapels(next);
            }}
            onResetChapels={() => {
              updateChapels(OFFICIAL_CHAPEL_SLOTS);
              showToast('Chapels restored to base template');
            }}
          />
        )}

        {activeTab === 'special_masses' && (
          <SpecialMassesView
            folders={specialFolders}
            schedules={displayedSpecialMasses}
            brothers={brothers}
            priests={priests}
            rules={rules}
            exemptionGroups={exemptionGroups}
            designPresets={displayedSpecialDesignPresets}
            isGuestMode={isGuestMode}
            guestOwnedPresetIds={isGuestMode ? guestOwnedPresetIds : []}
            globalDesign={activeSpecialGlobalEntry?.design}
            globalPresetId={activeSpecialGlobalEntry?.designPresetId}
            globalDesignHistory={activeSpecialGlobalEntry?.designHistory}
            onGlobalUpdateDesign={(nextDesign, presetId, reason) => {
              const cleanReason = reason?.trim() || 'Cambio de estilo';
              const coalesceMs =
                cleanReason === 'Edición en barra' ||
                cleanReason === 'Edición de detalles'
                  ? 3500
                  : 0;
              if (isGuestMode) {
                setGuestDesigns((prev) => {
                  const seedSched = specialMasses[0];
                  const baseEntry = prev.specialGlobalDesign ?? {
                    design: seedSched?.design,
                    designPresetId: seedSched?.designPresetId,
                    designHistory: seedSched?.designHistory,
                  };
                  if (
                    prev.specialGlobalDesign &&
                    areDesignsEqual(baseEntry.design, nextDesign) &&
                    baseEntry.designPresetId === presetId
                  ) {
                    return prev;
                  }
                  const snapshotLabel = baseEntry.design
                    ? `Antes de: ${cleanReason}`
                    : 'Plantilla base';
                  const nextHistory = pushDesignHistorySnapshot(
                    baseEntry.designHistory,
                    baseEntry.design,
                    baseEntry.designPresetId,
                    snapshotLabel,
                    coalesceMs,
                  );
                  return {
                    ...prev,
                    specialGlobalDesign: {
                      design: nextDesign ? cloneDesignConfig(nextDesign) : undefined,
                      designPresetId: presetId,
                      designHistory: nextHistory,
                    },
                  };
                });
                return;
              }
              const seedSched = specialMasses[0];
              const baseEntry: GuestDesignEntry = specialGlobalDesignEntry ?? {
                design: seedSched?.design,
                designPresetId: seedSched?.designPresetId,
                designHistory: seedSched?.designHistory,
              };
              if (
                specialGlobalDesignEntry &&
                areDesignsEqual(baseEntry.design, nextDesign) &&
                baseEntry.designPresetId === presetId
              ) {
                return;
              }
              const snapshotLabel = baseEntry.design
                ? `Antes de: ${cleanReason}`
                : 'Plantilla base';
              const nextHistory = pushDesignHistorySnapshot(
                baseEntry.designHistory,
                baseEntry.design,
                baseEntry.designPresetId,
                snapshotLabel,
                coalesceMs,
              );
              const clonedNext = nextDesign ? cloneDesignConfig(nextDesign) : undefined;
              const nextEntry: GuestDesignEntry = {
                design: clonedNext,
                designPresetId: presetId,
                designHistory: nextHistory,
              };
              setSpecialGlobalDesignEntry(nextEntry);
              const nextMasses = specialMasses.map((s) => ({
                ...s,
                design: clonedNext ? cloneDesignConfig(clonedNext) : undefined,
                designPresetId: presetId,
                designHistory: nextHistory,
              }));
              setSpecialMasses(nextMasses);
              void persistWorkspaceEverywhere({ specialMasses: nextMasses }, false);
            }}
            onGlobalUndoDesign={() => {
              if (isGuestMode) {
                setGuestDesigns((prev) => {
                  const history =
                    prev.specialGlobalDesign?.designHistory ??
                    specialMasses[0]?.designHistory ??
                    [];
                  if (history.length === 0) return prev;
                  const [target, ...rest] = history;
                  return {
                    ...prev,
                    specialGlobalDesign: {
                      design: target.design ? cloneDesignConfig(target.design) : undefined,
                      designPresetId: target.designPresetId,
                      designHistory: rest,
                    },
                  };
                });
                showToast('Tema global revertido a la versión anterior.');
                return;
              }
              const history =
                specialGlobalDesignEntry?.designHistory ??
                specialMasses[0]?.designHistory ??
                [];
              if (history.length === 0) return;
              const [target, ...rest] = history;
              const clonedTarget = target.design ? cloneDesignConfig(target.design) : undefined;
              const nextEntry: GuestDesignEntry = {
                design: clonedTarget,
                designPresetId: target.designPresetId,
                designHistory: rest,
              };
              setSpecialGlobalDesignEntry(nextEntry);
              const nextMasses = specialMasses.map((s) => ({
                ...s,
                design: clonedTarget ? cloneDesignConfig(clonedTarget) : undefined,
                designPresetId: target.designPresetId,
                designHistory: rest,
              }));
              setSpecialMasses(nextMasses);
              void persistWorkspaceEverywhere({ specialMasses: nextMasses }, false);
              showToast('Tema global revertido a la versión anterior.');
            }}
            onGlobalRestoreDesignVersion={(versionId) => {
              if (isGuestMode) {
                let restoredLabel = '';
                setGuestDesigns((prev) => {
                  const seedSched = specialMasses[0];
                  const baseEntry = prev.specialGlobalDesign ?? {
                    design: seedSched?.design,
                    designPresetId: seedSched?.designPresetId,
                    designHistory: seedSched?.designHistory,
                  };
                  const history = baseEntry.designHistory ?? [];
                  const target = history.find((v) => v.id === versionId);
                  if (!target) return prev;
                  restoredLabel = target.label;
                  const nextHistory = pushDesignHistorySnapshot(
                    history,
                    baseEntry.design,
                    baseEntry.designPresetId,
                    baseEntry.design ? 'Antes de restaurar versión' : 'Plantilla base',
                    0,
                  );
                  return {
                    ...prev,
                    specialGlobalDesign: {
                      design: target.design ? cloneDesignConfig(target.design) : undefined,
                      designPresetId: target.designPresetId,
                      designHistory: nextHistory,
                    },
                  };
                });
                if (restoredLabel) {
                  showToast(`Versión "${restoredLabel}" restaurada en Misas Especiales.`);
                }
                return;
              }
              const seedSched = specialMasses[0];
              const baseEntry: GuestDesignEntry = specialGlobalDesignEntry ?? {
                design: seedSched?.design,
                designPresetId: seedSched?.designPresetId,
                designHistory: seedSched?.designHistory,
              };
              const history = baseEntry.designHistory ?? [];
              const target = history.find((v) => v.id === versionId);
              if (!target) return;
              const nextHistory = pushDesignHistorySnapshot(
                history,
                baseEntry.design,
                baseEntry.designPresetId,
                baseEntry.design ? 'Antes de restaurar versión' : 'Plantilla base',
                0,
              );
              const clonedTarget = target.design ? cloneDesignConfig(target.design) : undefined;
              const nextEntry: GuestDesignEntry = {
                design: clonedTarget,
                designPresetId: target.designPresetId,
                designHistory: nextHistory,
              };
              setSpecialGlobalDesignEntry(nextEntry);
              const nextMasses = specialMasses.map((s) => ({
                ...s,
                design: clonedTarget ? cloneDesignConfig(clonedTarget) : undefined,
                designPresetId: target.designPresetId,
                designHistory: nextHistory,
              }));
              setSpecialMasses(nextMasses);
              void persistWorkspaceEverywhere({ specialMasses: nextMasses }, false);
              showToast(`Versión "${target.label}" restaurada en Misas Especiales.`);
            }}
            onGlobalSaveDesignCheckpoint={(label) => {
              const clean = label?.trim() || 'Versión guardada';
              if (isGuestMode) {
                setGuestDesigns((prev) => {
                  const seedSched = specialMasses[0];
                  const baseEntry = prev.specialGlobalDesign ?? {
                    design: seedSched?.design,
                    designPresetId: seedSched?.designPresetId,
                    designHistory: seedSched?.designHistory,
                  };
                  return {
                    ...prev,
                    specialGlobalDesign: {
                      design: baseEntry.design ? cloneDesignConfig(baseEntry.design) : undefined,
                      designPresetId: baseEntry.designPresetId,
                      designHistory: pushDesignHistorySnapshot(
                        baseEntry.designHistory,
                        baseEntry.design,
                        baseEntry.designPresetId,
                        clean,
                        0,
                      ),
                    },
                  };
                });
                showToast(`Versión "${clean}" guardada en Tus Diseños.`);
                return;
              }
              const seedSched = specialMasses[0];
              const baseEntry: GuestDesignEntry = specialGlobalDesignEntry ?? {
                design: seedSched?.design,
                designPresetId: seedSched?.designPresetId,
                designHistory: seedSched?.designHistory,
              };
              const nextHistory = pushDesignHistorySnapshot(
                baseEntry.designHistory,
                baseEntry.design,
                baseEntry.designPresetId,
                clean,
                0,
              );
              const nextEntry: GuestDesignEntry = {
                design: baseEntry.design ? cloneDesignConfig(baseEntry.design) : undefined,
                designPresetId: baseEntry.designPresetId,
                designHistory: nextHistory,
              };
              setSpecialGlobalDesignEntry(nextEntry);
              const nextMasses = specialMasses.map((s) => ({
                ...s,
                designHistory: nextHistory,
              }));
              setSpecialMasses(nextMasses);
              void persistWorkspaceEverywhere({ specialMasses: nextMasses }, false);
              showToast(`Versión "${clean}" guardada en el historial global.`);
            }}
            onSaveDesignPreset={handleSaveSpecialDesignPreset}
            onDeleteDesignPreset={handleDeleteSpecialDesignPreset}
            onGuestUpdateDesign={(scheduleId, nextDesign, presetId, reason) => {
              const cleanReason = reason?.trim() || 'Cambio de diseño';
              const coalesceMs =
                cleanReason === 'Edición manual' || cleanReason === 'Edición en barra'
                  ? 4000
                  : 0;
              const baseSched = specialMasses.find((s) => s.id === scheduleId);
              setGuestDesigns((prev) => {
                const existingEntry = prev.specialDesigns[scheduleId];
                const currentDesign = existingEntry ? existingEntry.design : baseSched?.design;
                const currentPresetId = existingEntry
                  ? existingEntry.designPresetId
                  : baseSched?.designPresetId;
                const currentHistory = existingEntry
                  ? existingEntry.designHistory
                  : baseSched?.designHistory;
                if (areDesignsEqual(currentDesign, nextDesign) && currentPresetId === presetId) {
                  return prev;
                }
                const snapshotLabel = currentDesign
                  ? `Antes de: ${cleanReason}`
                  : 'Original clásico';
                const nextHistory = pushDesignHistorySnapshot(
                  currentHistory,
                  currentDesign,
                  currentPresetId,
                  snapshotLabel,
                  coalesceMs,
                );
                return {
                  ...prev,
                  specialDesigns: {
                    ...prev.specialDesigns,
                    [scheduleId]: {
                      design: cloneDesignConfig(nextDesign),
                      designPresetId: presetId,
                      designHistory: nextHistory,
                    },
                  },
                };
              });
            }}
            onGuestUndoDesign={(scheduleId) => {
              const baseSched = specialMasses.find((s) => s.id === scheduleId);
              setGuestDesigns((prev) => {
                const existingEntry = prev.specialDesigns[scheduleId];
                const history =
                  (existingEntry ? existingEntry.designHistory : baseSched?.designHistory) ?? [];
                if (history.length === 0) return prev;
                const [target, ...rest] = history;
                return {
                  ...prev,
                  specialDesigns: {
                    ...prev.specialDesigns,
                    [scheduleId]: {
                      design: cloneDesignConfig(target.design),
                      designPresetId: target.designPresetId,
                      designHistory: rest,
                    },
                  },
                };
              });
              showToast('Tu diseño personal revertido a la versión anterior.');
            }}
            onGuestRestoreDesignVersion={(scheduleId, versionId) => {
              const baseSched = specialMasses.find((s) => s.id === scheduleId);
              let restoredLabel = '';
              setGuestDesigns((prev) => {
                const existingEntry = prev.specialDesigns[scheduleId];
                const currentDesign = existingEntry ? existingEntry.design : baseSched?.design;
                const currentPresetId = existingEntry
                  ? existingEntry.designPresetId
                  : baseSched?.designPresetId;
                const currentHistory =
                  (existingEntry ? existingEntry.designHistory : baseSched?.designHistory) ?? [];
                const target = currentHistory.find((v) => v.id === versionId);
                if (!target) return prev;
                restoredLabel = target.label;
                const nextHistory = pushDesignHistorySnapshot(
                  currentHistory,
                  currentDesign,
                  currentPresetId,
                  currentDesign ? 'Antes de restaurar versión' : 'Original clásico',
                  0,
                );
                return {
                  ...prev,
                  specialDesigns: {
                    ...prev.specialDesigns,
                    [scheduleId]: {
                      design: cloneDesignConfig(target.design),
                      designPresetId: target.designPresetId,
                      designHistory: nextHistory,
                    },
                  },
                };
              });
              if (restoredLabel) {
                showToast(`Versión "${restoredLabel}" restaurada en Tus Diseños.`);
              }
            }}
            onGuestSaveDesignCheckpoint={(scheduleId, label) => {
              const clean = label?.trim() || 'Punto guardado manualmente';
              const baseSched = specialMasses.find((s) => s.id === scheduleId);
              setGuestDesigns((prev) => {
                const existingEntry = prev.specialDesigns[scheduleId];
                const currentDesign = existingEntry ? existingEntry.design : baseSched?.design;
                const currentPresetId = existingEntry
                  ? existingEntry.designPresetId
                  : baseSched?.designPresetId;
                const currentHistory = existingEntry
                  ? existingEntry.designHistory
                  : baseSched?.designHistory;
                return {
                  ...prev,
                  specialDesigns: {
                    ...prev.specialDesigns,
                    [scheduleId]: {
                      design: cloneDesignConfig(currentDesign),
                      designPresetId: currentPresetId,
                      designHistory: pushDesignHistorySnapshot(
                        currentHistory,
                        currentDesign,
                        currentPresetId,
                        clean,
                        0,
                      ),
                    },
                  },
                };
              });
              showToast(`Versión "${clean}" guardada en Tus Diseños.`);
            }}
            onCreateFolder={(name, description) => {
              if (isGuestMode) {
                showToast('Modo invitado (solo lectura). Ingresa como Editor para crear carpetas.');
                return '';
              }
              const id = `folder-${Date.now()}`;
              const created: SpecialMassFolder = {
                id,
                name,
                description,
                createdAtIso: new Date().toISOString(),
              };
              const nextFolders = [...specialFolders, created];
              setSpecialFolders(nextFolders);
              void persistWorkspaceEverywhere({ specialFolders: nextFolders }, true);
              showToast(`Carpeta "${name}" creada`);
              return id;
            }}
            onUpdateFolder={(updatedFolder) => {
              if (isGuestMode) {
                showToast('Modo invitado (solo lectura). Ingresa como Editor para editar carpetas.');
                return;
              }
              const nextFolders = specialFolders.map((f) =>
                f.id === updatedFolder.id ? updatedFolder : f,
              );
              setSpecialFolders(nextFolders);
              void persistWorkspaceEverywhere({ specialFolders: nextFolders }, true);
            }}
            onRenameFolder={(folderId, name) => {
              if (isGuestMode) {
                showToast('Modo invitado (solo lectura). Ingresa como Editor para renombrar carpetas.');
                return;
              }
              const nextFolders = specialFolders.map((f) =>
                f.id === folderId ? { ...f, name } : f,
              );
              setSpecialFolders(nextFolders);
              void persistWorkspaceEverywhere({ specialFolders: nextFolders }, true);
              showToast('Carpeta renombrada');
            }}
            onDeleteFolder={(folderId) => {
              if (isGuestMode) {
                showToast('Modo invitado (solo lectura). Ingresa como Editor para eliminar carpetas.');
                return;
              }
              const removedScheduleIds = specialMasses
                .filter((s) => s.folderId === folderId)
                .map((s) => s.id);
              const nextFolders = specialFolders.filter((f) => f.id !== folderId);
              const nextMasses = specialMasses.filter((s) => s.folderId !== folderId);
              const nextDeleted: DeletedIdsRegistry = {
                ...deletedIds,
                specialFolders: Array.from(
                  new Set([...deletedIds.specialFolders, folderId]),
                ).slice(-250),
                specialMasses: Array.from(
                  new Set([...deletedIds.specialMasses, ...removedScheduleIds]),
                ).slice(-250),
              };
              setDeletedIds(nextDeleted);
              setSpecialFolders(nextFolders);
              setSpecialMasses(nextMasses);
              void persistWorkspaceEverywhere(
                {
                  specialFolders: nextFolders,
                  specialMasses: nextMasses,
                  deletedIds: nextDeleted,
                },
                true,
              );
              showToast('Carpeta eliminada');
            }}
            onSaveSchedule={(updated) => {
              if (isGuestMode) {
                showToast('Modo invitado (solo lectura). Ingresa como Editor para guardar programas.');
                return;
              }
              const nextMasses = specialMasses.map((s) =>
                s.id === updated.id ? updated : s,
              );
              setSpecialMasses(nextMasses);
              void persistWorkspaceEverywhere({ specialMasses: nextMasses }, true);
            }}
            onCreateSchedule={(created) => {
              if (isGuestMode) {
                showToast('Modo invitado (solo lectura). Ingresa como Editor para crear programas.');
                return;
              }
              const nextMasses = [created, ...specialMasses];
              setSpecialMasses(nextMasses);
              void persistWorkspaceEverywhere({ specialMasses: nextMasses }, true);
              showToast(`Programa "${created.title}" creado y guardado`);
            }}
            onDeleteSchedule={(scheduleId) => {
              if (isGuestMode) {
                showToast('Modo invitado (solo lectura). Ingresa como Editor para eliminar programas.');
                return;
              }
              const nextMasses = specialMasses.filter((s) => s.id !== scheduleId);
              const nextDeleted = recordDeletedId('specialMasses', scheduleId);
              setSpecialMasses(nextMasses);
              void persistWorkspaceEverywhere(
                { specialMasses: nextMasses, deletedIds: nextDeleted },
                true,
              );
              showToast('Programa eliminado');
            }}
            onCreateExemptionGroup={handleCreateExemptionGroup}
            onDeleteExemptionGroup={handleDeleteExemptionGroup}
            onAddExemptionMember={handleAddExemptionMember}
            onRemoveExemptionMember={handleRemoveExemptionMember}
            onToggleCanReadBrother={handleToggleCanReadBrother}
            onToggleExcludeBrother={handleToggleExcludeBrother}
            onNotify={(msg) => showToast(msg)}
          />
        )}

        {activeTab === 'statistics' && (
          <StatisticsView
            brothers={brothers}
            priests={priests}
            savedSchedules={savedSchedules}
            serviceAdjustments={serviceAdjustments}
            onAddAdjustment={handleAddServiceAdjustment}
            onAddSwapAdjustment={handleAddSwapAdjustment}
            onRemoveAdjustment={handleRemoveServiceAdjustment}
          />
        )}
      </main>

      <ImportSchedulesModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        brothers={brothers}
        chapels={chapels}
        priests={priests}
        existingScheduleIds={savedScheduleIds}
        onImportWeeks={handleImportWeeks}
      />

      {pendingWeeklyConflict && (() => {
        const cm = EXTRA_UI_STRINGS[language].conflictModal;
        const { brotherName, desiredTarget, usages } = pendingWeeklyConflict;
        const desiredLabel = formatWeeklyTargetLabel(desiredTarget, activeSchedule, chapels);
        const normKeep = new Set([brotherName.trim().toLowerCase()]);
        const slotViews = usages.map((u, idx) => ({
          key: String(idx),
          label: u.label,
          replacementOptions: getWeeklySlotReplacementOptions(
            applyWeeklyTargetValue(
              applyWeeklyTargetValue(activeSchedule, desiredTarget, brotherName),
              u.target,
              '',
            ),
            u.target,
            effectiveActiveBrothers,
            chapels,
            effectiveActiveRules,
            priests,
            normKeep,
          ),
        }));
        const desiredReplacementOptions = getWeeklySlotReplacementOptions(
          applyWeeklyTargetValue(activeSchedule, desiredTarget, ''),
          desiredTarget,
          effectiveActiveBrothers,
          chapels,
          effectiveActiveRules,
          priests,
          normKeep,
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
                const res = resolveWeeklyConflictAuto(
                  activeSchedule,
                  desiredTarget,
                  brotherName,
                  usages.map((u) => u.target),
                  effectiveActiveBrothers,
                  chapels,
                  effectiveActiveRules,
                  priests,
                );
                setActiveSchedule(res.schedule);
                const summary = res.replacements
                  .map((r) => `${r.label} → ${r.replacement || cm.noReplacementNotice}`)
                  .join(' · ');
                showToast(`${cm.autoResolvedPrefix} ${summary}`);
              } else {
                const res = resolveWeeklyConflictAuto(
                  activeSchedule,
                  usages[0].target,
                  brotherName,
                  [desiredTarget],
                  effectiveActiveBrothers,
                  chapels,
                  effectiveActiveRules,
                  priests,
                );
                setActiveSchedule(res.schedule);
                const summary = res.replacements
                  .map((r) => `${r.label} → ${r.replacement || cm.noReplacementNotice}`)
                  .join(' · ');
                showToast(`${cm.autoResolvedPrefix} ${summary}`);
              }
              setPendingWeeklyConflict(null);
            }}
            onManualResolve={(keepChoice, manualReplacements) => {
              if (keepChoice === 'new') {
                let next = applyWeeklyTargetValue(activeSchedule, desiredTarget, brotherName);
                usages.forEach((u, idx) => {
                  next = applyWeeklyTargetValue(next, u.target, manualReplacements[String(idx)] ?? '');
                });
                setActiveSchedule(next);
              } else {
                const rep = manualReplacements['__desired__'] ?? '';
                const next = applyWeeklyTargetValue(activeSchedule, desiredTarget, rep);
                setActiveSchedule(next);
              }
              showToast(cm.manualResolvedPrefix);
              setPendingWeeklyConflict(null);
            }}
            onKeepBoth={() => {
              setAllowManualOverride(true);
              setActiveSchedule((prev) =>
                applyWeeklyTargetValue(prev, desiredTarget, brotherName),
              );
              showToast(cm.keptBothNotice);
              setPendingWeeklyConflict(null);
            }}
            onCancel={() => setPendingWeeklyConflict(null)}
          />
        );
      })()}
      {manualRepairOpen && !isGuestMode && (
        <ManualRepairModal
          schedule={activeSchedule}
          brothers={effectiveActiveBrothers}
          chapels={chapels}
          rules={effectiveActiveRules}
          priests={priests}
          onApplySchedule={(nextSchedule) => {
            if (isReadOnlySchedule) setIsEditUnlocked(true);
            setAllowManualOverride(false);
            setSyncError(null);
            setActiveSchedule({
              ...nextSchedule,
              updatedAtIso: new Date().toISOString(),
            });
            setManualRepairOpen(false);
            showToast(EXTRA_UI_STRINGS[language].manualRepair.appliedToast);
          }}
          onAutoRepair={() => {
            setManualRepairOpen(false);
            handleRepairWeeklySchedule();
          }}
          onInsist={() => {
            if (isReadOnlySchedule) setIsEditUnlocked(true);
            setAllowManualOverride(true);
            setManualRepairOpen(false);
            showToast(EXTRA_UI_STRINGS[language].manualRepair.insistToast);
          }}
          onCancel={() => setManualRepairOpen(false)}
        />
      )}
      </div>
    </div>
  );
}
