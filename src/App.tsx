import { User } from 'firebase/auth';
import { BookOpen, Calendar, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ExternalLink, LogOut, RefreshCw, Save, Trash2, AlertTriangle } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ChapelsView } from './components/ChapelsView';
import { CongregationCalendarView } from './components/CongregationCalendarView';
import { LoginScreen } from './components/LoginScreen';
import { PriestsView } from './components/PriestsView';
import { ReadersView } from './components/ReadersView';
import { RosterView } from './components/RosterView';
import { RulesView } from './components/RulesView';
import { ScheduleSheet } from './components/ScheduleSheet';
import { LC_CALENDAR_PDF_PATH } from './data/lcCalendar2027';
import {
  OFFICIAL_BROTHERS,
  OFFICIAL_CHAPEL_SLOTS,
  OFFICIAL_PRIESTS,
  OFFICIAL_RULES,
} from './data/officialData';
import {
  deleteCloudSchedule,
  ensureUserWorkspace,
  googleSignIn,
  loadCloudWorkspace,
  logoutUser,
  saveCloudConfig,
  saveCloudSchedule,
  subscribeToAuth,
  testConnection,
} from './firebase';
import { Brother, ChapelSlot, HomilyAssignment, LiturgicalRule, Priest, WeekType, WeeklySchedule } from './types/liturgy';
import { addDays, formatHomilyDateLabel, formatIsoDate, getLiturgicalWeekInfo, getMondayOfWeek, parseIsoDate } from './utils/liturgicalCalendar';
import {
  canBrotherRead,
  findAssignmentConflict,
  generateWeeklySchedule,
  getExcludedNames,
  reconcileScheduleWithRoster,
  resolveSlotPolicy,
  sortHumanistsForEucharisticHour,
  validateSchedule,
} from './utils/schedulerEngine';

type NavTab = 'calendar' | 'lc_calendar' | 'rules' | 'roster' | 'readers' | 'priests' | 'chapels';

const DEFAULT_TARGET_WEEK = '2026-12-14'; // Lunes 14 al domingo 20 de diciembre de 2026 (III Semana de Adviento)

const LS_KEYS = {
  brothers: 'ordo_brothers_v1',
  rules: 'ordo_rules_v1',
  chapels: 'ordo_chapels_v1',
  priests: 'ordo_priests_v1',
  schedules: 'ordo_schedules_v1',
  freeEntry: 'ordo_free_entry_v1',
  rememberedDevice: 'ordo_remembered_device_v1',
};

const SESSION_AUTH_KEY = 'ordo_sacristy_session_v1';
const SACRISTY_PASSWORD = 'LCsacristy';

function migrateChapels(list: ChapelSlot[]): ChapelSlot[] {
  const novicesSlot =
    list.find((c) => c.id === 'novices-chapel-730') ??
    OFFICIAL_CHAPEL_SLOTS.find((c) => c.id === 'novices-chapel-730');

  // Remove Fr. Matthew Schneider & Fr. Miguel de la Torre, and ensure Fr. John Studer & Fr. Santiago Villafaña are placed
  const hasStuder = list.some((c) => c.priest.toLowerCase().includes('studer'));
  const hasVillafana = list.some((c) => c.priest.toLowerCase().includes('villaf'));
  let updated = list.map((c) => {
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
        return {
          ...c,
          priest: !hasVillafana || ivHasVillafana ? 'Fr. Santiago Villafaña' : 'Fr. John Studer',
          needsAcolyte: true,
        };
      }
      if (c.id === 'oratory-iv-635' && ivHasVillafana) {
        return { ...c, priest: 'Open', needsAcolyte: false };
      }
      return c;
    });
  } else {
    updated = updated.map((c) =>
      c.id === 'main-chapel-730' ? { ...c, needsAcolyte: true } : c,
    );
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
      p.id === 'priest-santiago-villafana' && p.defaultChapel === 'Oratory IV (6:35)'
        ? off?.defaultChapel
        : p.defaultChapel || off?.defaultChapel;
    return {
      ...p,
      needsAcolyte: p.needsAcolyte !== false,
      homilyEligible: p.homilyEligible !== false,
      defaultChapel,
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
  let rows = [...s.massSchedule];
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
      const nextAcolyte = m.acolyte.trim()
        ? m.acolyte
        : ivHasVillafana && ivRow?.acolyte.trim()
          ? ivRow.acolyte
          : pickUnusedHumanist();
      return {
        ...m,
        priest: !hasVillafana || ivHasVillafana ? 'Fr. Santiago Villafaña' : 'Fr. John Studer',
        acolyte: nextAcolyte,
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

  const cleanedNotes = s.notes.replace(/\s*Humanists with Fr\. Miguel\./gi, '');
  return { ...s, massSchedule: rows, notes: cleanedNotes };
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
  return list.map((b) => {
    const isH1Novice = b.group === 'novice' && b.year === 'H1';
    const isH2Novice = b.group === 'novice' && b.year === 'H2';
    const needsLangInit = b.canReadEs === undefined || b.canReadEn === undefined;
    return {
      ...b,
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
  const officialBlank = OFFICIAL_RULES.find((r) => r.id === 'rule-blank-sections');
  if (officialBlank) {
    copy = copy.map((r) =>
      r.id === 'rule-blank-sections' ? { ...r, description: officialBlank.description } : r,
    );
  }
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

export default function App() {
  const [freeEntry, setFreeEntry] = useState<boolean>(() => {
    try {
      return localStorage.getItem(LS_KEYS.freeEntry) === 'true';
    } catch {
      return false;
    }
  });
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    try {
      return (
        localStorage.getItem(LS_KEYS.freeEntry) === 'true' ||
        localStorage.getItem(LS_KEYS.rememberedDevice) === 'true' ||
        sessionStorage.getItem(SESSION_AUTH_KEY) === 'authenticated'
      );
    } catch {
      return false;
    }
  });
  const [activeTab, setActiveTab] = useState<NavTab>('calendar');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [brothers, setBrothers] = useState<Brother[]>(() =>
    migrateBrothers(loadLocal(LS_KEYS.brothers, OFFICIAL_BROTHERS)),
  );
  const [rules, setRules] = useState<LiturgicalRule[]>(() =>
    migrateRules(loadLocal(LS_KEYS.rules, OFFICIAL_RULES)),
  );
  const [chapels, setChapels] = useState<ChapelSlot[]>(() =>
    migrateChapels(loadLocal(LS_KEYS.chapels, OFFICIAL_CHAPEL_SLOTS)),
  );
  const [priests, setPriests] = useState<Priest[]>(() =>
    migratePriests(loadLocal(LS_KEYS.priests, OFFICIAL_PRIESTS)),
  );

  const [savedSchedules, setSavedSchedules] = useState<WeeklySchedule[]>(() => {
    const initialChapels = migrateChapels(loadLocal(LS_KEYS.chapels, OFFICIAL_CHAPEL_SLOTS));
    const initialRules = migrateRules(loadLocal(LS_KEYS.rules, OFFICIAL_RULES));
    const initialBrothers = migrateBrothers(loadLocal(LS_KEYS.brothers, OFFICIAL_BROTHERS));
    const initialPriests = migratePriests(loadLocal(LS_KEYS.priests, OFFICIAL_PRIESTS));
    const existing = loadLocal<WeeklySchedule[]>(LS_KEYS.schedules, []);
    if (existing.length > 0) {
      return existing.map((s) => {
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
        );
      });
    }
    const initial = generateWeeklySchedule({
      startDate: DEFAULT_TARGET_WEEK,
      weekType: 'novices',
      brothers: initialBrothers,
      chapels: initialChapels,
      rules: initialRules,
      priests: initialPriests,
      history: [],
      seedOffset: 0,
    });
    return [initial];
  });

  const [activeSchedule, setActiveSchedule] = useState<WeeklySchedule>(() => {
    const initialChapels = migrateChapels(loadLocal(LS_KEYS.chapels, OFFICIAL_CHAPEL_SLOTS));
    const initialRules = migrateRules(loadLocal(LS_KEYS.rules, OFFICIAL_RULES));
    const initialBrothers = migrateBrothers(loadLocal(LS_KEYS.brothers, OFFICIAL_BROTHERS));
    const initialPriests = migratePriests(loadLocal(LS_KEYS.priests, OFFICIAL_PRIESTS));
    const existing = loadLocal<WeeklySchedule[]>(LS_KEYS.schedules, []);
    const decWeek = existing.find((s) => s.id === DEFAULT_TARGET_WEEK);
    if (decWeek && decWeek.massSchedule.some((m) => m.slotId === 'novices-chapel-730')) {
      const migrated = migrateScheduleOrder(decWeek, initialBrothers);
      return reconcileScheduleWithRoster(
        migrated,
        initialBrothers,
        initialChapels,
        initialRules,
        initialPriests,
        existing,
        { fillEmptyReaders: true, resolveContradictions: true },
      );
    }
    return generateWeeklySchedule({
      startDate: DEFAULT_TARGET_WEEK,
      weekType: 'novices',
      brothers: initialBrothers,
      chapels: initialChapels,
      rules: initialRules,
      priests: initialPriests,
      history: [],
      seedOffset: 0,
    });
  });

  const [seedOffset, setSeedOffset] = useState(0);
  const [allowManualOverride, setAllowManualOverride] = useState(false);
  const [isSavingSchedule, setIsSavingSchedule] = useState(false);
  const [eucharisticBoxOpen, setEucharisticBoxOpen] = useState(false);
  const [eucharisticSlotIdx, setEucharisticSlotIdx] = useState<0 | 1>(0);
  const [homiliesBoxOpen, setHomiliesBoxOpen] = useState(false);
  const [homilyDraftDate, setHomilyDraftDate] = useState('');
  const [lcDirectivesOpen, setLcDirectivesOpen] = useState(false);

  const savedCopyForActive = useMemo(
    () => savedSchedules.find((s) => s.id === activeSchedule.id),
    [savedSchedules, activeSchedule.id],
  );

  const hasUnsavedChanges = useMemo(() => {
    if (!savedCopyForActive) return true;
    const stripMeta = (s: WeeklySchedule) => {
      const { updatedAtIso: _u, ...rest } = s;
      return JSON.stringify(rest);
    };
    return stripMeta(activeSchedule) !== stripMeta(savedCopyForActive);
  }, [activeSchedule, savedCopyForActive]);

  // Persist locally on change
  useEffect(() => {
    localStorage.setItem(LS_KEYS.brothers, JSON.stringify(brothers));
  }, [brothers]);

  useEffect(() => {
    localStorage.setItem(LS_KEYS.rules, JSON.stringify(rules));
  }, [rules]);

  useEffect(() => {
    localStorage.setItem(LS_KEYS.chapels, JSON.stringify(chapels));
  }, [chapels]);

  useEffect(() => {
    localStorage.setItem(LS_KEYS.priests, JSON.stringify(priests));
  }, [priests]);

  useEffect(() => {
    localStorage.setItem(LS_KEYS.schedules, JSON.stringify(savedSchedules));
  }, [savedSchedules]);

  // Startup connection check & Auth subscription
  useEffect(() => {
    testConnection();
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
              reconcileScheduleWithRoster(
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
              reconcileScheduleWithRoster(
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
          setSyncError(err instanceof Error ? err.message : 'Error al cargar datos de la nube.');
        }
      }
    });
    return unsub;
  }, []);

  const showToast = (msg: string) => {
    setSyncNotice(msg);
    setTimeout(() => setSyncNotice(null), 2600);
  };

  const handleAuthAction = async () => {
    setSyncError(null);
    if (user) {
      await logoutUser();
      showToast('Sesión cerrada');
      return;
    }
    try {
      const signedUser = await googleSignIn();
      showToast(`Conectado como ${signedUser.displayName || signedUser.email}`);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.');
    }
  };

  // Live validation of the active schedule against current rules
  const violations = useMemo(
    () => validateSchedule(activeSchedule, brothers, chapels, rules, priests),
    [activeSchedule, brothers, chapels, rules, priests],
  );

  const litInfo = useMemo(
    () => getLiturgicalWeekInfo(activeSchedule.startDate),
    [activeSchedule.startDate],
  );

  const eucharisticCandidates = useMemo(
    () =>
      sortHumanistsForEucharisticHour(
        brothers.filter((b) => b.active && !b.preachedEucharisticHour),
      ),
    [brothers],
  );

  const handleChangeEucharisticHour = (index: 0 | 1, brotherName: string) => {
    const conflict = findAssignmentConflict(
      activeSchedule,
      { section: 'eucharisticHour', index },
      brotherName,
      rules,
      brothers,
      chapels,
      allowManualOverride,
    );
    if (conflict) {
      setSyncError(conflict);
      return;
    }
    setSyncError(null);
    setActiveSchedule((prev) => {
      const next: [string, string] = [
        prev.eucharisticHour?.[0] ?? '',
        prev.eucharisticHour?.[1] ?? '',
      ];
      next[index] = brotherName;
      return { ...prev, eucharisticHour: next };
    });
  };

  const handleChangeReader = (dayIndex: number, brotherName: string) => {
    const conflict = findAssignmentConflict(
      activeSchedule,
      { section: 'reader', dayIndex },
      brotherName,
      rules,
      brothers,
      chapels,
      allowManualOverride,
    );
    if (conflict) {
      setSyncError(conflict);
      return;
    }
    if (allowManualOverride && brotherName.trim()) {
      const strictConflict = findAssignmentConflict(
        activeSchedule,
        { section: 'reader', dayIndex },
        brotherName,
        rules,
        brothers,
        chapels,
        false,
      );
      if (strictConflict) {
        showToast('Asignación permitida por excepción manual.');
      }
    }
    setSyncError(null);
    setActiveSchedule((prev) => {
      const base = Array.from({ length: 8 }, (_, i) => prev.readers?.[i] ?? '');
      base[dayIndex] = brotherName;
      return { ...prev, readers: base };
    });
  };

  const handleChangeCrossBearer = (index: 0 | 1, brotherName: string) => {
    const conflict = findAssignmentConflict(
      activeSchedule,
      { section: 'crossBearer', index },
      brotherName,
      rules,
      brothers,
      chapels,
    );
    if (conflict) {
      setSyncError(conflict);
      return;
    }
    setSyncError(null);
    setActiveSchedule((prev) => {
      const next: [string, string] = [
        prev.crossBearer?.[0] ?? '',
        prev.crossBearer?.[1] ?? '',
      ];
      next[index] = brotherName;
      return { ...prev, crossBearer: next };
    });
  };

  const handleChangePrayersOfTheFaithful = (dayIndex: number, brotherName: string) => {
    const conflict = findAssignmentConflict(
      activeSchedule,
      { section: 'prayersOfTheFaithful', dayIndex },
      brotherName,
      rules,
      brothers,
      chapels,
      allowManualOverride,
    );
    if (conflict) {
      setSyncError(conflict);
      return;
    }
    if (allowManualOverride && brotherName.trim()) {
      const strictConflict = findAssignmentConflict(
        activeSchedule,
        { section: 'prayersOfTheFaithful', dayIndex },
        brotherName,
        rules,
        brothers,
        chapels,
        false,
      );
      if (strictConflict) {
        showToast('Asignación permitida por excepción manual.');
      }
    }
    setSyncError(null);
    setActiveSchedule((prev) => {
      const base =
        prev.prayersOfTheFaithful && prev.prayersOfTheFaithful.length === 7
          ? [...prev.prayersOfTheFaithful]
          : Array(7).fill('');
      base[dayIndex] = brotherName;
      return { ...prev, prayersOfTheFaithful: base };
    });
  };

  const eligibleHomilyPriests = useMemo(
    () =>
      [...priests.filter((p) => p.active && p.homilyEligible !== false)].sort((a, b) =>
        a.name.localeCompare(b.name, 'es'),
      ),
    [priests],
  );

  const handleAddHomily = (date: string, priestName: string) => {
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
    showToast(`${cleanPriest} asignado para homilía (${formatHomilyDateLabel(cleanDate)})`);
  };

  const handleRemoveHomily = (homilyId: string) => {
    setActiveSchedule((prev) => ({
      ...prev,
      homilies: (prev.homilies ?? []).filter((h) => h.id !== homilyId),
    }));
  };

  const handleChangeHomilyPriest = (homilyId: string, priestName: string) => {
    setActiveSchedule((prev) => ({
      ...prev,
      homilies: (prev.homilies ?? []).map((h) =>
        h.id === homilyId ? { ...h, priest: priestName } : h,
      ),
    }));
  };

  // Switch week date (snaps to Monday)
  const handleSelectDate = (isoDate: string, overrideWeekType?: WeekType) => {
    if (!isoDate) return;
    const monday = formatIsoDate(getMondayOfWeek(parseIsoDate(isoDate)));
    const nextType = overrideWeekType ?? activeSchedule.weekType;
    const found = overrideWeekType
      ? savedSchedules.find((s) => s.id === monday && s.weekType === overrideWeekType)
      : savedSchedules.find((s) => s.id === monday);
    if (found && !overrideWeekType) {
      setSeedOffset(0);
      setSyncError(null);
      setActiveSchedule(
        reconcileScheduleWithRoster(
          found,
          brothers,
          chapels,
          rules,
          priests,
          savedSchedules,
          { fillEmptyReaders: true, resolveContradictions: true },
        ),
      );
      return;
    }
    const effectiveHistory =
      activeSchedule.id === monday
        ? savedSchedules
        : [activeSchedule, ...savedSchedules.filter((s) => s.id !== activeSchedule.id)];
    const generated = generateWeeklySchedule({
      startDate: monday,
      weekType: nextType,
      brothers,
      chapels,
      rules,
      priests,
      history: effectiveHistory,
      seedOffset: 0,
      existingNotes: activeSchedule.notes,
    });
    setSeedOffset(0);
    setSyncError(null);
    setActiveSchedule(generated);
  };

  const handleStepWeek = (deltaWeeks: number) => {
    const mon = parseIsoDate(activeSchedule.startDate);
    const nextMon = formatIsoDate(addDays(mon, deltaWeeks * 7));
    handleSelectDate(nextMon);
  };

  const handleRegenerate = (nextType?: WeekType) => {
    const nextOffset = nextType ? seedOffset : seedOffset + 1;
    setSeedOffset(nextOffset);
    setSyncError(null);
    const regenerated = generateWeeklySchedule({
      startDate: activeSchedule.startDate,
      weekType: nextType ?? activeSchedule.weekType,
      brothers,
      chapels,
      rules,
      priests,
      history: savedSchedules,
      seedOffset: nextOffset,
      existingNotes: activeSchedule.notes,
      existingCrossBearer: activeSchedule.crossBearer,
      existingHomilies: activeSchedule.homilies,
      existingEucharisticHour: activeSchedule.eucharisticHour,
    });
    setActiveSchedule(regenerated);
  };

  const handleSaveSchedule = async () => {
    setIsSavingSchedule(true);
    setSyncError(null);
    const wasAlreadySaved = savedSchedules.some((s) => s.id === activeSchedule.id);
    const toSave: WeeklySchedule = {
      ...activeSchedule,
      updatedAtIso: new Date().toISOString(),
    };
    const nextSaved = [toSave, ...savedSchedules.filter((s) => s.id !== toSave.id)].sort((a, b) =>
      b.startDate.localeCompare(a.startDate),
    );
    setSavedSchedules(nextSaved);
    localStorage.setItem(LS_KEYS.schedules, JSON.stringify(nextSaved));
    setActiveSchedule(toSave);

    try {
      if (user) {
        await saveCloudSchedule(user.uid, toSave);
        showToast(
          wasAlreadySaved
            ? 'Semana actualizada en el historial y la nube'
            : 'Semana guardada en el historial y la nube',
        );
      } else {
        showToast(
          wasAlreadySaved
            ? 'Cambios guardados en el historial'
            : 'Semana guardada en el historial',
        );
      }
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Error al guardar en Firestore.');
    } finally {
      setIsSavingSchedule(false);
    }
  };

  const handleDeleteSavedSchedule = async (id: string) => {
    const nextSaved = savedSchedules.filter((s) => s.id !== id);
    setSavedSchedules(nextSaved);
    localStorage.setItem(LS_KEYS.schedules, JSON.stringify(nextSaved));
    showToast('Semana eliminada del historial');
    if (user) {
      try {
        await deleteCloudSchedule(user.uid, id);
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Error al eliminar en Firestore.');
      }
    }
  };

  // Config mutators with optional cloud persistence
  const persistConfig = async (
    type: 'roster' | 'rules' | 'chapels' | 'priests',
    items: Brother[] | LiturgicalRule[] | ChapelSlot[] | Priest[],
  ) => {
    if (!user) return;
    try {
      await saveCloudConfig(user.uid, type, items);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Error de sincronización.');
    }
  };

  const updateBrothers = (next: Brother[], nextRulesOverride?: LiturgicalRule[]) => {
    setBrothers(next);
    void persistConfig('roster', next);
    const effectiveRules = nextRulesOverride ?? rules;
    setActiveSchedule((prev) =>
      reconcileScheduleWithRoster(prev, next, chapels, effectiveRules, priests, savedSchedules),
    );
  };

  const handleToggleExcludeBrother = (id: string) => {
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
    setRules(next);
    void persistConfig('rules', next);
    setActiveSchedule((prev) =>
      reconcileScheduleWithRoster(prev, brothers, chapels, next, priests, savedSchedules),
    );
  };

  const updateChapels = (next: ChapelSlot[]) => {
    setChapels(next);
    void persistConfig('chapels', next);
  };

  const updatePriests = (next: Priest[]) => {
    setPriests(next);
    void persistConfig('priests', next);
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
      setIsUnlocked(true);
      return true;
    }
    return false;
  };

  const handleSacristyLogout = () => {
    try {
      sessionStorage.removeItem(SESSION_AUTH_KEY);
      localStorage.removeItem(LS_KEYS.rememberedDevice);
    } catch {
      // Ignore storage errors
    }
    setIsUnlocked(false);
  };

  const handleToggleFreeEntry = () => {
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
    setIsUnlocked(true);
    showToast(
      next
        ? 'Entrada libre activada en este navegador'
        : 'Contraseña de sacristía reactivada',
    );
  };

  if (!isUnlocked && !freeEntry) {
    return <LoginScreen onVerifyPassword={handleVerifyPassword} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="no-print bg-white border-b border-slate-200 px-6 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark only */}
          <button
            type="button"
            onClick={() => setActiveTab('calendar')}
            className="font-serif text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left"
          >
            Ordo Litúrgico
          </button>

          {/* Zone 2: 4 single-line nav links */}
          <nav className="flex items-center gap-6 text-sm font-medium overflow-x-auto">
            {(
              [
                { id: 'calendar', label: 'Calendario' },
                { id: 'lc_calendar', label: 'Calendario LC' },
                { id: 'readers', label: 'Readers' },
                { id: 'rules', label: 'Reglas' },
                { id: 'roster', label: 'Hermanos' },
                { id: 'priests', label: 'Padres' },
                { id: 'chapels', label: 'Capillas' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'border-indigo-700 text-indigo-800'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: 1 primary action */}
          {!freeEntry && (
            <div className="shrink-0">
              <button
                type="button"
                onClick={handleSacristyLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Salir
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Subtle feedback bar when toast or error exists */}
      {(syncNotice || syncError) && (
        <div className="no-print bg-white border-b border-slate-200 px-6 py-2">
          <div className="max-w-7xl mx-auto flex items-center justify-between text-xs">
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
              className="text-slate-400 hover:text-slate-600"
            >
              Cerrar
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 px-4 md:px-6 py-6 md:py-8">
        {activeTab === 'calendar' && (
          <div className="max-w-7xl mx-auto grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            {/* Left Rail: Week Controls, Validation, Saved Weeks */}
            <aside className="no-print xl:col-span-4 space-y-6">
              <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-5">
                <div className="space-y-1">
                  <h1 className="font-serif text-2xl font-bold text-slate-900">
                    Programación Semanal
                  </h1>
                  <p className="text-xs text-slate-500">
                    Connecticut (USCCB) · Lunes a domingo por la noche
                  </p>
                </div>

                {/* Week Picker */}
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Semana (lunes de inicio)
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Semana anterior"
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
                      aria-label="Semana siguiente"
                      onClick={() => handleStepWeek(1)}
                      className="p-2 border border-slate-200 rounded-md hover:bg-slate-50 text-slate-600"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Week Type Segmented Control */}
                <div className="space-y-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Modalidad de la semana (Altar Servers, Gifts y Readers)
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => handleRegenerate('novices')}
                      className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        activeSchedule.weekType === 'novices'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Semana de novicios
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRegenerate('humanists')}
                      className={`px-3 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        activeSchedule.weekType === 'humanists'
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Semana de humanistas
                    </button>
                  </div>
                </div>

                {/* Liturgical Season Info + Title Override */}
                <div className="space-y-2 pt-1 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>Tiempo litúrgico</span>
                    <span className="font-medium text-slate-900">{litInfo.liturgicalWeekEs}</span>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-slate-700">
                      Encabezado litúrgico de la hoja
                    </label>
                    <input
                      type="text"
                      value={activeSchedule.liturgicalWeekEn}
                      onChange={(e) =>
                        setActiveSchedule((prev) => ({
                          ...prev,
                          liturgicalWeekEn: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600 focus:bg-white"
                    />
                  </div>
                </div>

                {/* Primary Actions */}
                <div className="space-y-2 pt-1">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <button
                      type="button"
                      onClick={() => handleRegenerate()}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors whitespace-nowrap"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Generar nueva rotación
                    </button>
                    <button
                      type="button"
                      disabled={isSavingSchedule}
                      onClick={handleSaveSchedule}
                      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap disabled:opacity-60 ${
                        hasUnsavedChanges
                          ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                          : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                      }`}
                    >
                      <Save className="w-3.5 h-3.5" />
                      {isSavingSchedule
                        ? 'Guardando...'
                        : !savedCopyForActive
                          ? 'Guardar semana'
                          : hasUnsavedChanges
                            ? 'Guardar cambios'
                            : 'Guardada en historial'}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {!savedCopyForActive
                      ? 'Guarda esta semana para incluirla en el historial de rotación surtida.'
                      : hasUnsavedChanges
                        ? 'Hay cambios sin guardar respecto a la copia del historial.'
                        : `En historial (${savedSchedules.length} ${savedSchedules.length === 1 ? 'semana' : 'semanas'}) · La rotación se basa en estas semanas guardadas.`}
                  </p>
                </div>
              </div>

              {/* Congregation Monthly Calendar Weekly Guide */}
              <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <BookOpen className="w-4 h-4 text-indigo-700 shrink-0" />
                      <span>Guía Calendario LC (2026–2027)</span>
                    </div>
                    <p className="text-[11px] text-slate-500">
                      {litInfo.lcWeek.coveredInCalendar
                        ? litInfo.lcWeek.monthData?.liturgicalCycleNote || 'Calendario de congregación activo'
                        : 'Esta semana queda fuera del rango Dic 2026 – Nov 2027 del PDF.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('lc_calendar')}
                    className="text-xs font-medium text-indigo-700 hover:text-indigo-900 whitespace-nowrap shrink-0"
                  >
                    Ver mes
                  </button>
                </div>

                {litInfo.lcWeek.coveredInCalendar && (
                  <>
                    {litInfo.lcWeek.notableDays.length === 0 ? (
                      <p className="text-xs text-slate-600">
                        Semana ferial ordinaria sin solemnidades, feastdays ni rúbricas especiales LC registradas.
                      </p>
                    ) : (
                      <ul className="space-y-2 divide-y divide-slate-100">
                        {litInfo.lcWeek.notableDays.map((d) => {
                          const dayNum = d.dateIso.slice(8, 10);
                          return (
                            <li key={d.dateIso} className="pt-2 first:pt-0 text-xs space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <span className="font-semibold text-slate-900 leading-snug">
                                  {d.dayOfWeekEn} {dayNum}: {d.title}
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
                                    CM: Latín
                                  </span>
                                )}
                                {d.cmLatinOptional && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-amber-50 text-amber-800 border-amber-200">
                                    CM: Opcional Latín
                                  </span>
                                )}
                                {d.cmSolemnMass && !d.cmLatin && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-amber-50 text-amber-800 border-amber-200">
                                    CM: Solemne
                                  </span>
                                )}
                                {d.threeReadingsOrSequence && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-rose-50 text-rose-800 border-rose-200">
                                    3 Lecturas / Secuencia
                                  </span>
                                )}
                                {d.devotionalRenewalOfVows && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-emerald-50 text-emerald-800 border-emerald-200">
                                    Renovación votos
                                  </span>
                                )}
                                {d.consecrationAndAnthem && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-slate-100 text-slate-700 border-slate-200">
                                    Consagración e Himno
                                  </span>
                                )}
                                {d.litanyOfSacredHeart && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-slate-100 text-slate-700 border-slate-200">
                                    Letanías SC
                                  </span>
                                )}
                                {d.sacredHeartFirstFriday && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-slate-100 text-slate-700 border-slate-200">
                                    1er Viernes SC
                                  </span>
                                )}
                                {d.fastAndAbstinence && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-purple-50 text-purple-800 border-purple-200">
                                    Ayuno/Abstinencia
                                  </span>
                                )}
                                {d.noAbstinence && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-medium rounded border bg-slate-50 text-slate-600 border-slate-200">
                                    Sin abstinencia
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
                          <span>Directivas del tiempo litúrgico</span>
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
                        Abrir PDF
                      </a>
                      {litInfo.lcWeek.suggestedSheetNotes.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const summaryLine = `*LC Calendar: ${litInfo.lcWeek.suggestedSheetNotes.join(' ')}`;
                            setActiveSchedule((prev) => {
                              const current = prev.notes.trim();
                              if (current.includes(summaryLine)) return prev;
                              return {
                                ...prev,
                                notes: current ? `${current}\n${summaryLine}` : summaryLine,
                              };
                            });
                            showToast('Recordatorio del calendario LC añadido a Notes');
                          }}
                          className="px-2.5 py-1 text-[11px] font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded hover:bg-indigo-100 transition-colors"
                        >
                          Añadir aviso a Notes
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>

              {/* Rule Validation Summary */}
              <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Verificación de reglas
                  </h2>
                  {violations.length === 0 ? (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Todo conforme
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {violations.length} aviso(s)
                    </span>
                  )}
                </div>

                {violations.length === 0 ? (
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Todas las asignaciones cumplen las reglas activas: RCMC Chapel en blanco, VanDorpe y O'Connor con novicios, capillas restantes con humanistas elegibles, criterio de grupo/año/size y sin contradicciones entre Lector y Acólito (excepto Cross-Bearer y Prayers of the Faithful).
                  </p>
                ) : (
                  <ul className="space-y-2 divide-y divide-slate-100">
                    {violations.map((v) => (
                      <li key={v.id} className="pt-2 first:pt-0 text-xs space-y-0.5">
                        <span
                          className={`font-semibold ${
                            v.severity === 'error' ? 'text-rose-700' : 'text-amber-700'
                          }`}
                        >
                          {v.section}
                        </span>
                        <p className="text-slate-600">{v.message}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Eucharistic hour expandable selector box */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <button
                  type="button"
                  aria-expanded={eucharisticBoxOpen}
                  onClick={() => setEucharisticBoxOpen((v) => !v)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-sm font-semibold text-slate-900">Eucharistic hour</div>
                    <p className="text-xs text-slate-500">
                      Solo humanistas (H2 → H1 alfabético).
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-md shrink-0 whitespace-nowrap">
                    Elegir
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        eucharisticBoxOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>

                {eucharisticBoxOpen && (
                  <div className="px-5 pb-4 pt-2 border-t border-slate-100 space-y-3">
                    <div className="grid grid-cols-2 gap-1.5">
                      {litInfo.upcomingThursdays.map((thuLabel, idx) => {
                        const slotIdx = idx as 0 | 1;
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
                              {thuLabel}
                            </div>
                            <div className="text-xs font-medium text-slate-900 truncate">
                              {assigned || 'Sin asignar'}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="border border-slate-200 rounded-md max-h-60 overflow-y-auto divide-y divide-slate-100">
                      <button
                        type="button"
                        onClick={() => handleChangeEucharisticHour(eucharisticSlotIdx, '')}
                        className="w-full px-3 py-1.5 text-left text-xs text-slate-500 hover:bg-slate-50"
                      >
                        — Dejar en blanco —
                      </button>
                      {(['H2', 'H1'] as const).map((yr) => {
                        const groupList = eucharisticCandidates.filter((b) => b.year === yr);
                        if (groupList.length === 0) return null;
                        return (
                          <div key={yr}>
                            <div className="px-3 py-1 bg-slate-50 text-[11px] font-semibold text-slate-600">
                              {yr === 'H2' ? 'Segundo año (H2)' : 'Primer año (H1)'}
                            </div>
                            {groupList.map((b) => {
                              const currentAssigned =
                                activeSchedule.eucharisticHour?.[eucharisticSlotIdx] === b.name;
                              return (
                                <button
                                  key={b.id}
                                  type="button"
                                  onClick={() =>
                                    handleChangeEucharisticHour(eucharisticSlotIdx, b.name)
                                  }
                                  className={`w-full px-3 py-1.5 text-left text-xs transition-colors flex items-center justify-between ${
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
                          No hay humanistas pendientes en la lista.
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Homilies expandable Elegir box */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <button
                  type="button"
                  aria-expanded={homiliesBoxOpen}
                  onClick={() => setHomiliesBoxOpen((v) => !v)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="text-sm font-semibold text-slate-900">Homilies</div>
                    <p className="text-xs text-slate-500">
                      Solo padres (elegibles cuantas veces se quiera, con fecha).
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-indigo-800 bg-indigo-50 border border-indigo-200 rounded-md shrink-0 whitespace-nowrap">
                    Elegir
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        homiliesBoxOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>

                {homiliesBoxOpen && (
                  <div className="px-5 pb-4 pt-2 border-t border-slate-100 space-y-3">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-semibold text-slate-600">
                        Fecha de la homilía
                      </label>
                      <input
                        type="date"
                        value={homilyDraftDate || activeSchedule.startDate}
                        min={activeSchedule.startDate}
                        max={activeSchedule.endDate}
                        onChange={(e) => setHomilyDraftDate(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:border-indigo-600"
                      />
                    </div>

                    <div className="border border-slate-200 rounded-md max-h-52 overflow-y-auto divide-y divide-slate-100">
                      {eligibleHomilyPriests.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() =>
                            handleAddHomily(homilyDraftDate || activeSchedule.startDate, p.name)
                          }
                          className="w-full px-3 py-1.5 text-left text-xs text-slate-800 hover:bg-indigo-50/70 transition-colors flex items-center justify-between gap-2"
                        >
                          <span className="font-medium truncate">{p.name}</span>
                          <span className="text-[11px] text-indigo-700 font-medium shrink-0">
                            + Elegir
                          </span>
                        </button>
                      ))}
                      {eligibleHomilyPriests.length === 0 && (
                        <div className="px-3 py-3 text-xs text-slate-500 text-center">
                          No hay padres elegibles en Padres → Homily.
                        </div>
                      )}
                    </div>

                    {(activeSchedule.homilies ?? []).length > 0 && (
                      <div className="space-y-1 pt-1">
                        <div className="text-[11px] font-semibold text-slate-500">
                          Asignadas esta semana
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
                                    · {formatHomilyDateLabel(h.date)}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  aria-label={`Quitar homilía de ${h.priest}`}
                                  onClick={() => handleRemoveHomily(h.id)}
                                  className="text-slate-400 hover:text-rose-600 p-0.5 shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Sacristans Exclusions Quick Control */}
              <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <div className="space-y-0.5">
                  <h2 className="text-sm font-semibold text-slate-900">Sacristans</h2>
                  <p className="text-xs text-slate-500">
                    Si están excluidos no hacen ningún acto litúrgico, salvo habilitar «Leer».
                  </p>
                </div>
                <div className="divide-y divide-slate-100">
                  {brothers
                    .filter((b) =>
                      [
                        'hum-s2-luca-giacometti',
                        'hum-s1-mateo-gonzalez',
                        'hum-s1-diego-arriaga',
                        'hum-s3-marceli-cempla',
                      ].includes(b.id),
                    )
                    .map((b) => {
                      const readable = canBrotherRead(b);
                      return (
                        <div key={b.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-slate-800 truncate">{b.name}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleCanReadBrother(b.id)}
                              className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors whitespace-nowrap ${
                                readable
                                  ? 'bg-indigo-50 border-indigo-200 text-indigo-800 hover:bg-indigo-100'
                                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                              }`}
                            >
                              {readable ? 'Leer' : 'No leer'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleExcludeBrother(b.id)}
                              className={`px-2.5 py-1 rounded border text-xs font-medium transition-colors whitespace-nowrap ${
                                b.excludeFromAcolyte
                                  ? 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                  : 'bg-indigo-700 border-indigo-700 text-white hover:bg-indigo-800'
                              }`}
                            >
                              {b.excludeFromAcolyte ? 'Excluido' : 'Permitido'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Organists Exclusions Quick Control */}
              <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
                <div className="space-y-0.5">
                  <h2 className="text-sm font-semibold text-slate-900">Organists</h2>
                  <p className="text-xs text-slate-500">
                    Si están excluidos no hacen ningún acto litúrgico, salvo habilitar «Leer».
                  </p>
                </div>
                <div className="divide-y divide-slate-100">
                  {brothers
                    .filter((b) =>
                      [
                        'nov-h1-julian-coronado',
                        'hum-s2-julian-herrera',
                        'hum-s2-paul-seo',
                        'hum-s15-andre-martins',
                        'hum-s3-erick-meier',
                        'nov-h2-elijah-kehn',
                        'nov-h1-nicholas-reddy',
                      ].includes(b.id),
                    )
                    .map((b) => {
                      const readable = canBrotherRead(b);
                      return (
                        <div key={b.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <div className="font-medium text-slate-800 truncate">{b.name}</div>
                            <div className="text-[11px] text-slate-400">
                              {b.group === 'novice' ? 'Novicio' : 'Humanista'} · {b.year}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleToggleCanReadBrother(b.id)}
                              className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors whitespace-nowrap ${
                                readable
                                  ? 'bg-indigo-50 border-indigo-200 text-indigo-800 hover:bg-indigo-100'
                                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                              }`}
                            >
                              {readable ? 'Leer' : 'No leer'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleExcludeBrother(b.id)}
                              className={`px-2.5 py-1 rounded border text-xs font-medium transition-colors whitespace-nowrap ${
                                b.excludeFromAcolyte
                                  ? 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                  : 'bg-indigo-700 border-indigo-700 text-white hover:bg-indigo-800'
                              }`}
                            >
                              {b.excludeFromAcolyte ? 'Excluido' : 'Permitido'}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Saved Weeks History */}
              <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Historial de semanas ({savedSchedules.length})
                  </h2>
                  <span className="text-xs text-slate-500">Base para rotar</span>
                </div>
                {savedSchedules.length === 0 ? (
                  <div className="px-5 py-4 text-xs text-slate-500">
                    No hay semanas guardadas. Usa «Guardar semana» para empezar el historial de rotación.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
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
                              setActiveSchedule(
                                reconcileScheduleWithRoster(
                                  s,
                                  brothers,
                                  chapels,
                                  rules,
                                  priests,
                                  savedSchedules,
                                  { fillEmptyReaders: true, resolveContradictions: true },
                                ),
                              );
                            }}
                            className="text-left flex-1 min-w-0 space-y-0.5"
                          >
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="font-medium text-slate-900 truncate">
                                {s.liturgicalWeekEs || s.liturgicalWeekEn}
                              </span>
                              {isCurrent && (
                                <span className="text-[10px] font-semibold text-indigo-700 shrink-0">
                                  · En pantalla
                                </span>
                              )}
                            </div>
                            <div className="text-slate-500 tabular-nums">
                              {s.startDate} · {s.weekType === 'novices' ? 'Novicios' : 'Humanistas'}
                            </div>
                            {(altarSummary || giftsSummary) && (
                              <div className="text-[11px] text-slate-500 truncate">
                                {altarSummary ? `Altar: ${altarSummary}` : ''}
                                {altarSummary && giftsSummary ? ' · ' : ''}
                                {giftsSummary ? `Gifts: ${giftsSummary}` : ''}
                              </div>
                            )}
                          </button>
                          <button
                            type="button"
                            aria-label={`Eliminar semana ${s.startDate}`}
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
                <div className="px-5 py-2.5 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">
                    {user ? `Nube: ${user.displayName?.split(' ')[0] || 'Google'}` : 'Guardado local'}
                  </span>
                  <button
                    type="button"
                    disabled={authLoading}
                    onClick={handleAuthAction}
                    className="text-[11px] font-medium text-indigo-700 hover:text-indigo-900 whitespace-nowrap"
                  >
                    {user ? 'Desconectar Google' : 'Sincronizar con Google'}
                  </button>
                </div>
              </div>
            </aside>

            {/* Main Viewport: Exact Spreadsheet Sheet */}
            <div className="xl:col-span-8">
              <ScheduleSheet
                schedule={activeSchedule}
                brothers={brothers}
                chapels={chapels}
                priests={priests}
                rules={rules}
                allowManualOverride={allowManualOverride}
                onToggleManualOverride={() => setAllowManualOverride((v) => !v)}
                onChangeAcolyte={(slotId, acolyteName) => {
                  const conflict = findAssignmentConflict(
                    activeSchedule,
                    { section: 'acolyte', slotId },
                    acolyteName,
                    rules,
                    brothers,
                    chapels,
                    allowManualOverride,
                  );
                  if (conflict) {
                    setSyncError(conflict);
                    return;
                  }
                  if (allowManualOverride && acolyteName.trim()) {
                    const strictConflict = findAssignmentConflict(
                      activeSchedule,
                      { section: 'acolyte', slotId },
                      acolyteName,
                      rules,
                      brothers,
                      chapels,
                      false,
                    );
                    if (strictConflict) {
                      showToast('Asignación permitida por excepción manual.');
                    }
                  }
                  setSyncError(null);
                  setActiveSchedule((prev) => ({
                    ...prev,
                    massSchedule: prev.massSchedule.map((r) =>
                      r.slotId === slotId ? { ...r, acolyte: acolyteName } : r,
                    ),
                  }));
                }}
                onChangeMassPriest={(slotId, priestName) => {
                  const slot = chapels.find((c) => c.id === slotId);
                  const cleanPriest = priestName.trim();
                  const isOpen = !cleanPriest || cleanPriest.toLowerCase() === 'open';
                  if (slot?.isMainChapel && isOpen) {
                    setSyncError('Main Chapel siempre debe tener un padre celebrante asignado.');
                    return;
                  }
                  setSyncError(null);

                  const norm = (s: string) =>
                    s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
                  const selectedPriestObj = priests.find((p) => norm(p.name) === norm(cleanPriest));
                  const priestNoAcolyte =
                    !slot?.isMainChapel &&
                    selectedPriestObj?.active &&
                    selectedPriestObj?.needsAcolyte === false;

                  const effectiveSlot: ChapelSlot = slot
                    ? {
                        ...slot,
                        priest: isOpen ? 'Open' : cleanPriest,
                        needsAcolyte: slot.isMainChapel
                          ? true
                          : !isOpen &&
                            (slot.priest.trim().toLowerCase() === 'open' ? true : slot.needsAcolyte),
                      }
                    : {
                        id: slotId,
                        place: '',
                        time: '',
                        priest: isOpen ? 'Open' : cleanPriest,
                        isOratory: true,
                        needsAcolyte: !isOpen,
                      };
                  const policy = resolveSlotPolicy(effectiveSlot, rules);
                  const excluded = getExcludedNames(brothers, rules);

                  setActiveSchedule((prev) => ({
                    ...prev,
                    massSchedule: prev.massSchedule.map((r) => {
                      if (r.slotId !== slotId) return r;
                      if (policy.leaveBlank || priestNoAcolyte) {
                        return { ...r, priest: isOpen ? 'Open' : cleanPriest, acolyte: '' };
                      }
                      if (policy.pinnedBrother) {
                        const pinConflict = findAssignmentConflict(
                          prev,
                          { section: 'acolyte', slotId },
                          policy.pinnedBrother,
                          rules,
                          brothers,
                          chapels,
                          allowManualOverride,
                        );
                        if (!pinConflict) {
                          return { ...r, priest: cleanPriest, acolyte: policy.pinnedBrother };
                        }
                      }
                      const curBro = brothers.find((b) => b.name === r.acolyte);
                      const curValid =
                        Boolean(r.acolyte.trim()) &&
                        Boolean(curBro?.active) &&
                        !excluded.has(r.acolyte) &&
                        (!policy.requiredGroup || curBro?.group === policy.requiredGroup);
                      if (curValid) {
                        return { ...r, priest: cleanPriest };
                      }
                      const replacement = brothers.find(
                        (b) =>
                          b.active &&
                          (!policy.requiredGroup || b.group === policy.requiredGroup) &&
                          !excluded.has(b.name) &&
                          !findAssignmentConflict(
                            prev,
                            { section: 'acolyte', slotId },
                            b.name,
                            rules,
                            brothers,
                            chapels,
                          ),
                      );
                      return {
                        ...r,
                        priest: cleanPriest,
                        acolyte: replacement?.name ?? '',
                      };
                    }),
                  }));
                }}
                onChangeAltarServer={(field, brotherName) => {
                  const conflict = findAssignmentConflict(
                    activeSchedule,
                    { section: 'altarServer', field },
                    brotherName,
                    rules,
                    brothers,
                    chapels,
                    allowManualOverride,
                  );
                  if (conflict) {
                    setSyncError(conflict);
                    return;
                  }
                  if (allowManualOverride && brotherName.trim()) {
                    const strictConflict = findAssignmentConflict(
                      activeSchedule,
                      { section: 'altarServer', field },
                      brotherName,
                      rules,
                      brothers,
                      chapels,
                      false,
                    );
                    if (strictConflict) {
                      showToast('Asignación permitida por excepción manual.');
                    }
                  }
                  setSyncError(null);
                  setActiveSchedule((prev) => ({
                    ...prev,
                    altarServers: { ...prev.altarServers, [field]: brotherName },
                  }));
                }}
                onChangeGift={(index, brotherName) => {
                  const conflict = findAssignmentConflict(
                    activeSchedule,
                    { section: 'gifts', index },
                    brotherName,
                    rules,
                    brothers,
                    chapels,
                    allowManualOverride,
                  );
                  if (conflict) {
                    setSyncError(conflict);
                    return;
                  }
                  if (allowManualOverride && brotherName.trim()) {
                    const strictConflict = findAssignmentConflict(
                      activeSchedule,
                      { section: 'gifts', index },
                      brotherName,
                      rules,
                      brothers,
                      chapels,
                      false,
                    );
                    if (strictConflict) {
                      showToast('Asignación permitida por excepción manual.');
                    }
                  }
                  setSyncError(null);
                  setActiveSchedule((prev) => {
                    const nextGifts: [string, string] = [...prev.gifts] as [string, string];
                    nextGifts[index] = brotherName;
                    return { ...prev, gifts: nextGifts };
                  });
                }}
                onChangeHomilyPriest={handleChangeHomilyPriest}
                onChangeReader={handleChangeReader}
                onChangeCrossBearer={handleChangeCrossBearer}
                onChangePrayersOfTheFaithful={handleChangePrayersOfTheFaithful}
                onChangeEucharisticHour={handleChangeEucharisticHour}
                onChangeNotes={(notes) => {
                  setActiveSchedule((prev) => ({ ...prev, notes }));
                }}
              />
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
          />
        )}

        {activeTab === 'rules' && (
          <RulesView
            rules={rules}
            brothers={brothers}
            chapels={chapels}
            freeEntryEnabled={freeEntry}
            onToggleFreeEntry={handleToggleFreeEntry}
            onToggleRule={(id) => {
              const next = rules.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r));
              updateRules(next);
            }}
            onAddRule={(rule) => {
              const next = [...rules, rule];
              updateRules(next);
              showToast('Nueva regla incorporada');
            }}
            onDeleteRule={(id) => {
              const next = rules.filter((r) => r.id !== id);
              updateRules(next);
            }}
            onResetRules={() => {
              updateRules(OFFICIAL_RULES);
              showToast('Reglas oficiales restauradas');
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
                showToast(`${brotherName} elegido para ${litInfo.upcomingThursdays[idx]}`);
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
              showToast(`${b.name} añadido a la lista`);
            }}
            onDeleteBrother={(id) => {
              const next = brothers.filter((b) => b.id !== id);
              updateBrothers(next);
            }}
            onResetRoster={() => {
              updateBrothers(OFFICIAL_BROTHERS);
              showToast('Listas oficiales restauradas');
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
            homilies={activeSchedule.homilies ?? []}
            weekStartDate={activeSchedule.startDate}
            weekEndDate={activeSchedule.endDate}
            onToggleActive={(id) => {
              const next = priests.map((p) => (p.id === id ? { ...p, active: !p.active } : p));
              updatePriests(next);
            }}
            onToggleNeedsAcolyte={(id) => {
              const next = priests.map((p) =>
                p.id === id ? { ...p, needsAcolyte: p.needsAcolyte === false } : p,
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
              showToast(`${p.name} añadido a la lista`);
            }}
            onDeletePriest={(id) => {
              const next = priests.filter((p) => p.id !== id);
              updatePriests(next);
            }}
            onResetPriests={() => {
              updatePriests(OFFICIAL_PRIESTS);
              showToast('Lista oficial de padres restaurada');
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
                  return { ...c, ...patch, priest: nextPriest, needsAcolyte: true };
                }
                return { ...c, ...patch };
              });
              updateChapels(next);
            }}
            onResetChapels={() => {
              updateChapels(OFFICIAL_CHAPEL_SLOTS);
              showToast('Capillas restauradas a plantilla base');
            }}
          />
        )}
      </main>
    </div>
  );
}
