import { DEFAULT_TEMPLATE_NOTES } from '../data/officialData';
import {
  AssignmentTarget,
  Brother,
  BrotherGroup,
  ChapelSlot,
  HomilyAssignment,
  LiturgicalRule,
  MassAssignmentRow,
  Priest,
  PriestCohortMode,
  RuleViolation,
  ServiceAdjustment,
  WeekType,
  WeeklySchedule,
} from '../types/liturgy';
import { addDays, formatIsoDate, getLiturgicalWeekInfo, getMondayOfWeek, parseIsoDate } from './liturgicalCalendar';
import { resolveCanonicalBrotherName } from './serviceStats';

function hashStr(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function pairKey(a: string, b: string): string {
  return a < b ? `${a}||${b}` : `${b}||${a}`;
}

interface RotationHistoryStats {
  usageScores: Map<string, number>;
  allTimeUsageCounts: Map<string, number>;
  allTimePriestCounts: Map<string, number>;
  lastWeekServed: Set<string>;
  lastWeekRead: Set<string>;
  lastSameTypeAltarOrGifts: Set<string>;
  lastChapelByBrother: Map<string, string>;
  lastPriestByBrother: Map<string, string>;
  pairCoOccurrence: Map<string, number>;
  chapelHistory: Map<string, number>;
  priestHistory: Map<string, number>;
  subRoleHistory: Map<string, number>;
  readerUsage: Map<string, number>;
  readerDayHistory: Map<string, number>;
  crossBearerUsage: Map<string, number>;
  lastHumanistAltarSize: number | null;
}

function analyzeRotationHistory(
  history: WeeklySchedule[],
  currentMonIso: string,
  targetWeekType: WeekType,
  brothersByName: Map<string, Brother>,
  serviceAdjustments: ServiceAdjustment[] = [],
): RotationHistoryStats {
  const usageScores = new Map<string, number>();
  const allTimeUsageCounts = new Map<string, number>();
  const allTimePriestCounts = new Map<string, number>();
  const lastWeekServed = new Set<string>();
  const lastWeekRead = new Set<string>();
  const lastSameTypeAltarOrGifts = new Set<string>();
  const lastChapelByBrother = new Map<string, string>();
  const lastPriestByBrother = new Map<string, string>();
  const pairCoOccurrence = new Map<string, number>();
  const chapelHistory = new Map<string, number>();
  const priestHistory = new Map<string, number>();
  const subRoleHistory = new Map<string, number>();
  const readerUsage = new Map<string, number>();
  const readerDayHistory = new Map<string, number>();
  const crossBearerUsage = new Map<string, number>();
  let lastHumanistAltarSize: number | null = null;
  let capturedSameTypeAltarOrGifts = false;

  const brothersList = Array.from(brothersByName.values());
  const resolveName = (raw: string): string => {
    const clean = raw.trim();
    if (!clean) return '';
    return resolveCanonicalBrotherName(clean, brothersList) ?? clean;
  };

  const sorted = [...history]
    .filter((s) => s.id !== currentMonIso)
    .sort((a, b) => {
      // Prioritize weeks strictly before currentMonIso, most recent first
      const aPrior = a.startDate < currentMonIso ? 0 : 1;
      const bPrior = b.startDate < currentMonIso ? 0 : 1;
      if (aPrior !== bPrior) return aPrior - bPrior;
      return b.startDate.localeCompare(a.startDate);
    });

  const addScore = (map: Map<string, number>, key: string, delta: number) => {
    map.set(key, (map.get(key) ?? 0) + delta);
  };

  const addPairs = (names: string[], delta: number) => {
    const clean = Array.from(new Set(names.map((n) => n.trim()).filter(Boolean)));
    for (let i = 0; i < clean.length; i++) {
      for (let j = i + 1; j < clean.length; j++) {
        addScore(pairCoOccurrence, pairKey(clean[i], clean[j]), delta);
      }
    }
  };

  // Track ALL weeks for all-time usage & priest counts so nobody is ever forgotten or over-picked
  sorted.forEach((sched, idx) => {
    const isRecent = idx < 8;
    const weight = isRecent ? Math.max(1, 7 - idx) : 0;
    const chapelAcolytes: string[] = [];

    for (const row of sched.massSchedule) {
      const ac = resolveName(row.acolyte ?? '');
      if (!ac) continue;
      chapelAcolytes.push(ac);
      addScore(allTimeUsageCounts, ac, 1);
      const normPriest = normalizeText(row.priest ?? '');
      if (normPriest && normPriest !== 'open') {
        addScore(allTimePriestCounts, `${ac}::${normPriest}`, 1);
        if (idx === 0) lastPriestByBrother.set(ac, normPriest);
      }
      if (idx === 0) {
        lastWeekServed.add(ac);
        lastChapelByBrother.set(ac, row.slotId);
      }
      if (isRecent) {
        addScore(usageScores, ac, weight * 1.15);
        addScore(chapelHistory, `${ac}::${row.slotId}`, weight * 5.5);
        if (normPriest && normPriest !== 'open') {
          addScore(priestHistory, `${ac}::${normPriest}`, weight * 7);
        }
        addScore(subRoleHistory, `${ac}::chapel`, weight * 2.5);
      }
    }

    const altarList = [
      resolveName(sched.altarServers.server1 ?? ''),
      resolveName(sched.altarServers.server2 ?? ''),
      resolveName(sched.altarServers.thurifer ?? ''),
    ].filter(Boolean);

    altarList.forEach((name, aIdx) => {
      addScore(allTimeUsageCounts, name, 1);
      if (idx === 0) lastWeekServed.add(name);
      if (isRecent) {
        addScore(usageScores, name, weight * 1.15);
        addScore(subRoleHistory, `${name}::altar`, weight * 2.5);
        if (aIdx === 2) {
          addScore(subRoleHistory, `${name}::thurifer`, weight * 3);
        }
      }
    });

    if (lastHumanistAltarSize === null && sched.weekType === 'humanists' && altarList.length > 0) {
      const firstBro = brothersByName.get(altarList[0]);
      if (firstBro?.size !== null && firstBro?.size !== undefined) {
        lastHumanistAltarSize = firstBro.size;
      }
    }

    const giftsList = (sched.gifts ?? []).map((g) => resolveName(g)).filter(Boolean);
    for (const name of giftsList) {
      addScore(allTimeUsageCounts, name, 1);
      if (idx === 0) lastWeekServed.add(name);
      if (isRecent) {
        addScore(usageScores, name, weight * 1.0);
        addScore(subRoleHistory, `${name}::gifts`, weight * 2.5);
      }
    }

    if (isRecent && !capturedSameTypeAltarOrGifts && sched.weekType === targetWeekType) {
      for (const name of [...altarList, ...giftsList]) {
        lastSameTypeAltarOrGifts.add(name);
      }
      capturedSameTypeAltarOrGifts = true;
    }

    // Account for Readers, Prayers & Cross-Bearer in fairness + day rotation
    (sched.readers ?? []).forEach((rName, rIdx) => {
      const clean = resolveName(rName ?? '');
      if (!clean) return;
      addScore(allTimeUsageCounts, clean, 1);
      if (idx === 0) lastWeekRead.add(clean);
      if (isRecent) {
        addScore(usageScores, clean, weight * 0.75);
        addScore(readerUsage, clean, weight * 1.4);
        addScore(readerDayHistory, `${clean}::${rIdx}`, weight * 4.0);
      }
    });

    for (const rName of [...(sched.prayersOfTheFaithful ?? []), ...(sched.crossBearer ?? [])]) {
      const clean = resolveName(rName ?? '');
      if (clean && isRecent) addScore(usageScores, clean, weight * 0.35);
    }

    for (const cbName of sched.crossBearer ?? []) {
      const clean = resolveName(cbName ?? '');
      if (clean && isRecent) addScore(crossBearerUsage, clean, weight * 1.6);
    }

    if (isRecent) {
      // Heavy pair co-occurrence penalties to prevent recurring cliques / "bloques de servicio"
      addPairs(altarList, weight * 8);
      addPairs(giftsList, weight * 8);
      addPairs(chapelAcolytes, weight * 2.5);
      addPairs([...chapelAcolytes, ...altarList, ...giftsList], weight * 1.2);
      addPairs((sched.readers ?? []).map((r) => resolveName(r)).filter(Boolean), weight * 3.5);
    }
  });

  // Apply manual swap/missed-service adjustments into all-time counts and priest counts
  for (const adj of serviceAdjustments) {
    if (adj.scheduleId && adj.scheduleId === currentMonIso) continue;
    const resolved = resolveName(adj.brotherName);
    if (!resolved) continue;
    addScore(allTimeUsageCounts, resolved, adj.delta);
    addScore(usageScores, resolved, adj.delta * 2);
    if (adj.category === 'massAcolyte' && adj.priestName) {
      const normPriest = normalizeText(adj.priestName);
      if (normPriest && normPriest !== 'open') {
        addScore(allTimePriestCounts, `${resolved}::${normPriest}`, adj.delta);
        addScore(priestHistory, `${resolved}::${normPriest}`, adj.delta * 7);
      }
    }
  }

  for (const [k, v] of allTimeUsageCounts.entries()) {
    if (v < 0) allTimeUsageCounts.set(k, 0);
  }
  for (const [k, v] of allTimePriestCounts.entries()) {
    if (v < 0) allTimePriestCounts.set(k, 0);
  }

  return {
    usageScores,
    allTimeUsageCounts,
    allTimePriestCounts,
    lastWeekServed,
    lastWeekRead,
    lastSameTypeAltarOrGifts,
    lastChapelByBrother,
    lastPriestByBrother,
    pairCoOccurrence,
    chapelHistory,
    priestHistory,
    subRoleHistory,
    readerUsage,
    readerDayHistory,
    crossBearerUsage,
    lastHumanistAltarSize,
  };
}

export function canBrotherRead(b: Brother): boolean {
  if (b.canRead !== undefined) return b.canRead;
  if (b.excludeFromAcolyte) return false;
  if (b.group === 'novice' && b.year === 'H1') return false;
  return true;
}

export const READER_DAY_LABELS = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo (1º)',
  'Domingo (2º *)',
];

export const READER_DAY_LANGUAGES: Array<'latin' | 'es' | 'en'> = [
  'latin', // Lunes
  'es',    // Martes
  'en',    // Miércoles
  'en',    // Jueves
  'latin', // Viernes
  'en',    // Sábado
  'en',    // Domingo 1º
  'en',    // Domingo 2º (*)
];

export function checkBrotherReaderEligibility(
  b: Brother,
  dayIndex: number,
  weekType: WeekType,
  rules: LiturgicalRule[],
  allBrothers: Brother[],
  options: { allowNoviceFallback?: boolean } = {},
): string | null {
  if (!b.active) {
    return `No permitido: ${b.name} está marcado como Ausente.`;
  }

  const expectedGroup: BrotherGroup = weekType === 'novices' ? 'novice' : 'humanist';
  if (b.group !== expectedGroup) {
    const weekLabel = weekType === 'novices' ? 'novicios' : 'humanistas';
    const broLabel = b.group === 'novice' ? 'novicio' : 'humanista';
    return `No permitido: en semana de ${weekLabel} solo leen ${weekLabel} (${b.name} es ${broLabel}).`;
  }

  const excludedNames = getExcludedNames(allBrothers, rules);
  const isExcluded = excludedNames.has(b.name);
  if (isExcluded && !b.canRead) {
    return `No permitido: ${b.name} está excluido y no puede hacer ningún acto litúrgico.`;
  }

  const lang = READER_DAY_LANGUAGES[dayIndex] ?? 'en';

  if (expectedGroup === 'humanist') {
    if (!canBrotherRead(b)) {
      return `No permitido: ${b.name} está desactivado para leer${b.excludeFromAcolyte ? ' (excluido)' : ''}.`;
    }
    if (lang === 'es' && b.canReadEs === false) {
      return `No permitido: ${b.name} está desactivado para leer en español (martes).`;
    }
    if (lang === 'en' && b.canReadEn === false) {
      return `No permitido: ${b.name} está desactivado para leer en inglés.`;
    }
  } else {
    // Novices week: Tuesday (Spanish) is strictly H2 only; Mon/Fri (Latin) nobody is excluded; Wed/Thu/Sat/Sun (English) uses English-enabled novices or falls back cleanly when none are marked yet.
    const novicesTuesdayRule =
      rules.find((r) => r.id === 'rule-novices-tuesday-only')?.enabled ?? true;
    if (dayIndex === 1) {
      if (novicesTuesdayRule && b.year !== 'H2') {
        return `No permitido: de los novicios, por el momento solo leen los de segundo año (H2) los martes (${b.name} es H1).`;
      }
      if (!canBrotherRead(b)) {
        return `No permitido: ${b.name} está desactivado para leer.`;
      }
      if (b.canReadEs === false) {
        return `No permitido: ${b.name} está desactivado para leer en español (martes).`;
      }
    } else if (lang === 'latin') {
      if (!options.allowNoviceFallback && !canBrotherRead(b)) {
        return `No permitido: ${b.name} está desactivado para leer.`;
      }
    } else {
      const hasEnNovices = allBrothers.some(
        (x) =>
          x.active &&
          x.group === 'novice' &&
          (!excludedNames.has(x.name) || Boolean(x.canRead)) &&
          canBrotherRead(x) &&
          x.canReadEn !== false,
      );
      if (hasEnNovices) {
        if (!options.allowNoviceFallback && !canBrotherRead(b)) {
          return `No permitido: ${b.name} está desactivado para leer.`;
        }
        if (b.canReadEn === false) {
          return `No permitido: ${b.name} está desactivado para leer en inglés.`;
        }
      } else if (!options.allowNoviceFallback && !canBrotherRead(b)) {
        return `No permitido: ${b.name} está desactivado para leer.`;
      }
    }
  }

  if (dayIndex === 7) {
    const hasAnySingersInGroup = allBrothers.some(
      (x) =>
        x.active &&
        x.group === expectedGroup &&
        (!excludedNames.has(x.name) || Boolean(x.canRead)) &&
        (expectedGroup === 'novice'
          ? Boolean(x.canSing) && (canBrotherRead(x) || Boolean(options.allowNoviceFallback))
          : canBrotherRead(x) && Boolean(x.canSing)),
    );
    if (hasAnySingersInGroup && !b.canSing) {
      return `No permitido: el segundo lector del domingo (*) debe tener marcado "Aleluya on Sundays" (en Readers).`;
    }
  }

  return null;
}

export function checkBrotherNextWeekReaderEligibility(
  b: Brother,
  dayIndex: number,
  weekType: WeekType,
  rules: LiturgicalRule[],
  allBrothers: Brother[],
  options: { allowNoviceFallback?: boolean } = {},
): string | null {
  if (!b.active) {
    return `No permitido: ${b.name} está marcado como Ausente.`;
  }
  const excludedNames = getExcludedNames(allBrothers, rules);
  if (excludedNames.has(b.name) && !b.canRead) {
    return `No permitido: ${b.name} está excluido y no puede hacer ningún acto litúrgico.`;
  }

  const nextWeekGroup: BrotherGroup = weekType === 'novices' ? 'humanist' : 'novice';
  if (b.group !== nextWeekGroup) {
    const curLabel = weekType === 'novices' ? 'novicios' : 'humanistas';
    const nextLabel = nextWeekGroup === 'humanist' ? 'humanistas' : 'novicios';
    return `No permitido: en semana de ${curLabel}, la segunda parte de lectores debe ser de ${nextLabel} (${b.name} es ${b.group === 'novice' ? 'novicio' : 'humanista'}).`;
  }

  const lang = READER_DAY_LANGUAGES[dayIndex] ?? 'en';
  if (nextWeekGroup === 'humanist') {
    if (!canBrotherRead(b)) {
      return `No permitido: ${b.name} está desactivado para leer.`;
    }
    if (lang === 'es' && b.canReadEs === false) {
      return `No permitido: ${b.name} está desactivado para leer en español (martes).`;
    }
    if (lang === 'en' && b.canReadEn === false) {
      return `No permitido: ${b.name} está desactivado para leer en inglés.`;
    }
    return null;
  }

  // Next week = novices (in humanists week)
  const novicesTuesdayRule =
    rules.find((r) => r.id === 'rule-novices-tuesday-only')?.enabled ?? true;
  if (dayIndex === 1) {
    if (novicesTuesdayRule && b.year !== 'H2') {
      return `No permitido: de los novicios, por el momento solo leen los de segundo año (H2) los martes (${b.name} es H1).`;
    }
    if (!canBrotherRead(b)) {
      return `No permitido: ${b.name} está desactivado para leer.`;
    }
    if (b.canReadEs === false) {
      return `No permitido: ${b.name} está desactivado para leer en español (martes).`;
    }
    return null;
  }
  if (lang === 'latin') {
    if (!options.allowNoviceFallback && !canBrotherRead(b)) {
      return `No permitido: ${b.name} está desactivado para leer.`;
    }
    return null;
  }
  const hasEnNovices = allBrothers.some(
    (x) =>
      x.active &&
      x.group === 'novice' &&
      (!excludedNames.has(x.name) || Boolean(x.canRead)) &&
      canBrotherRead(x) &&
      x.canReadEn !== false,
  );
  if (hasEnNovices) {
    if (!options.allowNoviceFallback && !canBrotherRead(b)) {
      return `No permitido: ${b.name} está desactivado para leer.`;
    }
    if (b.canReadEn === false) {
      return `No permitido: ${b.name} está desactivado para leer en inglés.`;
    }
  } else if (!options.allowNoviceFallback && !canBrotherRead(b)) {
    return `No permitido: ${b.name} está desactivado para leer.`;
  }

  if (dayIndex === 7) {
    const hasAnySingersInGroup = allBrothers.some(
      (x) =>
        x.active &&
        x.group === nextWeekGroup &&
        (!excludedNames.has(x.name) || Boolean(x.canRead)) &&
        (nextWeekGroup === 'novice'
          ? Boolean(x.canSing) && (canBrotherRead(x) || Boolean(options.allowNoviceFallback))
          : canBrotherRead(x) && Boolean(x.canSing)),
    );
    if (hasAnySingersInGroup && !b.canSing) {
      return `No permitido: el segundo lector del domingo (*) de la segunda parte debe tener marcado "Aleluya on Sundays" (en Readers).`;
    }
  }
  return null;
}

export function getExcludedNames(brothers: Brother[], rules: LiturgicalRule[]): Set<string> {
  const excluded = new Set<string>();
  const builtInExclEnabled = rules.find((r) => r.id === 'rule-acolyte-exclusions')?.enabled ?? true;

  if (builtInExclEnabled) {
    for (const b of brothers) {
      if (b.excludeFromAcolyte) {
        excluded.add(b.name);
      }
    }
  }

  for (const r of rules) {
    if (r.enabled && r.category === 'acolyte_exclusion' && r.targetBrotherName) {
      excluded.add(r.targetBrotherName);
    }
  }

  return excluded;
}

export function getSlotAcolytePolicy(slot: Pick<ChapelSlot, 'needsAcolyte' | 'acolytePolicy'>): 'always' | 'assign' | 'none' {
  if (slot.acolytePolicy === 'always' || slot.acolytePolicy === 'assign' || slot.acolytePolicy === 'none') {
    return slot.acolytePolicy;
  }
  return slot.needsAcolyte ? 'assign' : 'none';
}

export function getPriestAcolytePolicy(priest?: Pick<Priest, 'needsAcolyte' | 'acolytePolicy'>): 'always' | 'assign' | 'none' {
  if (!priest) return 'assign';
  if (priest.acolytePolicy === 'always' || priest.acolytePolicy === 'assign' || priest.acolytePolicy === 'none') {
    return priest.acolytePolicy;
  }
  return priest.needsAcolyte === false ? 'none' : 'assign';
}

export function resolveEffectiveSlotNeedsAcolyte(
  slot: ChapelSlot,
  rowPriest: string,
  priestObj?: Priest,
): boolean {
  const rowPriestLower = rowPriest.trim().toLowerCase();
  const rowPriestMissing = !rowPriestLower || rowPriestLower === 'open';
  if (rowPriestMissing && !slot.isMainChapel) return false;

  const slotPolicy = getSlotAcolytePolicy(slot);
  const priestPolicy = getPriestAcolytePolicy(priestObj);

  // Main Chapel celebrant is served by the Main Chapel altar servers unless the user explicitly enables an acolyte on Main Chapel
  if (slot.isMainChapel) {
    if (slotPolicy === 'none') return false;
    if (slotPolicy === 'always') return true;
    return priestPolicy !== 'none';
  }

  // Per-slot or per-priest explicit policies
  if (slot.acolytePolicy === 'none' || priestPolicy === 'none') return false;
  if (slotPolicy === 'always' || priestPolicy === 'always') return true;
  if (slotPolicy === 'none') return false;
  return slot.priest.trim().toLowerCase() === 'open' ? true : slot.needsAcolyte;
}

export function resolveSlotPolicy(
  slot: ChapelSlot,
  rules: LiturgicalRule[],
): { leaveBlank: boolean; requiredGroup: BrotherGroup | null; pinnedBrother?: string; requiredYear?: 'H1' | 'H2'; requiredSize?: number } {
  const placeLower = slot.place.trim().toLowerCase();
  const priestLower = slot.priest.trim().toLowerCase();

  // Check explicit chapel_blank rules
  for (const r of rules) {
    if (!r.enabled || r.category !== 'chapel_blank') continue;
    const matchPlace = r.targetPlace && placeLower.includes(r.targetPlace.trim().toLowerCase());
    const matchPriest = r.targetPriest && priestLower === r.targetPriest.trim().toLowerCase();
    if (matchPlace || matchPriest) {
      return { leaveBlank: true, requiredGroup: null };
    }
  }

  const slotPolicy = getSlotAcolytePolicy(slot);
  if (slotPolicy === 'none' || !slot.needsAcolyte || (!slot.isMainChapel && (priestLower === 'open' || !priestLower))) {
    return { leaveBlank: true, requiredGroup: null };
  }

  // Check pinned brother rule
  for (const r of rules) {
    if (!r.enabled || r.category !== 'chapel_pin_brother' || !r.targetBrotherName) continue;
    const matchPlace = r.targetPlace && placeLower.includes(r.targetPlace.trim().toLowerCase());
    const matchPriest = r.targetPriest && priestLower === r.targetPriest.trim().toLowerCase();
    if (matchPlace || matchPriest) {
      return { leaveBlank: false, requiredGroup: null, pinnedBrother: r.targetBrotherName };
    }
  }

  // Check priest-in-oratory specific rules (VanDorpe & O'Connor -> Novices)
  if (slot.isOratory) {
    for (const r of rules) {
      if (!r.enabled || r.category !== 'oratory_priest_group' || !r.targetPriest || !r.targetGroup) continue;
      if (priestLower === r.targetPriest.trim().toLowerCase()) {
        return {
          leaveBlank: false,
          requiredGroup: r.targetGroup,
          requiredYear: r.targetYear,
          requiredSize: r.targetSize,
        };
      }
    }
  }

  // Check custom place/priest group override first, then built-in place rules (e.g. Novices Chapel)
  const sortedGroupRules = [
    ...rules.filter((r) => r.enabled && r.category === 'default_chapel_group' && !r.builtIn),
    ...rules.filter(
      (r) =>
        r.enabled &&
        r.category === 'default_chapel_group' &&
        r.builtIn &&
        (r.targetPlace || r.targetPriest),
    ),
  ];
  for (const r of sortedGroupRules) {
    const matchPlace = r.targetPlace && placeLower.includes(r.targetPlace.trim().toLowerCase());
    const matchPriest = r.targetPriest && priestLower === r.targetPriest.trim().toLowerCase();
    if ((matchPlace || matchPriest) && r.targetGroup) {
      return {
        leaveBlank: false,
        requiredGroup: r.targetGroup,
        requiredYear: r.targetYear,
        requiredSize: r.targetSize,
      };
    }
  }

  // Default chapel/oratory rule: Humanists
  const defaultHumanistRule = rules.find((r) => r.id === 'rule-other-chapels-humanists');
  if (!defaultHumanistRule || defaultHumanistRule.enabled) {
    return { leaveBlank: false, requiredGroup: 'humanist' };
  }

  return { leaveBlank: false, requiredGroup: null };
}

function normalizeText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

const MULTI_WORD_GIVEN_NAMES = new Set([
  'juan pablo',
  'juan manuel',
  'juan jose',
  'jose luis',
  'juan carlos',
  'luis fernando',
  'miguel angel',
]);
const SURNAME_PARTICLES = new Set(['de', 'del', 'la', 'las', 'los', 'le', 'van', 'von', 'da', 'do']);

export function formatSheetName(fullName: string): string {
  const clean = fullName.trim();
  if (!clean || clean.length <= 21) return clean;

  const prefixMatch = clean.match(/^(Br\.|Fr\.)\s+(.+)$/i);
  const prefix = prefixMatch ? `${prefixMatch[1]} ` : '';
  const body = prefixMatch ? prefixMatch[2].trim() : clean;
  const tokens = body.split(/\s+/).filter(Boolean);
  if (tokens.length <= 2) return clean;

  const firstTwoNorm = normalizeText(`${tokens[0]} ${tokens[1]}`);
  const givenCount = MULTI_WORD_GIVEN_NAMES.has(firstTwoNorm) ? 2 : 1;
  const surnameTokens = tokens.slice(givenCount);
  if (surnameTokens.length <= 1) return clean;

  const firstSurNorm = normalizeText(surnameTokens[0]);
  if (SURNAME_PARTICLES.has(firstSurNorm) && surnameTokens.length === 2) {
    return clean;
  }

  const keptSurname =
    SURNAME_PARTICLES.has(firstSurNorm) && surnameTokens.length >= 2
      ? `${surnameTokens[0]} ${surnameTokens[1]}`
      : surnameTokens[0];

  return `${prefix}${tokens.slice(0, givenCount).join(' ')} ${keptSurname}`;
}

export function sortHumanistsForEucharisticHour(brothers: Brother[]): Brother[] {
  const stripPrefix = (name: string) => name.replace(/^Br\.\s*/i, '').trim();
  return [...brothers]
    .filter((b) => b.group === 'humanist')
    .sort((a, b) => {
      if (a.year !== b.year) {
        return a.year === 'H2' ? -1 : 1; // Segundo año (H2) primero, luego Primer año (H1)
      }
      return stripPrefix(a.name).localeCompare(stripPrefix(b.name), 'es', { sensitivity: 'base' });
    });
}

const READER_DAY_LABELS_UNUSED_CHECK = READER_DAY_LABELS;
void READER_DAY_LABELS_UNUSED_CHECK;

export function isBrotherOrdinaryForPriest(brotherName: string, priest?: Priest): boolean {
  if (!priest?.ordinaryAcolytes?.length) return false;
  const normBro = normalizeText(brotherName);
  return priest.ordinaryAcolytes.some((n) => normalizeText(n) === normBro);
}

export function getEffectivePriestCohortMode(priest?: Priest): PriestCohortMode | null {
  if (!priest) return null;
  if (
    priest.acolyteCohort === 'novice' ||
    priest.acolyteCohort === 'humanist' ||
    priest.acolyteCohort === 'both' ||
    priest.acolyteCohort === 'currents'
  ) {
    return priest.acolyteCohort;
  }
  if (priest.acolyteCohort === null) return null;
  if (priest.ordinaryAcolytes?.length) {
    return priest.allowOtherAcolytes ? 'both' : 'currents';
  }
  return null;
}

export function findAssignmentConflict(
  schedule: WeeklySchedule,
  target: AssignmentTarget,
  brotherName: string,
  rules: LiturgicalRule[] = [],
  brothers: Brother[] = [],
  chapels: ChapelSlot[] = [],
  allowOverride = false,
  priests: Priest[] = [],
): string | null {
  const clean = brotherName.trim();
  if (!clean) return null;

  const toCanonicalNorm = (raw: string): string => {
    const c = raw.trim();
    if (!c) return '';
    const canon = resolveCanonicalBrotherName(c, brothers);
    return normalizeText(canon ?? c);
  };
  const norm = toCanonicalNorm(clean);
  const canonicalName = resolveCanonicalBrotherName(clean, brothers);
  const selectedBrother =
    brothers.find((b) => normalizeText(b.name) === norm) ??
    (canonicalName
      ? brothers.find((b) => normalizeText(b.name) === normalizeText(canonicalName))
      : undefined);

  let targetPriestObj: Priest | undefined;
  let isOrdinaryForTargetPriest = false;
  if (target.section === 'acolyte') {
    const slot = chapels.find((c) => c.id === target.slotId);
    const row = schedule.massSchedule.find((m) => m.slotId === target.slotId);
    const rowPriest = row?.priest ?? slot?.priest ?? '';
    targetPriestObj = priests.find((p) => normalizeText(p.name) === normalizeText(rowPriest));
    const slotPolicy = slot ? getSlotAcolytePolicy(slot) : 'assign';
    if (
      targetPriestObj &&
      targetPriestObj.needsAcolyte === false &&
      slotPolicy !== 'always' &&
      !allowOverride
    ) {
      return `No permitido: ${targetPriestObj.name} está configurado en Padres como "Sin acólito".`;
    }
    if (selectedBrother) {
      isOrdinaryForTargetPriest = isBrotherOrdinaryForPriest(selectedBrother.name, targetPriestObj);
    }
  }
  const priestCohortMode = getEffectivePriestCohortMode(targetPriestObj);
  const allowsAnyActiveGroupForPriest = priestCohortMode === 'both';

  if (selectedBrother) {
    const excludedNames = getExcludedNames(brothers, rules);
    const isExcluded = excludedNames.has(selectedBrother.name);

    if (!selectedBrother.active) {
      return `No permitido: ${clean} está marcado como Ausente.`;
    }

    if (target.section === 'reader') {
      const readerEligibilityErr = checkBrotherReaderEligibility(
        selectedBrother,
        target.dayIndex,
        schedule.weekType,
        rules,
        brothers,
        { allowNoviceFallback: schedule.weekType === 'novices' && target.dayIndex !== 1 },
      );
      if (readerEligibilityErr) return readerEligibilityErr;
      if (
        target.dayIndex === 7 &&
        schedule.readers?.[6]?.trim() &&
        toCanonicalNorm(schedule.readers[6]) === norm
      ) {
        return `No permitido: ${clean} ya es el primer lector del domingo.`;
      }
      if (
        target.dayIndex === 6 &&
        schedule.readers?.[7]?.trim() &&
        toCanonicalNorm(schedule.readers[7]) === norm
      ) {
        return `No permitido: ${clean} ya es el segundo lector (*) del domingo.`;
      }
    } else if (target.section === 'prayersOfTheFaithful') {
      const nextErr = checkBrotherNextWeekReaderEligibility(
        selectedBrother,
        target.dayIndex,
        schedule.weekType,
        rules,
        brothers,
        { allowNoviceFallback: target.dayIndex !== 1 },
      );
      if (nextErr) return nextErr;
      if (
        target.dayIndex === 7 &&
        schedule.prayersOfTheFaithful?.[6]?.trim() &&
        toCanonicalNorm(schedule.prayersOfTheFaithful[6]) === norm
      ) {
        return `No permitido: ${clean} ya es el primer lector del domingo de la segunda semana.`;
      }
      if (
        target.dayIndex === 6 &&
        schedule.prayersOfTheFaithful?.[7]?.trim() &&
        toCanonicalNorm(schedule.prayersOfTheFaithful[7]) === norm
      ) {
        return `No permitido: ${clean} ya es el segundo lector del domingo de la segunda semana.`;
      }
    } else if (isExcluded && !isOrdinaryForTargetPriest) {
      return `No permitido: ${clean} está excluido y no puede hacer ningún acto litúrgico.`;
    }

    if (target.section === 'altarServer' || target.section === 'gifts') {
      const expectedGroup: BrotherGroup = schedule.weekType === 'novices' ? 'novice' : 'humanist';
      const expectedLabel = schedule.weekType === 'novices' ? 'novicios' : 'humanistas';
      const actualLabel = selectedBrother.group === 'novice' ? 'novicio' : 'humanista';
      if (selectedBrother.group !== expectedGroup) {
        return `No permitido: en semana de ${expectedLabel} solo puedes elegir ${expectedLabel} (${clean} es ${actualLabel}).`;
      }
    }

    if (target.section === 'acolyte') {
      const slot = chapels.find((c) => c.id === target.slotId);
      const row = schedule.massSchedule.find((m) => m.slotId === target.slotId);
      if (slot) {
        const rowPriest = row?.priest ?? slot.priest;
        const effectiveNeedsAcolyte = resolveEffectiveSlotNeedsAcolyte(
          slot,
          rowPriest,
          targetPriestObj,
        );
        const policy = resolveSlotPolicy(
          { ...slot, priest: rowPriest, needsAcolyte: effectiveNeedsAcolyte },
          rules,
        );
        if (policy.leaveBlank && !allowOverride) {
          return slot.isMainChapel
            ? 'No permitido: en Capilla Principal el celebrante no lleva acólito propio (sirven los de la capilla principal).'
            : `No permitido: ${slot.place.trim() || 'Oratory'} debe permanecer en blanco según las reglas activas.`;
        }
        if (
          priestCohortMode === 'currents' &&
          targetPriestObj?.ordinaryAcolytes?.length &&
          !allowOverride &&
          !isOrdinaryForTargetPriest
        ) {
          return `No permitido: ${targetPriestObj.name} está en modo Currents (acólitos ordinarios). Cambia el selector del padre o activa "Insistir".`;
        }
        if (
          (priestCohortMode === 'novice' || priestCohortMode === 'humanist') &&
          !allowOverride &&
          selectedBrother.group !== priestCohortMode
        ) {
          const expectedLabel = priestCohortMode === 'novice' ? 'Novicios' : 'Humanistas';
          const actualLabel = selectedBrother.group === 'novice' ? 'Novicio' : 'Humanista';
          return `No permitido: ${targetPriestObj?.name ?? 'este padre'} está configurado para usar ${expectedLabel} (${clean} es ${actualLabel}).`;
        }
        if (
          priestCohortMode === null &&
          !isOrdinaryForTargetPriest &&
          !allowsAnyActiveGroupForPriest &&
          policy.requiredGroup &&
          selectedBrother.group !== policy.requiredGroup
        ) {
          const expectedLabel = policy.requiredGroup === 'novice' ? 'novicios' : 'humanistas';
          const actualLabel = selectedBrother.group === 'novice' ? 'novicio' : 'humanista';
          return `No permitido: ${slot.place.trim() || 'Oratory'} requiere acólito de ${expectedLabel} (${clean} es ${actualLabel}).`;
        }
      }
    }

    if (target.section === 'eucharisticHour') {
      const ehHumanistsOnly = rules.find((r) => r.id === 'rule-eucharistic-hour-humanists')?.enabled ?? true;
      if (ehHumanistsOnly && selectedBrother.group !== 'humanist') {
        return `No permitido: solo los humanistas predican la Hora Eucarística (${clean} es novicio).`;
      }
    }
  }

  // Cross-Bearer está explícitamente permitido con cualquier otro rol
  if (target.section === 'crossBearer') {
    return null;
  }

  // When the user explicitly insists on an exception, allow service-overlap / duplicate / size overrides
  if (allowOverride) {
    return null;
  }

  if (target.section === 'prayersOfTheFaithful') {
    const conflictRuleEnabled =
      rules.find((r) => r.id === 'rule-no-contradictory-roles')?.enabled ?? true;
    if (!conflictRuleEnabled) return null;
    const dupDays: string[] = [];
    (schedule.prayersOfTheFaithful ?? []).forEach((n, dIdx) => {
      if (dIdx === target.dayIndex) return;
      if (n.trim() && toCanonicalNorm(n) === norm) {
        dupDays.push(READER_DAY_LABELS[dIdx] ?? `Día ${dIdx + 1}`);
      }
    });
    if (dupDays.length > 0) {
      return `No permitido: ${clean} ya está asignado en la segunda parte (${dupDays.join(', ')}).`;
    }
    return null;
  }

  if (target.section === 'eucharisticHour') {
    if (norm === 't.b.d.') return null;
    const otherIdx = target.index === 0 ? 1 : 0;
    const otherVal = schedule.eucharisticHour?.[otherIdx] ?? '';
    if (otherVal.trim() && toCanonicalNorm(otherVal) === norm) {
      return `No permitido: ${clean} ya está asignado en el otro jueves de Eucharistic Hour.`;
    }
    return null;
  }

  const conflictRuleEnabled =
    rules.find((r) => r.id === 'rule-no-contradictory-roles')?.enabled ?? true;
  if (!conflictRuleEnabled) return null;

  // Enforce same size on Humanist Altar Servers unless user explicitly insists
  if (target.section === 'altarServer' && schedule.weekType === 'humanists' && selectedBrother) {
    const sizeRuleEnabled =
      rules.find((r) => r.id === 'rule-altar-size-humanists')?.enabled ?? true;
    if (sizeRuleEnabled) {
      const otherSizes = (['server1', 'server2', 'thurifer'] as const)
        .filter((f) => f !== target.field)
        .map((f) => {
          const name = schedule.altarServers[f]?.trim();
          if (!name) return null;
          return brothers.find((b) => normalizeText(b.name) === normalizeText(name)) ?? null;
        })
        .filter((b): b is Brother => Boolean(b))
        .map((b) => b.size)
        .filter((s): s is number => s !== null);
      if (otherSizes.length > 0) {
        const requiredSize = otherSizes[0];
        if (selectedBrother.size !== requiredSize) {
          return `No permitido: en semana de humanistas todos los Altar Servers deben tener el mismo size (${requiredSize}, y ${clean} tiene size ${selectedBrother.size ?? '?'}).`;
        }
      }
    }
  }

  // Gather active acolyte/gifts assignments (excluding target itself)
  const acolyteMatches: string[] = [];
  for (const row of schedule.massSchedule) {
    if (target.section === 'acolyte' && row.slotId === target.slotId) continue;
    if (row.acolyte.trim() && toCanonicalNorm(row.acolyte) === norm) {
      acolyteMatches.push(`${row.place.trim() || 'Oratory'} (${row.time.trim()})`);
    }
  }

  const altarPairs: Array<{ field: 'server1' | 'server2' | 'thurifer'; label: string; value: string }> = [
    { field: 'server1', label: 'Altar Server 1', value: schedule.altarServers.server1 },
    { field: 'server2', label: 'Altar Server 2', value: schedule.altarServers.server2 },
    { field: 'thurifer', label: 'Thurifer', value: schedule.altarServers.thurifer },
  ];
  for (const item of altarPairs) {
    if (target.section === 'altarServer' && target.field === item.field) continue;
    if (item.value.trim() && toCanonicalNorm(item.value) === norm) {
      acolyteMatches.push(item.label);
    }
  }

  schedule.gifts.forEach((giftName, idx) => {
    if (target.section === 'gifts' && target.index === idx) return;
    if (giftName.trim() && toCanonicalNorm(giftName) === norm) {
      acolyteMatches.push(`Gifts ${idx + 1}`);
    }
  });

  // Check if brother is already Reader
  const readerMatches: string[] = [];
  (schedule.readers ?? []).forEach((rName, dayIdx) => {
    if (target.section === 'reader' && target.dayIndex === dayIdx) return;
    if (rName.trim() && toCanonicalNorm(rName) === norm) {
      readerMatches.push(`Readers (${READER_DAY_LABELS[dayIdx] ?? `Día ${dayIdx + 1}`})`);
    }
  });

  if (target.section === 'reader') {
    if (acolyteMatches.length > 0) {
      return `No permitido: ${clean} ya realiza otro servicio (${acolyteMatches.join(', ')}) y no puede ser lector.`;
    }
    if (readerMatches.length > 0) {
      // Only permit repeating a reader in the same week when unavoidable (no unused eligible non-acolyte readers left),
      // and avoid consecutive days (gap === 1) whenever a separated-day option exists.
      const assignedReadersNorm = new Set(
        (schedule.readers ?? [])
          .map((r, dIdx) => (dIdx === target.dayIndex ? '' : toCanonicalNorm(r)))
          .filter(Boolean),
      );
      const busyAcolytesNorm = new Set<string>();
      schedule.massSchedule.forEach((m) => m.acolyte.trim() && busyAcolytesNorm.add(toCanonicalNorm(m.acolyte)));
      if (schedule.altarServers.server1.trim()) busyAcolytesNorm.add(toCanonicalNorm(schedule.altarServers.server1));
      if (schedule.altarServers.server2.trim()) busyAcolytesNorm.add(toCanonicalNorm(schedule.altarServers.server2));
      if (schedule.altarServers.thurifer.trim()) busyAcolytesNorm.add(toCanonicalNorm(schedule.altarServers.thurifer));
      schedule.gifts.forEach((g) => g.trim() && busyAcolytesNorm.add(toCanonicalNorm(g)));

      const eligibleNonAcolytes = brothers.filter(
        (b) =>
          !busyAcolytesNorm.has(normalizeText(b.name)) &&
          checkBrotherReaderEligibility(b, target.dayIndex, schedule.weekType, rules, brothers, {
            allowNoviceFallback: schedule.weekType === 'novices' && target.dayIndex !== 1,
          }) === null,
      );

      const hasUnusedEligible = eligibleNonAcolytes.some(
        (b) => !assignedReadersNorm.has(normalizeText(b.name)),
      );
      if (hasUnusedEligible) {
        return `No permitido: ${clean} ya está asignado en ${readerMatches.join(', ')}.`;
      }

      const dayNum = (d: number) => (d === 7 ? 6 : d);
      const getMinGapForBrother = (bNorm: string) => {
        const existingDays: number[] = [];
        (schedule.readers ?? []).forEach((r, dIdx) => {
          if (dIdx !== target.dayIndex && r.trim() && normalizeText(r) === bNorm) {
            existingDays.push(dayNum(dIdx));
          }
        });
        if (existingDays.length === 0) return 99;
        return Math.min(...existingDays.map((ed) => Math.abs(dayNum(target.dayIndex) - ed)));
      };

      const targetGap = getMinGapForBrother(norm);
      if (targetGap <= 1) {
        const hasSeparatedOption = eligibleNonAcolytes.some((b) => {
          const bNorm = normalizeText(b.name);
          const sundayConflict =
            (target.dayIndex === 7 &&
              schedule.readers?.[6]?.trim() &&
              normalizeText(schedule.readers[6]) === bNorm) ||
            (target.dayIndex === 6 &&
              schedule.readers?.[7]?.trim() &&
              normalizeText(schedule.readers[7]) === bNorm);
          return !sundayConflict && getMinGapForBrother(bNorm) >= 2;
        });
        if (hasSeparatedOption) {
          return `No permitido: ${clean} ya lee en un día consecutivo (${readerMatches.join(', ')}); elige un lector de un día apartado.`;
        }
      }
    }
    return null;
  }

  // Target is acolyte, altarServer, or gifts
  if (readerMatches.length > 0) {
    return `No permitido: ${clean} ya es lector (${readerMatches.join(', ')}) y no puede hacer otro servicio.`;
  }
  if (acolyteMatches.length > 0) {
    return `No permitido: ${clean} ya realiza otro servicio en ${acolyteMatches.join(', ')}.`;
  }

  return null;
}

const READER_DAY_NUM = [0, 1, 2, 3, 4, 5, 6, 6] as const;

function readerScheduleSpacingCost(readers: string[]): number {
  const daysByBrother = new Map<string, number[]>();
  const indicesByBrother = new Map<string, number[]>();
  for (let i = 0; i < readers.length; i++) {
    const clean = readers[i]?.trim();
    if (!clean) continue;
    const norm = normalizeText(clean);
    const dArr = daysByBrother.get(norm) ?? [];
    dArr.push(READER_DAY_NUM[i] ?? i);
    daysByBrother.set(norm, dArr);
    const iArr = indicesByBrother.get(norm) ?? [];
    iArr.push(i);
    indicesByBrother.set(norm, iArr);
  }

  let cost = 0;
  for (const [norm, days] of daysByBrother.entries()) {
    const idxs = indicesByBrother.get(norm) ?? [];
    if (idxs.includes(6) && idxs.includes(7)) {
      cost += 1_000_000;
    }
    if (days.length <= 1) continue;

    cost += (days.length - 1) * (days.length - 1) * 50_000;
    const sortedDays = [...days].sort((a, b) => a - b);
    for (let k = 1; k < sortedDays.length; k++) {
      const gap = sortedDays[k] - sortedDays[k - 1];
      if (gap <= 1) {
        cost += 100_000;
      } else if (gap === 2) {
        cost += 2_000;
      } else if (gap === 3) {
        cost += 150;
      } else {
        cost += (7 - gap) * 10;
      }
    }
  }
  return cost;
}

interface AssignReadersParams {
  readers: string[];
  slotsToFill: number[];
  lockedSlots?: Set<number>;
  weekType: WeekType;
  brothers: Brother[];
  rules: LiturgicalRule[];
  usedServiceNorm: Set<string>;
  noContradictions: boolean;
  stats: RotationHistoryStats;
  diverseEnabled: boolean;
  seedOffset: number;
  monIso: string;
  pairCost: (a: string, b: string) => number;
  jitter?: (key: string) => number;
}

function assignReadersWithSeparation(params: AssignReadersParams): boolean {
  const {
    readers,
    slotsToFill,
    lockedSlots,
    weekType,
    brothers,
    rules,
    usedServiceNorm,
    noContradictions,
    stats,
    diverseEnabled,
    seedOffset,
    monIso,
    pairCost,
    jitter,
  } = params;

  const activeBrothers = brothers.filter((b) => b.active);
  const brothersByNorm = new Map(activeBrothers.map((b) => [normalizeText(b.name), b]));

  const defaultJitter = (key: string) =>
    ((hashStr(`${key}-${monIso}-${seedOffset}`) % 1000) / 1000) * (diverseEnabled ? 2.0 : 0.05);
  const calcJitter = jitter ?? defaultJitter;

  const isEligible = (b: Brother, dayIdx: number, allowFallback: boolean): boolean => {
    const bNorm = normalizeText(b.name);
    if (noContradictions && usedServiceNorm.has(bNorm)) return false;
    return (
      checkBrotherReaderEligibility(b, dayIdx, weekType, rules, brothers, {
        allowNoviceFallback: allowFallback,
      }) === null
    );
  };

  const hasSameSundayConflict = (bNorm: string, dayIdx: number, current: string[]): boolean => {
    if (dayIdx === 7 && current[6]?.trim() && normalizeText(current[6]) === bNorm) return true;
    if (dayIdx === 6 && current[7]?.trim() && normalizeText(current[7]) === bNorm) return true;
    return false;
  };

  const rotationScore = (b: Brother, dayIdx: number, current: string[]): number => {
    const rUsage = (stats.readerUsage.get(b.name) ?? 0) * 1.1;
    const totalUsage = (stats.usageScores.get(b.name) ?? 0) * 0.7;
    const lastRead = stats.lastWeekRead.has(b.name) ? 3.5 : 0;
    const sameDayRep = diverseEnabled
      ? (stats.readerDayHistory.get(`${b.name}::${dayIdx}`) ?? 0) * 0.9
      : 0;
    const coOccur = current.reduce(
      (acc, rName) => (rName.trim() ? acc + pairCost(b.name, rName) * 0.4 : acc),
      0,
    );
    const h2TueBonus = dayIdx === 1 && b.group === 'novice' && b.year === 'H2' ? -3.0 : 0;
    return (
      rUsage +
      totalUsage +
      lastRead +
      sameDayRep +
      coOccur +
      h2TueBonus +
      calcJitter(`reader-${dayIdx}-${b.id}`)
    );
  };

  const getAssignedNorm = () =>
    new Set(readers.map((r) => normalizeText(r)).filter(Boolean));

  let changed = false;

  // Phase 1: Assign only unique brothers who have not read yet this week (strict first, then novice fallback)
  for (const dayIdx of slotsToFill) {
    if (readers[dayIdx]?.trim() || lockedSlots?.has(dayIdx)) continue;
    const assignedNorm = getAssignedNorm();
    const strictUnused = activeBrothers.filter(
      (b) => !assignedNorm.has(normalizeText(b.name)) && isEligible(b, dayIdx, false),
    );
    const pool =
      strictUnused.length > 0
        ? strictUnused
        : weekType === 'novices' && dayIdx !== 1
          ? activeBrothers.filter(
              (b) => !assignedNorm.has(normalizeText(b.name)) && isEligible(b, dayIdx, true),
            )
          : [];

    if (pool.length > 0) {
      pool.sort((a, b) => rotationScore(a, dayIdx, readers) - rotationScore(b, dayIdx, readers));
      readers[dayIdx] = pool[0].name;
      changed = true;
    }
  }

  // Phase 2: Only if unique eligible non-acolyte readers are exhausted, fill remaining slots with maximum day separation.
  // Never violates noContradictions: if no eligible non-acolyte reader exists, leave empty ''.
  for (const dayIdx of slotsToFill) {
    if (readers[dayIdx]?.trim() || lockedSlots?.has(dayIdx)) continue;
    const assignedNorm = getAssignedNorm();

    // Re-check unused first so a previously skipped slot can still take an unused reader if one applies
    const strictUnused = activeBrothers.filter(
      (b) =>
        !assignedNorm.has(normalizeText(b.name)) &&
        !hasSameSundayConflict(normalizeText(b.name), dayIdx, readers) &&
        isEligible(b, dayIdx, false),
    );
    const fallbackUnused =
      strictUnused.length > 0
        ? strictUnused
        : weekType === 'novices' && dayIdx !== 1
          ? activeBrothers.filter(
              (b) =>
                !assignedNorm.has(normalizeText(b.name)) &&
                !hasSameSundayConflict(normalizeText(b.name), dayIdx, readers) &&
                isEligible(b, dayIdx, true),
            )
          : [];

    if (fallbackUnused.length > 0) {
      fallbackUnused.sort(
        (a, b) => rotationScore(a, dayIdx, readers) - rotationScore(b, dayIdx, readers),
      );
      readers[dayIdx] = fallbackUnused[0].name;
      changed = true;
      continue;
    }

    const strictRepeat = activeBrothers.filter(
      (b) =>
        !hasSameSundayConflict(normalizeText(b.name), dayIdx, readers) &&
        isEligible(b, dayIdx, false),
    );
    const repeatPool =
      strictRepeat.length > 0
        ? strictRepeat
        : weekType === 'novices' && dayIdx !== 1
          ? activeBrothers.filter(
              (b) =>
                !hasSameSundayConflict(normalizeText(b.name), dayIdx, readers) &&
                isEligible(b, dayIdx, true),
            )
          : [];

    if (repeatPool.length > 0) {
      repeatPool.sort((a, b) => {
        const testA = [...readers];
        testA[dayIdx] = a.name;
        const testB = [...readers];
        testB[dayIdx] = b.name;
        const costA = readerScheduleSpacingCost(testA) + rotationScore(a, dayIdx, readers);
        const costB = readerScheduleSpacingCost(testB) + rotationScore(b, dayIdx, readers);
        return costA - costB;
      });
      readers[dayIdx] = repeatPool[0].name;
      changed = true;
    }
  }

  // Phase 3: Local search (2-opt swaps & unique-preserving 1-opt separation) across unlocked slots
  // Eliminates consecutive days (gap <= 1) and maximizes distance between repeated readers
  const unlockedIndices = [0, 1, 2, 3, 4, 5, 6, 7].filter(
    (idx) => !lockedSlots?.has(idx) && Boolean(readers[idx]?.trim()),
  );

  if (unlockedIndices.length >= 2 && readerScheduleSpacingCost(readers) > 0) {
    for (let pass = 0; pass < 24; pass++) {
      let improved = false;
      let curCost = readerScheduleSpacingCost(readers);
      if (curCost === 0) break;

      // 2-opt swap between any two unlocked filled slots
      let bestSwap: { a: number; b: number; cost: number } | null = null;
      for (let i = 0; i < unlockedIndices.length; i++) {
        for (let j = i + 1; j < unlockedIndices.length; j++) {
          const slotA = unlockedIndices[i];
          const slotB = unlockedIndices[j];
          const normA = normalizeText(readers[slotA]);
          const normB = normalizeText(readers[slotB]);
          if (normA === normB) continue;
          const broA = brothersByNorm.get(normA);
          const broB = brothersByNorm.get(normB);
          if (!broA || !broB) continue;
          const allowFbA = weekType === 'novices' && slotB !== 1;
          const allowFbB = weekType === 'novices' && slotA !== 1;
          if (!isEligible(broA, slotB, allowFbA) || !isEligible(broB, slotA, allowFbB)) continue;

          const candidate = [...readers];
          candidate[slotA] = broB.name;
          candidate[slotB] = broA.name;
          const nextCost = readerScheduleSpacingCost(candidate);
          if (nextCost < curCost && (!bestSwap || nextCost < bestSwap.cost)) {
            bestSwap = { a: slotA, b: slotB, cost: nextCost };
          }
        }
      }

      if (bestSwap) {
        const tmp = readers[bestSwap.a];
        readers[bestSwap.a] = readers[bestSwap.b];
        readers[bestSwap.b] = tmp;
        changed = true;
        improved = true;
        curCost = bestSwap.cost;
      }

      // Unique-preserving 1-opt move if consecutive days or severe imbalance remains
      if (!improved && curCost >= 50_000) {
        const countByNorm = new Map<string, number>();
        for (const r of readers) {
          const n = normalizeText(r);
          if (n) countByNorm.set(n, (countByNorm.get(n) ?? 0) + 1);
        }

        let bestMove: { slot: number; bro: Brother; cost: number } | null = null;
        for (const slotA of unlockedIndices) {
          const curNorm = normalizeText(readers[slotA]);
          if ((countByNorm.get(curNorm) ?? 0) < 2) continue; // preserve uniqueness!
          const allowFb = weekType === 'novices' && slotA !== 1;
          for (const cand of activeBrothers) {
            const cNorm = normalizeText(cand.name);
            if (cNorm === curNorm) continue;
            if (!isEligible(cand, slotA, allowFb)) continue;
            const candidate = [...readers];
            candidate[slotA] = cand.name;
            const nextCost = readerScheduleSpacingCost(candidate);
            if (nextCost < curCost && (!bestMove || nextCost < bestMove.cost)) {
              bestMove = { slot: slotA, bro: cand, cost: nextCost };
            }
          }
        }

        if (bestMove) {
          readers[bestMove.slot] = bestMove.bro.name;
          changed = true;
          improved = true;
        }
      }

      if (!improved) break;
    }
  }

  return changed;
}

export interface GenerateScheduleParams {
  startDate: string;
  weekType: WeekType;
  brothers: Brother[];
  chapels: ChapelSlot[];
  rules: LiturgicalRule[];
  history: WeeklySchedule[];
  priests?: Priest[];
  serviceAdjustments?: ServiceAdjustment[];
  seedOffset?: number;
  existingNotes?: string;
  existingReaders?: string[];
  existingCrossBearer?: [string, string];
  existingPrayersOfTheFaithful?: string[];
  existingHomilies?: HomilyAssignment[];
  existingEucharisticHour?: [string, string];
}

function getAltarServersMaxSize(
  altarNames: string[],
  brothersByNorm: Map<string, Brother>,
): number | null {
  let maxSz: number | null = null;
  for (const raw of altarNames) {
    const clean = raw.trim();
    if (!clean) continue;
    const br = brothersByNorm.get(normalizeText(clean));
    if (br && br.size !== null) {
      maxSz = maxSz === null ? br.size : Math.max(maxSz, br.size);
    }
  }
  return maxSz;
}

function pickDefaultSundayCrossBearer(params: {
  expectedGroup: BrotherGroup;
  altarMaxSize: number | null;
  brothers: Brother[];
  excludedNorm: Set<string>;
  avoidNorm?: Set<string>;
  preferUnusedNorm?: Set<string>;
  stats: RotationHistoryStats;
  monIso: string;
  slotIndex: 0 | 1;
  seedOffset: number;
}): string {
  const {
    expectedGroup,
    altarMaxSize,
    brothers,
    excludedNorm,
    avoidNorm,
    preferUnusedNorm,
    stats,
    monIso,
    slotIndex,
    seedOffset,
  } = params;

  const eligible = brothers.filter(
    (b) =>
      b.active &&
      b.group === expectedGroup &&
      !excludedNorm.has(normalizeText(b.name)),
  );
  if (eligible.length === 0) return '';

  // Avoid picking someone who is serving as Altar Server/Thurifer in the same Sunday liturgy
  const notSameMassAltar =
    avoidNorm && avoidNorm.size > 0
      ? eligible.filter((b) => !avoidNorm.has(normalizeText(b.name)))
      : eligible;
  const basePool = notSameMassAltar.length > 0 ? notSameMassAltar : eligible;

  let heightFiltered = basePool;
  if (altarMaxSize !== null) {
    const strictlyTaller = basePool.filter(
      (b) => b.size !== null && b.size > altarMaxSize,
    );
    if (strictlyTaller.length > 0) {
      heightFiltered = strictlyTaller;
    } else {
      const withKnownSize = basePool.filter((b) => b.size !== null);
      if (withKnownSize.length > 0) {
        const tallestSize = Math.max(...withKnownSize.map((b) => b.size as number));
        heightFiltered = withKnownSize.filter((b) => (b.size as number) >= tallestSize);
      }
    }
  } else {
    const withKnownSize = basePool.filter((b) => b.size !== null);
    if (withKnownSize.length > 0) {
      const tallestTier = basePool.filter((b) => b.size !== null && b.size >= 2.5);
      if (tallestTier.length > 0) {
        heightFiltered = tallestTier;
      } else {
        const maxKnown = Math.max(...withKnownSize.map((b) => b.size as number));
        heightFiltered = withKnownSize.filter((b) => (b.size as number) >= maxKnown - 0.5);
      }
    }
  }

  const unusedPreferred =
    preferUnusedNorm && preferUnusedNorm.size > 0
      ? heightFiltered.filter((b) => !preferUnusedNorm.has(normalizeText(b.name)))
      : heightFiltered;
  const finalPool = unusedPreferred.length > 0 ? unusedPreferred : heightFiltered;

  const sorted = [...finalPool].sort((a, b) => {
    const score = (br: Brother) => {
      const cbCount = stats.crossBearerUsage.get(br.name) ?? 0;
      const usage = stats.usageScores.get(br.name) ?? 0;
      const allTime = stats.allTimeUsageCounts.get(br.name) ?? 0;
      const tallBonus = br.size !== null ? -br.size * 0.25 : 0;
      const jitterVal =
        ((hashStr(`cb-${slotIndex}-${br.id}-${monIso}-${seedOffset}`) % 1000) / 1000) *
        (seedOffset > 0 ? 4.5 : 1.5);
      return cbCount * 3.0 + usage * 0.45 + allTime * 0.3 + tallBonus + jitterVal;
    };
    return score(a) - score(b);
  });

  return sorted[0]?.name ?? '';
}

export function generateWeeklySchedule(params: GenerateScheduleParams): WeeklySchedule {
  const {
    startDate,
    weekType,
    brothers,
    chapels,
    rules,
    history,
    priests = [],
    serviceAdjustments = [],
    seedOffset = 0,
    existingNotes,
    existingReaders,
    existingCrossBearer,
    existingPrayersOfTheFaithful,
    existingHomilies,
    existingEucharisticHour,
  } = params;

  const mon = getMondayOfWeek(parseIsoDate(startDate));
  const monIso = formatIsoDate(mon);
  const sunIso = formatIsoDate(addDays(mon, 6));
  const lit = getLiturgicalWeekInfo(monIso);

  const brothersByName = new Map(brothers.map((b) => [b.name, b]));
  const brothersByNorm = new Map(brothers.map((b) => [normalizeText(b.name), b]));
  const priestsByNorm = new Map(priests.map((p) => [normalizeText(p.name), p]));
  const stats = analyzeRotationHistory(history, monIso, weekType, brothersByName, serviceAdjustments);
  const excludedAcolytes = getExcludedNames(brothers, rules);
  const excludedNorm = new Set(Array.from(excludedAcolytes).map(normalizeText));
  const isExcludedName = (name: string) =>
    excludedAcolytes.has(name) || excludedNorm.has(normalizeText(name));
  const isBlockedService = (name: string) => {
    const clean = name.trim();
    if (!clean) return false;
    if (isExcludedName(clean)) return true;
    const br = brothersByNorm.get(normalizeText(clean));
    return Boolean(br && !br.active);
  };
  const activeBrothers = brothers.filter((b) => b.active);
  const inactivePriests = new Set(
    priests.filter((p) => !p.active).map((p) => normalizeText(p.name)),
  );
  const noAcolytePriests = new Set(
    priests.filter((p) => p.active && p.needsAcolyte === false).map((p) => normalizeText(p.name)),
  );

  const diverseEnabled = rules.find((r) => r.id === 'rule-diverse-rotation')?.enabled ?? true;
  const jitterAmp = diverseEnabled ? (seedOffset > 0 ? 7.5 : 3.0) : 0.05;

  const ehHumanistsOnly = rules.find((r) => r.id === 'rule-eucharistic-hour-humanists')?.enabled ?? true;
  const sanitizedCrossBearerHint: [string, string] =
    existingCrossBearer && seedOffset === 0
      ? [
          isBlockedService(existingCrossBearer[0] ?? '') ? '' : (existingCrossBearer[0] ?? ''),
          isBlockedService(existingCrossBearer[1] ?? '') ? '' : (existingCrossBearer[1] ?? ''),
        ]
      : ['', ''];
  const sanitizedPrayers: string[] = Array.from({ length: 8 }, (_, idx) => {
    const v = existingPrayersOfTheFaithful?.[idx] ?? '';
    const br = v.trim() ? brothersByNorm.get(normalizeText(v)) : undefined;
    if (!br) return '';
    return checkBrotherNextWeekReaderEligibility(br, idx, weekType, rules, brothers, {
      allowNoviceFallback: idx !== 1,
    }) === null
      ? br.name
      : '';
  });
  const sanitizedEucharisticHour: [string, string] = existingEucharisticHour
    ? [
        (() => {
          const v = existingEucharisticHour[0] ?? '';
          if (!v.trim() || isBlockedService(v)) return '';
          const br = brothersByNorm.get(normalizeText(v));
          if (ehHumanistsOnly && br && br.group !== 'humanist') return '';
          return v;
        })(),
        (() => {
          const v = existingEucharisticHour[1] ?? '';
          if (!v.trim() || isBlockedService(v)) return '';
          const br = brothersByNorm.get(normalizeText(v));
          if (ehHumanistsOnly && br && br.group !== 'humanist') return '';
          return v;
        })(),
      ]
    : ['', ''];

  const usedThisWeek = new Set<string>();
  const noContradictions =
    rules.find((r) => r.id === 'rule-no-contradictory-roles')?.enabled ?? true;

  const jitter = (key: string): number => {
    return ((hashStr(`${key}-${monIso}-${seedOffset}`) % 1000) / 1000) * jitterAmp;
  };

  const baseCost = (
    b: Brother,
    subRole: 'chapel' | 'altar' | 'gifts',
    salt: string,
    minUsageOffset = 0,
  ): number => {
    const rawUsage = stats.usageScores.get(b.name) ?? 0;
    const scale = seedOffset > 0 ? 0.65 : 1.0;
    const usage = (rawUsage - minUsageOffset) * scale;
    const recency = stats.lastWeekServed.has(b.name) ? (seedOffset > 0 ? 4.0 : 6.0) : 0;
    const sameTypeRecency =
      (subRole === 'altar' || subRole === 'gifts') && stats.lastSameTypeAltarOrGifts.has(b.name)
        ? seedOffset > 0
          ? 5.0
          : 8.5
        : 0;
    const roleRep = (stats.subRoleHistory.get(`${b.name}::${subRole}`) ?? 0) * scale;
    return usage + recency + sameTypeRecency + (diverseEnabled ? roleRep : 0) + jitter(`${b.id}-${salt}`);
  };

  const pairCost = (a: string, b: string): number => {
    if (!diverseEnabled) return 0;
    return stats.pairCoOccurrence.get(pairKey(a, b)) ?? 0;
  };

  const activePriestList = priests.filter((p) => p.active);
  const mainSlotIds = new Set(chapels.filter((c) => c.isMainChapel).map((c) => c.id));
  const mainCelebrantCounts = new Map<string, number>();
  for (const p of activePriestList) {
    mainCelebrantCounts.set(normalizeText(p.name), 0);
  }
  const priorHistorySorted = [...history]
    .filter((h) => h.startDate !== monIso)
    .sort((a, b) => a.startDate.localeCompare(b.startDate));
  const earlierHistory = priorHistorySorted.filter((h) => h.startDate < monIso);
  const relevantHistory = earlierHistory.length > 0 ? earlierHistory : priorHistorySorted;

  let lastMainCelebrantNorm = '';
  for (const h of relevantHistory) {
    const mainRow = h.massSchedule.find(
      (r) =>
        mainSlotIds.has(r.slotId) ||
        r.slotId === 'main-chapel-730' ||
        normalizeText(r.place).includes('main chapel'),
    );
    const pName = mainRow?.priest?.trim();
    if (!pName || pName.toLowerCase() === 'open') continue;
    const pNorm = normalizeText(pName);
    if (mainCelebrantCounts.has(pNorm)) {
      mainCelebrantCounts.set(pNorm, (mainCelebrantCounts.get(pNorm) ?? 0) + 1);
    }
    lastMainCelebrantNorm = pNorm;
  }

  const pickTentativeMainPriest = (): string => {
    if (activePriestList.length === 0) return 'Fr. Santiago Villafaña';
    const sorted = [...activePriestList].sort((a, b) => {
      const aNorm = normalizeText(a.name);
      const bNorm = normalizeText(b.name);
      const aIsLast = activePriestList.length > 1 && aNorm === lastMainCelebrantNorm ? 1 : 0;
      const bIsLast = activePriestList.length > 1 && bNorm === lastMainCelebrantNorm ? 1 : 0;
      if (aIsLast !== bIsLast) return aIsLast - bIsLast;
      const aCount = mainCelebrantCounts.get(aNorm) ?? 0;
      const bCount = mainCelebrantCounts.get(bNorm) ?? 0;
      if (aCount !== bCount) return aCount - bCount;
      return hashStr(`main-cel-${aNorm}-${monIso}`) - hashStr(`main-cel-${bNorm}-${monIso}`);
    });
    const eligiblePool =
      activePriestList.length > 1
        ? sorted.filter((p) => normalizeText(p.name) !== lastMainCelebrantNorm)
        : sorted;
    const pickIdx = seedOffset > 0 ? seedOffset % eligiblePool.length : 0;
    return eligiblePool[pickIdx]?.name ?? activePriestList[0].name;
  };

  const tentativeMainPriest = pickTentativeMainPriest();
  const tentativeMainNorm = normalizeText(tentativeMainPriest);

  // Pre-compute chapel policies for all slots
  const priestsByNormGen = new Map(priests.map((p) => [normalizeText(p.name), p]));
  const slotPolicies = chapels.map((slot) => {
    const isPriestInactive = inactivePriests.has(normalizeText(slot.priest));
    if (slot.isMainChapel) {
      // Always rotate tentative Main Celebrant across all active priests
      const effectivePriest = tentativeMainPriest;
      const effPriestObj = priestsByNormGen.get(normalizeText(effectivePriest));
      const effectiveNeeds = resolveEffectiveSlotNeedsAcolyte(slot, effectivePriest, effPriestObj);
      if (!effectiveNeeds) {
        return {
          kind: 'no_acolyte' as const,
          effectivePriest,
          policy: { leaveBlank: true, requiredGroup: null },
        };
      }
      const effectiveSlot: ChapelSlot = {
        ...slot,
        priest: effectivePriest,
        needsAcolyte: true,
        acolytePolicy: getSlotAcolytePolicy(slot),
      };
      const policy = resolveSlotPolicy(effectiveSlot, rules);
      if (policy.pinnedBrother && !isBlockedService(policy.pinnedBrother)) {
        return { kind: 'pinned' as const, effectivePriest, policy };
      }
      return { kind: 'assign' as const, effectivePriest, policy };
    }
    const slotPriestNorm = normalizeText(slot.priest);
    const isInMainChapelThisWeek =
      Boolean(tentativeMainNorm) &&
      slotPriestNorm !== '' &&
      slotPriestNorm !== 'open' &&
      slotPriestNorm === tentativeMainNorm;
    if (isPriestInactive || isInMainChapelThisWeek) {
      return {
        kind: 'open' as const,
        effectivePriest: 'Open',
        policy: { leaveBlank: true, requiredGroup: null },
      };
    }
    const slotPriestObj = priestsByNormGen.get(normalizeText(slot.priest));
    const slotPolicy = getSlotAcolytePolicy(slot);
    if (noAcolytePriests.has(normalizeText(slot.priest)) && slotPolicy !== 'always') {
      return {
        kind: 'no_acolyte' as const,
        effectivePriest: slot.priest,
        policy: { leaveBlank: true, requiredGroup: null },
      };
    }
    const effectiveNeeds = resolveEffectiveSlotNeedsAcolyte(slot, slot.priest, slotPriestObj);
    const policy = resolveSlotPolicy(
      { ...slot, needsAcolyte: effectiveNeeds, acolytePolicy: slotPolicy === 'always' ? 'always' : effectiveNeeds ? 'assign' : 'none' },
      rules,
    );
    if (policy.leaveBlank) {
      return { kind: 'blank' as const, effectivePriest: slot.priest, policy };
    }
    if (policy.pinnedBrother && !isBlockedService(policy.pinnedBrother)) {
      return { kind: 'pinned' as const, effectivePriest: slot.priest, policy };
    }
    return { kind: 'assign' as const, effectivePriest: slot.priest, policy };
  });

  // Mark pinned brothers as used right away (never duplicate same pinned brother if noContradictions is enabled)
  slotPolicies.forEach((sp) => {
    if (sp.kind === 'pinned' && sp.policy.pinnedBrother && !isBlockedService(sp.policy.pinnedBrother)) {
      if (noContradictions && usedThisWeek.has(sp.policy.pinnedBrother)) {
        sp.kind = 'assign' as never;
        return;
      }
      usedThisWeek.add(sp.policy.pinnedBrother);
    }
  });

  const targetGroup: BrotherGroup = weekType === 'novices' ? 'novice' : 'humanist';
  const sizeMatchEnabled = rules.find((r) => r.id === 'rule-altar-size-humanists')?.enabled ?? true;
  const yearMixEnabled = rules.find((r) => r.id === 'rule-altar-year-novices')?.enabled ?? true;

  // Helper: pick best Altar Servers trio from a pool of candidates
  const pickAltarTrioFromPool = (
    pool: Brother[],
    requireSameSize: boolean,
    requireYearMix: boolean,
  ): Brother[] => {
    if (pool.length < 3) return pool;

    const isTuesdayH2Novice = (br: Brother) =>
      br.group === 'novice' &&
      br.year === 'H2' &&
      canBrotherRead(br) &&
      br.canReadEs !== false;
    const totalPoolTueH2 = weekType === 'novices' ? pool.filter(isTuesdayH2Novice).length : 0;

    const evaluateTrios = (candidates: Brother[], bonusOffset = 0) => {
      const capped = [...candidates]
        .sort((a, b) => baseCost(a, 'altar', 'altar-cap') - baseCost(b, 'altar', 'altar-cap'))
        .slice(0, 10);
      let best: { trio: Brother[]; score: number } | null = null;
      for (let i = 0; i < capped.length; i++) {
        for (let j = i + 1; j < capped.length; j++) {
          for (let k = j + 1; k < capped.length; k++) {
            const a = capped[i];
            const b = capped[j];
            const c = capped[k];
            if (requireYearMix) {
              const years = new Set([a.year, b.year, c.year]);
              if (years.size < 2) continue;
            }
            let reservePenalty = 0;
            if (weekType === 'novices' && totalPoolTueH2 > 0) {
              const usedTueH2 = [a, b, c].filter(isTuesdayH2Novice).length;
              const leftTueH2 = totalPoolTueH2 - usedTueH2;
              if (leftTueH2 <= 0) reservePenalty = 1000;
              else if (leftTueH2 === 1) reservePenalty = 12;
            }
            const indScore =
              baseCost(a, 'altar', 'trio') +
              baseCost(b, 'altar', 'trio') +
              baseCost(c, 'altar', 'trio');
            const coScore =
              pairCost(a.name, b.name) +
              pairCost(a.name, c.name) +
              pairCost(b.name, c.name);
            const yearBonus = new Set([a.year, b.year, c.year]).size > 1 ? -1.5 : 0;
            const trioJitter = jitter(`trio-${a.id}-${b.id}-${c.id}`);
            const total = indScore + coScore + yearBonus + bonusOffset + reservePenalty + trioJitter;
            if (!best || total < best.score) {
              best = { trio: [a, b, c], score: total };
            }
          }
        }
      }
      return best;
    };

    if (requireSameSize) {
      const bySize = new Map<number, Brother[]>();
      for (const b of pool) {
        if (b.size === null) continue;
        const arr = bySize.get(b.size) ?? [];
        arr.push(b);
        bySize.set(b.size, arr);
      }
      const validSizes = Array.from(bySize.entries())
        .filter(([, list]) => list.length >= 3)
        .sort(([sA], [sB]) => sA - sB);

      if (validSizes.length > 0) {
        const favoredIdx = diverseEnabled ? (hashStr(`${monIso}-sz`) + seedOffset) % validSizes.length : -1;
        let bestOverall: { trio: Brother[]; score: number } | null = null;
        validSizes.forEach(([size, list], sIdx) => {
          const sameSizePenalty =
            diverseEnabled && stats.lastHumanistAltarSize === size ? 4.5 : 0;
          const seedRotateBonus =
            diverseEnabled && seedOffset > 0 && sIdx === favoredIdx ? -3.5 : 0;
          const res = evaluateTrios(list, sameSizePenalty + seedRotateBonus);
          if (res && (!bestOverall || res.score < bestOverall.score)) {
            bestOverall = res;
          }
        });
        if (bestOverall) {
          return (bestOverall as { trio: Brother[]; score: number }).trio;
        }
      }
    }

    const fallbackBest = evaluateTrios(pool, 0);
    if (fallbackBest) return fallbackBest.trio;
    return [...pool]
      .sort((a, b) => baseCost(a, 'altar', 'altar-fb') - baseCost(b, 'altar', 'altar-fb'))
      .slice(0, 3);
  };

  let chosenAltar: Brother[] = [];
  const humanistMassNeedsCount = slotPolicies.filter(
    (sp) => sp.kind === 'assign' && sp.policy.requiredGroup === 'humanist',
  ).length;

  // In Humanist weeks, select Altar Servers FIRST so rare size groups (3, 1.5, 1) aren't starved by chapels
  if (weekType === 'humanists') {
    const humPool = activeBrothers.filter(
      (b) => b.group === 'humanist' && !usedThisWeek.has(b.name) && !isExcludedName(b.name),
    );
    if (humPool.length >= humanistMassNeedsCount + 5 || humPool.length >= 3) {
      chosenAltar = pickAltarTrioFromPool(humPool, sizeMatchEnabled, false);
      for (const b of chosenAltar) {
        usedThisWeek.add(b.name);
      }
    }
  }

  // 1. Assign Mass Schedule Acolytes
  // Prioritize priests with dedicated Ordinary Acolytes (e.g. Fr. Andreas Kramarz) before generic slots so their ordinary pool is intact
  const slotIndices = chapels.map((_, i) => i);
  slotIndices.sort((i, j) => {
    const pA = priestsByNorm.get(normalizeText(slotPolicies[i]?.effectivePriest ?? ''));
    const pB = priestsByNorm.get(normalizeText(slotPolicies[j]?.effectivePriest ?? ''));
    const hasOrdA = Boolean(pA?.ordinaryAcolytes?.length);
    const hasOrdB = Boolean(pB?.ordinaryAcolytes?.length);
    if (hasOrdA !== hasOrdB) return hasOrdA ? -1 : 1;
    if (diverseEnabled) {
      return hashStr(`slot-${i}-${monIso}-${seedOffset}`) - hashStr(`slot-${j}-${monIso}-${seedOffset}`);
    }
    return i - j;
  });

  const massResults: (MassAssignmentRow | null)[] = Array(chapels.length).fill(null);
  const chosenMassByGroup: Record<BrotherGroup, Brother[]> = { novice: [], humanist: [] };

  for (const idx of slotIndices) {
    const slot = chapels[idx];
    const sp = slotPolicies[idx];

    if (sp.kind === 'open') {
      massResults[idx] = {
        slotId: slot.id,
        place: slot.place,
        time: slot.time,
        priest: 'Open',
        acolyte: '',
      };
      continue;
    }

    if (sp.kind === 'no_acolyte' || sp.kind === 'blank') {
      massResults[idx] = {
        slotId: slot.id,
        place: slot.place,
        time: slot.time,
        priest: sp.effectivePriest,
        acolyte: '',
      };
      continue;
    }

    if (sp.kind === 'pinned' && sp.policy.pinnedBrother) {
      const pinnedBro = brothersByName.get(sp.policy.pinnedBrother);
      if (pinnedBro) chosenMassByGroup[pinnedBro.group].push(pinnedBro);
      massResults[idx] = {
        slotId: slot.id,
        place: slot.place,
        time: slot.time,
        priest: sp.effectivePriest,
        acolyte: sp.policy.pinnedBrother,
      };
      continue;
    }

    const policy = sp.policy;
    const normSlotPriest = normalizeText(sp.effectivePriest);
    const slotPriestObj = normSlotPriest ? priestsByNorm.get(normSlotPriest) : undefined;
    const slotPriestMode = getEffectivePriestCohortMode(slotPriestObj);
    const hasOrdinaryList = Boolean(slotPriestObj?.ordinaryAcolytes?.length);

    let pool: Brother[];
    if (slotPriestMode === 'currents' && hasOrdinaryList && slotPriestObj) {
      const ordNormSet = new Set(slotPriestObj.ordinaryAcolytes!.map(normalizeText));
      // Strict Currents (ordinary acolytes): allow listed active brothers even if globally excluded
      pool = activeBrothers.filter(
        (b) => !usedThisWeek.has(b.name) && ordNormSet.has(normalizeText(b.name)),
      );
    } else if (slotPriestMode === 'novice' || slotPriestMode === 'humanist') {
      pool = activeBrothers.filter((b) => {
        if (usedThisWeek.has(b.name)) return false;
        if (isExcludedName(b.name)) return false;
        if (b.group !== slotPriestMode) return false;
        if (policy.requiredYear && b.year !== policy.requiredYear) return false;
        if (policy.requiredSize !== undefined && b.size !== policy.requiredSize) return false;
        return true;
      });
    } else if (slotPriestMode === 'both') {
      const ordNormSet = new Set((slotPriestObj?.ordinaryAcolytes ?? []).map(normalizeText));
      pool = activeBrothers.filter((b) => {
        if (usedThisWeek.has(b.name)) return false;
        if (ordNormSet.has(normalizeText(b.name))) return true;
        if (isExcludedName(b.name)) return false;
        if (policy.requiredYear && b.year !== policy.requiredYear) return false;
        if (policy.requiredSize !== undefined && b.size !== policy.requiredSize) return false;
        return true;
      });
    } else {
      pool = activeBrothers.filter((b) => {
        if (usedThisWeek.has(b.name)) return false;
        if (isExcludedName(b.name)) return false;
        if (policy.requiredGroup && b.group !== policy.requiredGroup) return false;
        if (policy.requiredYear && b.year !== policy.requiredYear) return false;
        if (policy.requiredSize !== undefined && b.size !== policy.requiredSize) return false;
        return true;
      });
    }

    // In novices week, guard H1/H2 availability so Altar Servers has H1+H2 mix AND Tuesday Reader keeps free H2 novices
    if (!hasOrdinaryList && weekType === 'novices' && policy.requiredGroup === 'novice') {
      const h1Unused = pool.filter((b) => b.year === 'H1').length;
      const h2Unused = pool.filter((b) => b.year === 'H2').length;
      const guarded = pool.filter((b) => {
        if (yearMixEnabled && b.year === 'H1' && h1Unused <= 1 && h2Unused >= 1) return false;
        if (b.year === 'H2' && h2Unused <= 2 && h1Unused >= 1) return false;
        return true;
      });
      if (guarded.length > 0) pool = guarded;
    }

    const minPoolUsage = pool.reduce(
      (min, br) => Math.min(min, stats.usageScores.get(br.name) ?? 0),
      Infinity,
    );
    const safeMinUsage = Number.isFinite(minPoolUsage) ? minPoolUsage : 0;

    const scored = [...pool].sort((a, b) => {
      if (hasOrdinaryList && slotPriestObj) {
        const ordNormSet = new Set(slotPriestObj.ordinaryAcolytes!.map(normalizeText));
        const scoreOrdinarySlot = (br: Brother) => {
          const allTimePriest = stats.allTimePriestCounts.get(`${br.name}::${normSlotPriest}`) ?? 0;
          const isLastPriest = stats.lastPriestByBrother.get(br.name) === normSlotPriest ? 1000 : 0;
          const isLastWeek = stats.lastWeekServed.has(br.name) ? 8 : 0;
          const allTimeTotal = stats.allTimeUsageCounts.get(br.name) ?? 0;
          const recent = (stats.usageScores.get(br.name) ?? 0) * 0.5;
          const nonOrdOffset = ordNormSet.has(normalizeText(br.name)) ? 0 : 12;
          const smallJitter = ((hashStr(`${br.id}-${monIso}-${seedOffset}-ord`) % 1000) / 1000) * (seedOffset > 0 ? 12 : 0.8);
          return (
            isLastPriest +
            allTimePriest * 50 +
            nonOrdOffset +
            isLastWeek +
            allTimeTotal * 1.5 +
            recent +
            smallJitter
          );
        };
        return scoreOrdinarySlot(a) - scoreOrdinarySlot(b);
      }

      const scoreBrother = (br: Brother) => {
        const repScale = seedOffset > 0 ? 0.75 : 1.0;
        const base = baseCost(br, 'chapel', `mass-${idx}`, safeMinUsage);
        const chapelRep = diverseEnabled ? (stats.chapelHistory.get(`${br.name}::${slot.id}`) ?? 0) * repScale : 0;
        const lastChapelPenalty =
          diverseEnabled && stats.lastChapelByBrother.get(br.name) === slot.id ? 12 : 0;
        const allTimePriest =
          normSlotPriest && normSlotPriest !== 'open'
            ? (stats.allTimePriestCounts.get(`${br.name}::${normSlotPriest}`) ?? 0) * 4.5
            : 0;
        const priestRep =
          diverseEnabled && normSlotPriest && normSlotPriest !== 'open'
            ? (stats.priestHistory.get(`${br.name}::${normSlotPriest}`) ?? 0) * repScale
            : 0;
        const lastPriestPenalty =
          diverseEnabled &&
          normSlotPriest &&
          normSlotPriest !== 'open' &&
          stats.lastPriestByBrother.get(br.name) === normSlotPriest
            ? 16
            : 0;
        const peers = chosenMassByGroup[br.group];
        const cohortCo = peers.reduce((acc, p) => acc + pairCost(br.name, p.name), 0);

        // Balance H1/H2 & Sizes across Mass Schedule slots
        let mixBonus = 0;
        if (diverseEnabled && peers.length > 0) {
          const h1Count = peers.filter((p) => p.year === 'H1').length;
          const h2Count = peers.filter((p) => p.year === 'H2').length;
          if (br.year === 'H1' && h1Count < h2Count) mixBonus -= 1.8;
          if (br.year === 'H2' && h2Count < h1Count) mixBonus -= 1.8;
          if (br.size !== null) {
            const sameSizePeers = peers.filter((p) => p.size === br.size).length;
            mixBonus += sameSizePeers * 0.8;
          }
        }
        return (
          base +
          chapelRep +
          lastChapelPenalty +
          allTimePriest +
          priestRep +
          lastPriestPenalty +
          cohortCo +
          mixBonus
        );
      };
      return scoreBrother(a) - scoreBrother(b);
    });

    const chosen = scored[0];
    if (chosen) {
      usedThisWeek.add(chosen.name);
      chosenMassByGroup[chosen.group].push(chosen);
    }

    massResults[idx] = {
      slotId: slot.id,
      place: slot.place,
      time: slot.time,
      priest: sp.effectivePriest,
      acolyte: chosen?.name ?? '',
    };
  }

  const massSchedule: MassAssignmentRow[] = massResults.map((r) => r!);

  // 2. Assign Altar Servers (for novices week or fallback if not picked earlier)
  if (chosenAltar.length === 0) {
    const groupPool = activeBrothers.filter(
      (b) => b.group === targetGroup && !usedThisWeek.has(b.name) && !isExcludedName(b.name),
    );
    chosenAltar = pickAltarTrioFromPool(
      groupPool,
      weekType === 'humanists' && sizeMatchEnabled,
      weekType === 'novices' && yearMixEnabled,
    );
    for (const b of chosenAltar) {
      usedThisWeek.add(b.name);
    }
  }

  // Rotate server1 / server2 / thurifer so the same brother doesn't stay stuck as Thurifer
  if (chosenAltar.length === 3) {
    const byThuriferLeast = [...chosenAltar].sort((a, b) => {
      const tA = stats.subRoleHistory.get(`${a.name}::thurifer`) ?? 0;
      const tB = stats.subRoleHistory.get(`${b.name}::thurifer`) ?? 0;
      if (Math.abs(tA - tB) > 0.5) return tB - tA; // highest thurifer history goes earlier (server1/server2)
      return jitter(`pos-${a.id}`) - jitter(`pos-${b.id}`);
    });
    const shift = seedOffset > 0 ? seedOffset % 3 : 0;
    chosenAltar = [
      byThuriferLeast[shift],
      byThuriferLeast[(shift + 1) % 3],
      byThuriferLeast[(shift + 2) % 3],
    ];
  }

  // 3. Assign Gifts (2 brothers from weekType group, minimizing pair co-occurrence & mixing year/size)
  const giftsCandidates = activeBrothers
    .filter(
      (b) => b.group === targetGroup && !usedThisWeek.has(b.name) && !isExcludedName(b.name),
    )
    .sort((a, b) => baseCost(a, 'gifts', 'gifts-cap') - baseCost(b, 'gifts', 'gifts-cap'))
    .slice(0, 10);

  const isTueH2NoviceForGifts = (br: Brother) =>
    br.group === 'novice' && br.year === 'H2' && canBrotherRead(br) && br.canReadEs !== false;
  const freeTueH2NovicesBeforeGifts =
    weekType === 'novices'
      ? activeBrothers.filter(
          (b) => !usedThisWeek.has(b.name) && !isExcludedName(b.name) && isTueH2NoviceForGifts(b),
        ).length
      : 0;

  let chosenGifts: Brother[] = giftsCandidates.slice(0, 2);
  if (giftsCandidates.length >= 2) {
    let bestPair: { pair: Brother[]; score: number } | null = null;
    for (let i = 0; i < giftsCandidates.length; i++) {
      for (let j = i + 1; j < giftsCandidates.length; j++) {
        const a = giftsCandidates[i];
        const b = giftsCandidates[j];
        let reservePenalty = 0;
        if (weekType === 'novices' && freeTueH2NovicesBeforeGifts > 0) {
          const usedTueH2 = [a, b].filter(isTueH2NoviceForGifts).length;
          if (freeTueH2NovicesBeforeGifts - usedTueH2 <= 0) {
            reservePenalty = 1000;
          }
        }
        const indScore = baseCost(a, 'gifts', 'gift') + baseCost(b, 'gifts', 'gift');
        const coScore = pairCost(a.name, b.name);
        const yearPenalty = diverseEnabled && a.year === b.year ? 2.2 : 0;
        const sizePenalty =
          diverseEnabled && a.size !== null && b.size !== null && a.size === b.size ? 1.2 : 0;
        const pairJitter = jitter(`gift-${a.id}-${b.id}`);
        const total = indScore + coScore + yearPenalty + sizePenalty + reservePenalty + pairJitter;
        if (!bestPair || total < bestPair.score) {
          bestPair = { pair: [a, b], score: total };
        }
      }
    }
    if (bestPair) chosenGifts = bestPair.pair;
  }

  for (const b of chosenGifts) {
    usedThisWeek.add(b.name);
  }

  // 4. Assign Readers (0..6 Mon..Sun 1st, 7 = Sun 2nd*) — matching weekType, unique first, separated repeats only if unavoidable, zero automatic contradictions
  const finalReaders: string[] = Array(8).fill('');
  const usedThisWeekNorm = new Set(Array.from(usedThisWeek).map(normalizeText));
  const usedReadersNorm = new Set<string>();
  const readerOrder = [1, 7, 2, 3, 5, 6, 0, 4];

  if (existingReaders && existingReaders.length > 0) {
    for (const i of readerOrder) {
      const rName = existingReaders[i] ?? '';
      const br = brothersByNorm.get(normalizeText(rName));
      if (
        rName.trim() &&
        br &&
        checkBrotherReaderEligibility(br, i, weekType, rules, brothers, {
          allowNoviceFallback: weekType === 'novices' && i !== 1,
        }) === null &&
        (!noContradictions || !usedThisWeekNorm.has(normalizeText(br.name))) &&
        !usedReadersNorm.has(normalizeText(br.name))
      ) {
        finalReaders[i] = br.name;
        usedReadersNorm.add(normalizeText(br.name));
      }
    }
  }

  assignReadersWithSeparation({
    readers: finalReaders,
    slotsToFill: readerOrder,
    weekType,
    brothers,
    rules,
    usedServiceNorm: usedThisWeekNorm,
    noContradictions,
    stats,
    diverseEnabled,
    seedOffset,
    monIso,
    pairCost,
    jitter,
  });
  usedReadersNorm.clear();
  finalReaders.forEach((r) => {
    const n = normalizeText(r);
    if (n) usedReadersNorm.add(n);
  });

  // 5. Assign Next Week Readers ("segunda parte", prayersOfTheFaithful[0..7])
  // Novices week -> Humanists; Humanists week -> Novices
  const finalNextWeekReaders: string[] = [...sanitizedPrayers];
  const usedNextWeekNorm = new Set<string>(
    finalNextWeekReaders.map((r) => normalizeText(r)).filter(Boolean),
  );
  const nextWeekOrder = [1, 7, 2, 3, 5, 6, 0, 4];
  const week1BusyNorm = new Set<string>([
    ...Array.from(usedThisWeekNorm),
    ...Array.from(usedReadersNorm),
  ]);

  for (const dayIdx of nextWeekOrder) {
    if (finalNextWeekReaders[dayIdx]?.trim()) continue;
    const sundayConflict = (bNorm: string) =>
      (dayIdx === 7 && finalNextWeekReaders[6]?.trim() && normalizeText(finalNextWeekReaders[6]) === bNorm) ||
      (dayIdx === 6 && finalNextWeekReaders[7]?.trim() && normalizeText(finalNextWeekReaders[7]) === bNorm);
    const strictPool = activeBrothers.filter((b) => {
      const bNorm = normalizeText(b.name);
      if (usedNextWeekNorm.has(bNorm) || sundayConflict(bNorm)) return false;
      return (
        checkBrotherNextWeekReaderEligibility(b, dayIdx, weekType, rules, brothers, {
          allowNoviceFallback: false,
        }) === null
      );
    });
    const fallbackPool =
      strictPool.length > 0
        ? strictPool
        : activeBrothers.filter((b) => {
            const bNorm = normalizeText(b.name);
            if (usedNextWeekNorm.has(bNorm)) return false;
            return (
              checkBrotherNextWeekReaderEligibility(b, dayIdx, weekType, rules, brothers, {
                allowNoviceFallback: true,
              }) === null
            );
          });

    const sortedNext = [...fallbackPool].sort((a, b) => {
      const scoreNext = (br: Brother) => {
        const bNorm = normalizeText(br.name);
        const busyThisWeekPenalty = week1BusyNorm.has(bNorm) ? 6.5 : 0;
        const totalUsage = (stats.usageScores.get(br.name) ?? 0) * 0.7;
        const rUsage = (stats.readerUsage.get(br.name) ?? 0) * 1.1;
        const sameDayRep = diverseEnabled
          ? (stats.readerDayHistory.get(`${br.name}::${dayIdx}`) ?? 0) * 0.9
          : 0;
        const h2Priority = br.group === 'novice' && br.year === 'H2' ? -5.0 : 0;
        return (
          busyThisWeekPenalty +
          totalUsage +
          rUsage +
          sameDayRep +
          h2Priority +
          jitter(`next-reader-${dayIdx}-${br.id}`)
        );
      };
      return scoreNext(a) - scoreNext(b);
    });

    const chosen = sortedNext[0];
    if (chosen) {
      finalNextWeekReaders[dayIdx] = chosen.name;
      usedNextWeekNorm.add(normalizeText(chosen.name));
    }
  }

  // 6. Default Sunday Cross-Bearer (index 0 = this week's Sunday, index 1 = next week's Sunday)
  // Week in Novices -> Novice (taller than altar servers when heights set);
  // Week in Humanists -> Humanist taller than the Altar Servers
  const nextMonIso = formatIsoDate(addDays(mon, 7));
  const nextWeekInHistory = history.find((h) => h.startDate === nextMonIso);
  const sundayGroups: [BrotherGroup, BrotherGroup] = [
    weekType === 'novices' ? 'novice' : 'humanist',
    nextWeekInHistory
      ? nextWeekInHistory.weekType === 'novices'
        ? 'novice'
        : 'humanist'
      : weekType === 'novices'
        ? 'humanist'
        : 'novice',
  ];
  const currentAltarNames = chosenAltar.map((b) => b.name);
  const nextAltarNames = nextWeekInHistory
    ? [
        nextWeekInHistory.altarServers.server1,
        nextWeekInHistory.altarServers.server2,
        nextWeekInHistory.altarServers.thurifer,
      ]
    : [];
  const sundayAltarMaxSizes: [number | null, number | null] = [
    getAltarServersMaxSize(currentAltarNames, brothersByNorm),
    nextWeekInHistory
      ? getAltarServersMaxSize(nextAltarNames, brothersByNorm)
      : sundayGroups[1] === sundayGroups[0]
        ? getAltarServersMaxSize(currentAltarNames, brothersByNorm)
        : sundayGroups[1] === 'humanist'
          ? (stats.lastHumanistAltarSize ?? 2)
          : null,
  ];
  const sundayAltarAvoidSets: [Set<string>, Set<string>] = [
    new Set(currentAltarNames.map(normalizeText).filter(Boolean)),
    new Set(nextAltarNames.map(normalizeText).filter(Boolean)),
  ];

  const finalCrossBearer: [string, string] = ['', ''];
  ([0, 1] as const).forEach((slotIdx) => {
    const reqGroup = sundayGroups[slotIdx];
    const reqMinRef = sundayAltarMaxSizes[slotIdx];
    const hint = sanitizedCrossBearerHint[slotIdx].trim();
    const hintBro = hint ? brothersByNorm.get(normalizeText(hint)) : undefined;
    const hasTallerAvailable =
      reqMinRef !== null &&
      activeBrothers.some(
        (b) =>
          b.group === reqGroup &&
          !excludedNorm.has(normalizeText(b.name)) &&
          b.size !== null &&
          b.size > reqMinRef,
      );
    const hintFitsHeight =
      !hasTallerAvailable ||
      (hintBro?.size !== null && hintBro?.size !== undefined && reqMinRef !== null && hintBro.size > reqMinRef);

    if (hintBro && hintBro.group === reqGroup && !isBlockedService(hintBro.name) && hintFitsHeight) {
      finalCrossBearer[slotIdx] = hintBro.name;
      return;
    }

    const avoidOthers = new Set<string>(sundayAltarAvoidSets[slotIdx]);
    if (slotIdx === 1 && finalCrossBearer[0]) {
      avoidOthers.add(normalizeText(finalCrossBearer[0]));
    }
    const preferUnused = new Set<string>([
      ...Array.from(usedThisWeekNorm),
      ...Array.from(usedReadersNorm),
    ]);

    finalCrossBearer[slotIdx] = pickDefaultSundayCrossBearer({
      expectedGroup: reqGroup,
      altarMaxSize: reqMinRef,
      brothers,
      excludedNorm,
      avoidNorm: avoidOthers,
      preferUnusedNorm: slotIdx === 0 ? preferUnused : undefined,
      stats,
      monIso,
      slotIndex: slotIdx,
      seedOffset,
    });
  });

  return {
    id: monIso,
    startDate: monIso,
    endDate: sunIso,
    weekType,
    liturgicalWeekEn: lit.liturgicalWeekEn,
    liturgicalWeekEs: lit.liturgicalWeekEs,
    liturgicalSeasonEs: lit.liturgicalSeasonEs,
    liturgicalColor: lit.liturgicalColor,
    dateRangeLabel: lit.dateRangeLabel,
    massSchedule,
    altarServers: {
      server1: chosenAltar[0]?.name ?? '',
      server2: chosenAltar[1]?.name ?? '',
      thurifer: chosenAltar[2]?.name ?? '',
    },
    gifts: [chosenGifts[0]?.name ?? '', chosenGifts[1]?.name ?? ''],
    homilies: existingHomilies ? [...existingHomilies] : [],
    readers: finalReaders,
    crossBearer: finalCrossBearer,
    prayersOfTheFaithful: finalNextWeekReaders,
    eucharisticHour: sanitizedEucharisticHour,
    notes: existingNotes ?? DEFAULT_TEMPLATE_NOTES,
    updatedAtIso: new Date().toISOString(),
  };
}

export interface ReconcileOptions {
  fillEmptyReaders?: boolean;
  resolveContradictions?: boolean;
}

export function reconcileScheduleWithRoster(
  schedule: WeeklySchedule,
  brothers: Brother[],
  chapels: ChapelSlot[],
  rules: LiturgicalRule[],
  priests: Priest[] = [],
  history: WeeklySchedule[] = [],
  options: ReconcileOptions = { fillEmptyReaders: true, resolveContradictions: true },
  serviceAdjustments: ServiceAdjustment[] = [],
): WeeklySchedule {
  const fillEmptyReaders = options.fillEmptyReaders ?? true;
  const resolveContradictions = options.resolveContradictions ?? true;

  const brothersByName = new Map(brothers.map((b) => [b.name, b]));
  const brothersByNorm = new Map(brothers.map((b) => [normalizeText(b.name), b]));
  const priestsByNorm = new Map(priests.map((p) => [normalizeText(p.name), p]));
  const chapelById = new Map(chapels.map((c) => [c.id, c]));
  const excludedNames = getExcludedNames(brothers, rules);
  const excludedNorm = new Set(Array.from(excludedNames).map(normalizeText));
  const stats = analyzeRotationHistory(
    history,
    schedule.startDate,
    schedule.weekType,
    brothersByName,
    serviceAdjustments,
  );

  const noAcolytePriests = new Set(
    priests.filter((p) => p.active && p.needsAcolyte === false).map((p) => normalizeText(p.name)),
  );
  const noContradictions =
    rules.find((r) => r.id === 'rule-no-contradictory-roles')?.enabled ?? true;
  const ehHumanistsOnly =
    rules.find((r) => r.id === 'rule-eucharistic-hour-humanists')?.enabled ?? true;
  const sizeMatchEnabled =
    rules.find((r) => r.id === 'rule-altar-size-humanists')?.enabled ?? true;
  const yearMixEnabled =
    rules.find((r) => r.id === 'rule-altar-year-novices')?.enabled ?? true;

  const isBlockedService = (name: string): boolean => {
    const clean = name.trim();
    if (!clean) return false;
    const norm = normalizeText(clean);
    if (excludedNorm.has(norm)) return true;
    const br = brothersByNorm.get(norm);
    return Boolean(br && !br.active);
  };

  let changed = false;
  const targetGroup: BrotherGroup = schedule.weekType === 'novices' ? 'novice' : 'humanist';
  const seenServiceNorm = new Set<string>();

  // 1. Scrub invalid/excluded/wrong-group/contradictory Mass Schedule slots
  const mainChapelRow = schedule.massSchedule.find((r) => {
    const s = chapelById.get(r.slotId);
    return Boolean(s?.isMainChapel || r.slotId === 'main-chapel-730');
  });
  const mainCelebrantRaw = mainChapelRow?.priest?.trim() ?? '';
  const mainCelebrantNorm =
    mainCelebrantRaw && mainCelebrantRaw.toLowerCase() !== 'open'
      ? normalizeText(mainCelebrantRaw)
      : '';
  const mainChapelSlot = mainChapelRow ? chapelById.get(mainChapelRow.slotId) : undefined;
  const mainSlotIsNoAcolyte = mainChapelSlot
    ? getSlotAcolytePolicy(mainChapelSlot) === 'none'
    : true;

  const nextMass = schedule.massSchedule.map((row) => {
    const slot = chapelById.get(row.slotId);
    const isMainRow = Boolean(slot?.isMainChapel || row.slotId === 'main-chapel-730');
    const rowPriestNorm = normalizeText(row.priest ?? '');

    // Any priest placed in Main Chapel cannot also occupy an oratory, Novices Chapel, RCMC Chapel, or Humanist Chapel
    if (!isMainRow && mainCelebrantNorm && rowPriestNorm === mainCelebrantNorm) {
      changed = true;
      return { ...row, priest: 'Open', acolyte: '' };
    }
    // Main Chapel celebrant stays without a separate acolyte when Main Chapel policy is 'none'
    if (isMainRow && mainSlotIsNoAcolyte && row.acolyte.trim()) {
      changed = true;
      return { ...row, acolyte: '' };
    }

    if (!row.acolyte.trim()) return row;
    const br = brothersByNorm.get(normalizeText(row.acolyte));
    const priestObj = priestsByNorm.get(rowPriestNorm);
    const priestMode = getEffectivePriestCohortMode(priestObj);
    const isOrdinary = isBrotherOrdinaryForPriest(row.acolyte, priestObj);
    const allowsAnyActiveGroup = priestMode === 'both';

    let invalid = br ? !br.active : false;
    if (!invalid && !isOrdinary && excludedNorm.has(normalizeText(row.acolyte))) {
      invalid = true;
    }

    if (!invalid && slot) {
      const effectiveNeedsAcolyte = resolveEffectiveSlotNeedsAcolyte(slot, row.priest, priestObj);
      const slotPolicy = getSlotAcolytePolicy(slot);
      const policy = resolveSlotPolicy(
        {
          ...slot,
          priest: row.priest,
          needsAcolyte: effectiveNeedsAcolyte,
          acolytePolicy: slotPolicy === 'always' ? 'always' : effectiveNeedsAcolyte ? 'assign' : 'none',
        },
        rules,
      );
      if (
        policy.leaveBlank ||
        (noAcolytePriests.has(normalizeText(row.priest)) && slotPolicy !== 'always') ||
        (priestMode === 'currents' && priestObj?.ordinaryAcolytes?.length && !isOrdinary && resolveContradictions) ||
        ((priestMode === 'novice' || priestMode === 'humanist') && br && br.group !== priestMode) ||
        (priestMode === null &&
          !isOrdinary &&
          !allowsAnyActiveGroup &&
          policy.requiredGroup &&
          br &&
          br.group !== policy.requiredGroup)
      ) {
        invalid = true;
      }
    }

    const norm = normalizeText(row.acolyte);
    if (!invalid && resolveContradictions && noContradictions && seenServiceNorm.has(norm)) {
      invalid = true;
    }

    if (invalid) {
      changed = true;
      return { ...row, acolyte: '' };
    }
    seenServiceNorm.add(norm);
    return row;
  });

  // 2. Scrub invalid/excluded/wrong-group/contradictory Altar Servers
  const altarFields = ['server1', 'server2', 'thurifer'] as const;
  const nextAltar = { ...schedule.altarServers };
  altarFields.forEach((field) => {
    const val = nextAltar[field];
    if (!val.trim()) return;
    const norm = normalizeText(val);
    const br = brothersByNorm.get(norm);
    if (
      isBlockedService(val) ||
      (br && br.group !== targetGroup) ||
      (resolveContradictions && noContradictions && seenServiceNorm.has(norm))
    ) {
      nextAltar[field] = '';
      changed = true;
    } else {
      seenServiceNorm.add(norm);
    }
  });

  // Resolve Humanists Altar Server size mismatch if resolveContradictions & sizeMatchEnabled
  if (resolveContradictions && noContradictions && schedule.weekType === 'humanists' && sizeMatchEnabled) {
    const keptSizeEntries = altarFields
      .map((field) => {
        const val = nextAltar[field].trim();
        const br = val ? brothersByNorm.get(normalizeText(val)) : undefined;
        return br ? { field, br } : null;
      })
      .filter((x): x is { field: (typeof altarFields)[number]; br: Brother } => Boolean(x));

    const distinctSizes = new Set(keptSizeEntries.map((x) => x.br.size));
    if (keptSizeEntries.length >= 2 && (distinctSizes.size > 1 || distinctSizes.has(null))) {
      const activePool = brothers.filter(
        (b) => b.active && !excludedNorm.has(normalizeText(b.name)) && b.group === 'humanist',
      );
      const countBySize = new Map<number, number>();
      for (const item of keptSizeEntries) {
        if (item.br.size !== null) {
          countBySize.set(item.br.size, (countBySize.get(item.br.size) ?? 0) + 1);
        }
      }
      const bestSize = Array.from(countBySize.entries())
        .filter(([sz]) => activePool.filter((b) => b.size === sz).length >= 3)
        .sort((a, b) => b[1] - a[1])[0]?.[0];
      for (const item of keptSizeEntries) {
        if (bestSize === undefined || item.br.size !== bestSize) {
          seenServiceNorm.delete(normalizeText(nextAltar[item.field]));
          nextAltar[item.field] = '';
          changed = true;
        }
      }
    }
  }

  // 3. Scrub invalid/excluded/wrong-group/contradictory Gifts
  const nextGifts: [string, string] = [schedule.gifts[0] ?? '', schedule.gifts[1] ?? ''];
  ([0, 1] as const).forEach((idx) => {
    const val = nextGifts[idx];
    if (!val.trim()) return;
    const norm = normalizeText(val);
    const br = brothersByNorm.get(norm);
    if (
      isBlockedService(val) ||
      (br && br.group !== targetGroup) ||
      (resolveContradictions && noContradictions && seenServiceNorm.has(norm))
    ) {
      nextGifts[idx] = '';
      changed = true;
    } else {
      seenServiceNorm.add(norm);
    }
  });

  // 4. Scrub invalid/duplicate/contradictory Readers (preserving constrained slots first)
  const readerReplaceOrder = [1, 7, 2, 3, 5, 6, 0, 4];
  const origReaders = Array.from({ length: 8 }, (_, i) => schedule.readers?.[i] ?? '');
  if (!schedule.readers || schedule.readers.length < 8) {
    changed = true;
  }
  const nextReaders = [...origReaders];

  for (const idx of readerReplaceOrder) {
    const clean = nextReaders[idx].trim();
    if (!clean) {
      nextReaders[idx] = '';
      continue;
    }
    const norm = normalizeText(clean);
    const br = brothersByNorm.get(norm);
    const conflictWithService = resolveContradictions && noContradictions && seenServiceNorm.has(norm);
    if (
      !br ||
      checkBrotherReaderEligibility(br, idx, schedule.weekType, rules, brothers, {
        allowNoviceFallback: schedule.weekType === 'novices' && idx !== 1,
      }) !== null ||
      conflictWithService
    ) {
      nextReaders[idx] = '';
      changed = true;
    }
  }
  if (
    nextReaders[6].trim() &&
    nextReaders[7].trim() &&
    normalizeText(nextReaders[6]) === normalizeText(nextReaders[7])
  ) {
    nextReaders[7] = '';
    changed = true;
  }

  // When resolving contradictions/duplicates automatically:
  // never allow a repeat if any eligible non-acolyte reader is still unused, and never keep consecutive-day (gap <= 1) repeats
  if (resolveContradictions && noContradictions) {
    const seenReaderDays = new Map<string, number[]>();
    for (const idx of readerReplaceOrder) {
      const clean = nextReaders[idx].trim();
      if (!clean) continue;
      const norm = normalizeText(clean);
      const prevIndices = seenReaderDays.get(norm);
      if (!prevIndices || prevIndices.length === 0) {
        seenReaderDays.set(norm, [idx]);
        continue;
      }

      const curDay = READER_DAY_NUM[idx] ?? idx;
      const isConsecutive = prevIndices.some(
        (pIdx) => Math.abs((READER_DAY_NUM[pIdx] ?? pIdx) - curDay) <= 1,
      );
      const assignedNormNow = new Set(nextReaders.map((r) => normalizeText(r)).filter(Boolean));
      const hasUnusedForSlot = brothers.some(
        (b) =>
          b.active &&
          !seenServiceNorm.has(normalizeText(b.name)) &&
          !assignedNormNow.has(normalizeText(b.name)) &&
          checkBrotherReaderEligibility(b, idx, schedule.weekType, rules, brothers, {
            allowNoviceFallback: schedule.weekType === 'novices' && idx !== 1,
          }) === null,
      );

      if (isConsecutive || hasUnusedForSlot) {
        nextReaders[idx] = '';
        changed = true;
      } else {
        prevIndices.push(idx);
      }
    }
  }

  const origPrayers = Array.from({ length: 8 }, (_, i) => schedule.prayersOfTheFaithful?.[i] ?? '');
  if (!schedule.prayersOfTheFaithful || schedule.prayersOfTheFaithful.length < 8) {
    changed = true;
  }
  const nextPrayers = [...origPrayers];
  const nextWeekReplaceOrder = [1, 7, 2, 3, 5, 6, 0, 4];
  const seenNextWeekNorm = new Set<string>();
  for (const idx of nextWeekReplaceOrder) {
    const clean = nextPrayers[idx].trim();
    if (!clean) {
      nextPrayers[idx] = '';
      continue;
    }
    const norm = normalizeText(clean);
    const br = brothersByNorm.get(norm);
    const dupNextWeek = resolveContradictions && noContradictions && seenNextWeekNorm.has(norm);
    if (
      !br ||
      checkBrotherNextWeekReaderEligibility(br, idx, schedule.weekType, rules, brothers, {
        allowNoviceFallback: idx !== 1,
      }) !== null ||
      dupNextWeek
    ) {
      nextPrayers[idx] = '';
      changed = true;
    } else {
      seenNextWeekNorm.add(norm);
    }
  }
  if (
    nextPrayers[6]?.trim() &&
    nextPrayers[7]?.trim() &&
    normalizeText(nextPrayers[6]) === normalizeText(nextPrayers[7])
  ) {
    nextPrayers[7] = '';
    changed = true;
  }

  const rawCross: [string, string] = [
    schedule.crossBearer?.[0] ?? '',
    schedule.crossBearer?.[1] ?? '',
  ];
  const altarMaxForCross = getAltarServersMaxSize(
    [nextAltar.server1, nextAltar.server2, nextAltar.thurifer],
    brothersByNorm,
  );
  const crossCohortOk = (rawVal: string, expectedGrp: BrotherGroup): boolean => {
    const clean = rawVal.trim();
    if (!clean) return true;
    if (isBlockedService(clean)) return false;
    if (!resolveContradictions) return true;
    const br = brothersByNorm.get(normalizeText(clean));
    if (!br) return true;
    if (br.group !== expectedGrp) return false;
    if (expectedGrp === targetGroup && altarMaxForCross !== null) {
      const hasTaller = brothers.some(
        (b) =>
          b.active &&
          b.group === expectedGrp &&
          !excludedNorm.has(normalizeText(b.name)) &&
          b.size !== null &&
          b.size > altarMaxForCross,
      );
      if (hasTaller && (br.size === null || br.size <= altarMaxForCross)) return false;
    }
    return true;
  };
  const nextCrossBearer: [string, string] = [
    crossCohortOk(rawCross[0], targetGroup) ? rawCross[0] : ((changed = true), ''),
    isBlockedService(rawCross[1]) ? ((changed = true), '') : rawCross[1],
  ];
  const nextExtraCrossBearers = schedule.extraCrossBearers
    ? schedule.extraCrossBearers.map((c) => {
        if (c.brother.trim() && isBlockedService(c.brother)) {
          changed = true;
          return { ...c, brother: '' };
        }
        return c;
      })
    : undefined;

  const rawEh: [string, string] = [
    schedule.eucharisticHour?.[0] ?? '',
    schedule.eucharisticHour?.[1] ?? '',
  ];
  const nextEucharisticHour: [string, string] = [rawEh[0], rawEh[1]].map((n) => {
    if (!n.trim()) return n;
    if (isBlockedService(n)) {
      changed = true;
      return '';
    }
    const br = brothersByNorm.get(normalizeText(n));
    if (ehHumanistsOnly && br && br.group !== 'humanist') {
      changed = true;
      return '';
    }
    return n;
  }) as [string, string];

  const hasEmptyCrossBearerToFill =
    fillEmptyReaders && (!nextCrossBearer[0].trim() || !nextCrossBearer[1].trim());

  const hasEmptyReaderToFill =
    fillEmptyReaders &&
    (nextReaders.some((r) => !r.trim()) || nextPrayers.slice(0, 8).some((r) => !r.trim()));

  if (!changed && !hasEmptyReaderToFill && !hasEmptyCrossBearerToFill) {
    return schedule;
  }

  // Track currently used brothers so replacements never create contradictions or duplicates
  const usedNorm = new Set<string>();
  const markUsed = (name: string) => {
    const clean = name.trim();
    if (clean) usedNorm.add(normalizeText(clean));
  };

  nextMass.forEach((r) => markUsed(r.acolyte));
  markUsed(nextAltar.server1);
  markUsed(nextAltar.server2);
  markUsed(nextAltar.thurifer);
  markUsed(nextGifts[0]);
  markUsed(nextGifts[1]);
  if (noContradictions) {
    nextReaders.forEach(markUsed);
  }

  const activeEligible = brothers.filter(
    (b) => b.active && !excludedNorm.has(normalizeText(b.name)),
  );

  const scoreCandidate = (b: Brother, subRole: 'chapel' | 'altar' | 'gifts'): number => {
    const usage = stats.usageScores.get(b.name) ?? 0;
    const recency = stats.lastWeekServed.has(b.name) ? 6 : 0;
    const sameTypeRecency =
      (subRole === 'altar' || subRole === 'gifts') && stats.lastSameTypeAltarOrGifts.has(b.name)
        ? 8.5
        : 0;
    const roleRep = stats.subRoleHistory.get(`${b.name}::${subRole}`) ?? 0;
    return usage + recency + sameTypeRecency + roleRep;
  };

  // Reassign any Mass Schedule slots that were cleared
  for (let i = 0; i < nextMass.length; i++) {
    const row = nextMass[i];
    const origRow = schedule.massSchedule[i];
    const wasCleared = origRow.acolyte.trim() && !row.acolyte.trim();
    if (!wasCleared) continue;

    const slot = chapelById.get(row.slotId);
    if (!slot) continue;
    const rowPriestLower = row.priest.trim().toLowerCase();
    const rowPriestMissing = !rowPriestLower || rowPriestLower === 'open';
    const slotPolicyRepair = getSlotAcolytePolicy(slot);
    if (
      rowPriestMissing ||
      (noAcolytePriests.has(normalizeText(row.priest)) && slotPolicyRepair !== 'always')
    ) {
      continue;
    }
    const priestObjRepair = priestsByNorm.get(normalizeText(row.priest));
    const effectiveNeedsAcolyte = resolveEffectiveSlotNeedsAcolyte(
      slot,
      row.priest,
      priestObjRepair,
    );
    const policy = resolveSlotPolicy(
      {
        ...slot,
        priest: row.priest,
        needsAcolyte: effectiveNeedsAcolyte,
        acolytePolicy: slotPolicyRepair === 'always' ? 'always' : effectiveNeedsAcolyte ? 'assign' : 'none',
      },
      rules,
    );
    if (policy.leaveBlank) continue;

    const normSlotPriest = normalizeText(row.priest);
    const priestObj = priestsByNorm.get(normSlotPriest);
    const priestMode = getEffectivePriestCohortMode(priestObj);
    const hasOrdinaryList = Boolean(priestObj?.ordinaryAcolytes?.length);

    let candidates: Brother[];
    if (priestMode === 'currents' && hasOrdinaryList && priestObj) {
      const ordNormSet = new Set(priestObj.ordinaryAcolytes!.map(normalizeText));
      const basePool = brothers.filter(
        (b) => b.active && !usedNorm.has(normalizeText(b.name)) && ordNormSet.has(normalizeText(b.name)),
      );
      candidates = basePool.sort((a, b) => {
        const sA =
          (stats.lastPriestByBrother.get(a.name) === normSlotPriest ? 1000 : 0) +
          (stats.allTimePriestCounts.get(`${a.name}::${normSlotPriest}`) ?? 0) * 50 +
          (stats.allTimeUsageCounts.get(a.name) ?? 0) * 1.5;
        const sB =
          (stats.lastPriestByBrother.get(b.name) === normSlotPriest ? 1000 : 0) +
          (stats.allTimePriestCounts.get(`${b.name}::${normSlotPriest}`) ?? 0) * 50 +
          (stats.allTimeUsageCounts.get(b.name) ?? 0) * 1.5;
        return sA - sB;
      });
    } else if (priestMode === 'novice' || priestMode === 'humanist' || priestMode === 'both') {
      const ordNormSet = new Set((priestObj?.ordinaryAcolytes ?? []).map(normalizeText));
      candidates = brothers
        .filter((b) => {
          if (!b.active || usedNorm.has(normalizeText(b.name))) return false;
          if (priestMode !== 'both' && b.group !== priestMode) return false;
          if (!ordNormSet.has(normalizeText(b.name)) && excludedNorm.has(normalizeText(b.name))) {
            return false;
          }
          if (policy.requiredYear && b.year !== policy.requiredYear) return false;
          if (policy.requiredSize !== undefined && b.size !== policy.requiredSize) return false;
          return true;
        })
        .sort((a, b) => scoreCandidate(a, 'chapel') - scoreCandidate(b, 'chapel'));
    } else {
      candidates = activeEligible
        .filter((b) => {
          if (usedNorm.has(normalizeText(b.name))) return false;
          if (policy.requiredGroup && b.group !== policy.requiredGroup) return false;
          if (policy.requiredYear && b.year !== policy.requiredYear) return false;
          if (policy.requiredSize !== undefined && b.size !== policy.requiredSize) return false;
          return true;
        })
        .sort((a, b) => {
          const sA =
            scoreCandidate(a, 'chapel') +
            (stats.lastChapelByBrother.get(a.name) === slot.id ? 12 : 0) +
            (stats.lastPriestByBrother.get(a.name) === normSlotPriest ? 16 : 0);
          const sB =
            scoreCandidate(b, 'chapel') +
            (stats.lastChapelByBrother.get(b.name) === slot.id ? 12 : 0) +
            (stats.lastPriestByBrother.get(b.name) === normSlotPriest ? 16 : 0);
          return sA - sB;
        });
    }

    if (candidates[0]) {
      nextMass[i] = { ...row, acolyte: candidates[0].name };
      markUsed(candidates[0].name);
      changed = true;
    }
  }

  // Reassign any Altar Servers slots that were cleared
  const anyAltarCleared = altarFields.some(
    (f) => schedule.altarServers[f].trim() && !nextAltar[f].trim(),
  );
  if (anyAltarCleared) {
    const keptBros = altarFields
      .map((f) => brothersByNorm.get(normalizeText(nextAltar[f])))
      .filter((b): b is Brother => Boolean(b));

    if (schedule.weekType === 'humanists' && sizeMatchEnabled) {
      const keptSizes = Array.from(new Set(keptBros.map((b) => b.size)));
      const missingCount = altarFields.filter((f) => !nextAltar[f].trim()).length;
      const targetSize = keptSizes.length === 1 ? keptSizes[0] : null;
      const sameSizeCandidates =
        targetSize !== null
          ? activeEligible
              .filter(
                (b) =>
                  b.group === 'humanist' &&
                  b.size === targetSize &&
                  !usedNorm.has(normalizeText(b.name)),
              )
              .sort((a, b) => scoreCandidate(a, 'altar') - scoreCandidate(b, 'altar'))
          : [];

      if (targetSize !== null && sameSizeCandidates.length >= missingCount) {
        let idx = 0;
        for (const f of altarFields) {
          if (!nextAltar[f].trim() && sameSizeCandidates[idx]) {
            nextAltar[f] = sameSizeCandidates[idx].name;
            markUsed(sameSizeCandidates[idx].name);
            changed = true;
            idx++;
          }
        }
      } else {
        // Re-pick a complete valid same-size trio if remaining size cannot be completed
        for (const kb of keptBros) usedNorm.delete(normalizeText(kb.name));
        const bySize = new Map<number, Brother[]>();
        for (const b of activeEligible) {
          if (b.group !== 'humanist' || b.size === null || usedNorm.has(normalizeText(b.name))) {
            continue;
          }
          const arr = bySize.get(b.size) ?? [];
          arr.push(b);
          bySize.set(b.size, arr);
        }
        const validGroup = Array.from(bySize.values())
          .filter((arr) => arr.length >= 3)
          .sort(
            (a, b) =>
              a.slice(0, 3).reduce((sum, x) => sum + scoreCandidate(x, 'altar'), 0) -
              b.slice(0, 3).reduce((sum, x) => sum + scoreCandidate(x, 'altar'), 0),
          )[0];
        if (validGroup) {
          const picked = [...validGroup]
            .sort((a, b) => scoreCandidate(a, 'altar') - scoreCandidate(b, 'altar'))
            .slice(0, 3);
          nextAltar.server1 = picked[0]?.name ?? '';
          nextAltar.server2 = picked[1]?.name ?? '';
          nextAltar.thurifer = picked[2]?.name ?? '';
          picked.forEach((p) => markUsed(p.name));
          changed = true;
        } else {
          for (const kb of keptBros) markUsed(kb.name);
        }
      }
    } else {
      for (const f of altarFields) {
        if (nextAltar[f].trim()) continue;
        const currentKept = altarFields
          .map((af) => brothersByNorm.get(normalizeText(nextAltar[af])))
          .filter((b): b is Brother => Boolean(b));
        const hasH1 = currentKept.some((b) => b.year === 'H1');
        const hasH2 = currentKept.some((b) => b.year === 'H2');
        const candidates = activeEligible
          .filter((b) => b.group === targetGroup && !usedNorm.has(normalizeText(b.name)))
          .sort((a, b) => {
            const mixBonusA =
              schedule.weekType === 'novices' && yearMixEnabled && currentKept.length > 0
                ? (!hasH1 && a.year === 'H1') || (!hasH2 && a.year === 'H2')
                  ? -8
                  : 0
                : 0;
            const mixBonusB =
              schedule.weekType === 'novices' && yearMixEnabled && currentKept.length > 0
                ? (!hasH1 && b.year === 'H1') || (!hasH2 && b.year === 'H2')
                  ? -8
                  : 0
                : 0;
            return scoreCandidate(a, 'altar') + mixBonusA - (scoreCandidate(b, 'altar') + mixBonusB);
          });
        if (candidates[0]) {
          nextAltar[f] = candidates[0].name;
          markUsed(candidates[0].name);
          changed = true;
        }
      }
    }
  }

  // Reassign any Gifts slots that were cleared
  ([0, 1] as const).forEach((idx) => {
    const wasCleared = (schedule.gifts[idx] ?? '').trim() && !nextGifts[idx].trim();
    if (!wasCleared) return;
    const partnerName = nextGifts[idx === 0 ? 1 : 0];
    const partner = brothersByNorm.get(normalizeText(partnerName));
    const candidates = activeEligible
      .filter((b) => b.group === targetGroup && !usedNorm.has(normalizeText(b.name)))
      .sort((a, b) => {
        const diffA = partner && a.year === partner.year ? 2.2 : 0;
        const diffB = partner && b.year === partner.year ? 2.2 : 0;
        return scoreCandidate(a, 'gifts') + diffA - (scoreCandidate(b, 'gifts') + diffB);
      });
    if (candidates[0]) {
      nextGifts[idx] = candidates[0].name;
      markUsed(candidates[0].name);
      changed = true;
    }
  });

  // Fill any cleared OR empty Readers slots matching weekType, unique first, separated repeats only if unavoidable, zero automatic contradictions
  const readerLockedSlots = new Set<number>();
  const slotsNeedingFill: number[] = [];
  for (const rIdx of readerReplaceOrder) {
    const wasCleared = origReaders[rIdx].trim() && !nextReaders[rIdx].trim();
    const needsFill = wasCleared || (fillEmptyReaders && !nextReaders[rIdx].trim());
    if (needsFill) {
      slotsNeedingFill.push(rIdx);
    } else if (nextReaders[rIdx].trim()) {
      readerLockedSlots.add(rIdx);
    }
  }
  if (slotsNeedingFill.length > 0) {
    const usedServiceForReaders = new Set<string>();
    nextMass.forEach((r) => r.acolyte.trim() && usedServiceForReaders.add(normalizeText(r.acolyte)));
    if (nextAltar.server1.trim()) usedServiceForReaders.add(normalizeText(nextAltar.server1));
    if (nextAltar.server2.trim()) usedServiceForReaders.add(normalizeText(nextAltar.server2));
    if (nextAltar.thurifer.trim()) usedServiceForReaders.add(normalizeText(nextAltar.thurifer));
    nextGifts.forEach((g) => g.trim() && usedServiceForReaders.add(normalizeText(g)));

    const readersChanged = assignReadersWithSeparation({
      readers: nextReaders,
      slotsToFill: slotsNeedingFill,
      lockedSlots: readerLockedSlots,
      weekType: schedule.weekType,
      brothers,
      rules,
      usedServiceNorm: usedServiceForReaders,
      noContradictions,
      stats,
      diverseEnabled: true,
      seedOffset: 0,
      monIso: schedule.startDate,
      pairCost: () => 0,
    });
    if (readersChanged) {
      if (noContradictions) nextReaders.forEach(markUsed);
      changed = true;
    }
  }

  // Fill any cleared OR empty Next-Week Readers slots ("segunda parte", prayersOfTheFaithful[0..6])
  const usedNextReconcileNorm = new Set<string>(
    nextPrayers.map((r) => normalizeText(r)).filter(Boolean),
  );
  for (const rIdx of nextWeekReplaceOrder) {
    const wasCleared = origPrayers[rIdx].trim() && !nextPrayers[rIdx].trim();
    const needsFill = wasCleared || (fillEmptyReaders && !nextPrayers[rIdx].trim());
    if (!needsFill) continue;
    const strictPool = brothers.filter((b) => {
      const bNorm = normalizeText(b.name);
      if (usedNextReconcileNorm.has(bNorm)) return false;
      return (
        checkBrotherNextWeekReaderEligibility(b, rIdx, schedule.weekType, rules, brothers, {
          allowNoviceFallback: false,
        }) === null
      );
    });
    const pool =
      strictPool.length > 0
        ? strictPool
        : brothers.filter((b) => {
            const bNorm = normalizeText(b.name);
            if (usedNextReconcileNorm.has(bNorm)) return false;
            return (
              checkBrotherNextWeekReaderEligibility(b, rIdx, schedule.weekType, rules, brothers, {
                allowNoviceFallback: rIdx !== 1,
              }) === null
            );
          });
    const sorted = [...pool].sort((a, b) => {
      const scoreNext = (br: Brother) =>
        (usedNorm.has(normalizeText(br.name)) ? 6.5 : 0) +
        (stats.usageScores.get(br.name) ?? 0) * 0.7 +
        (stats.readerUsage.get(br.name) ?? 0) * 1.1 +
        (stats.readerDayHistory.get(`${br.name}::${rIdx}`) ?? 0) * 0.9 +
        (br.group === 'novice' && br.year === 'H2' ? -5.0 : 0);
      return scoreNext(a) - scoreNext(b);
    });
    if (sorted[0]) {
      nextPrayers[rIdx] = sorted[0].name;
      usedNextReconcileNorm.add(normalizeText(sorted[0].name));
      changed = true;
    }
  }

  // Fill any cleared OR empty Sunday Cross-Bearer slots with default cohort & taller-than-acolytes rule
  if (hasEmptyCrossBearerToFill || !nextCrossBearer[0].trim() || !nextCrossBearer[1].trim()) {
    const nextMonIso = formatIsoDate(addDays(parseIsoDate(schedule.startDate), 7));
    const nextWeekInHist = history.find((h) => h.startDate === nextMonIso);
    const sunGroups: [BrotherGroup, BrotherGroup] = [
      schedule.weekType === 'novices' ? 'novice' : 'humanist',
      nextWeekInHist
        ? nextWeekInHist.weekType === 'novices'
          ? 'novice'
          : 'humanist'
        : schedule.weekType === 'novices'
          ? 'humanist'
          : 'novice',
    ];
    const curAltarNames = [nextAltar.server1, nextAltar.server2, nextAltar.thurifer];
    const nextAltarNames = nextWeekInHist
      ? [
          nextWeekInHist.altarServers.server1,
          nextWeekInHist.altarServers.server2,
          nextWeekInHist.altarServers.thurifer,
        ]
      : [];
    const altarMaxSizes: [number | null, number | null] = [
      getAltarServersMaxSize(curAltarNames, brothersByNorm),
      nextWeekInHist
        ? getAltarServersMaxSize(nextAltarNames, brothersByNorm)
        : sunGroups[1] === 'humanist'
          ? (stats.lastHumanistAltarSize ?? 2)
          : null,
    ];
    ([0, 1] as const).forEach((slotIdx) => {
      if (nextCrossBearer[slotIdx].trim()) return;
      const avoid = new Set<string>(
        (slotIdx === 0 ? curAltarNames : nextAltarNames).map(normalizeText).filter(Boolean),
      );
      if (slotIdx === 1 && nextCrossBearer[0].trim()) {
        avoid.add(normalizeText(nextCrossBearer[0]));
      }
      const picked = pickDefaultSundayCrossBearer({
        expectedGroup: sunGroups[slotIdx],
        altarMaxSize: altarMaxSizes[slotIdx],
        brothers,
        excludedNorm,
        avoidNorm: avoid,
        preferUnusedNorm: slotIdx === 0 ? usedNorm : undefined,
        stats,
        monIso: schedule.startDate,
        slotIndex: slotIdx,
        seedOffset: 0,
      });
      if (picked) {
        nextCrossBearer[slotIdx] = picked;
        changed = true;
      }
    });
  }

  if (!changed) {
    return schedule;
  }

  return {
    ...schedule,
    massSchedule: nextMass,
    altarServers: nextAltar,
    gifts: nextGifts,
    readers: nextReaders,
    crossBearer: nextCrossBearer,
    ...(nextExtraCrossBearers ? { extraCrossBearers: nextExtraCrossBearers } : {}),
    prayersOfTheFaithful: nextPrayers,
    eucharisticHour: nextEucharisticHour,
  };
}

export function validateSchedule(
  schedule: WeeklySchedule,
  brothers: Brother[],
  chapels: ChapelSlot[],
  rules: LiturgicalRule[],
  priests: Priest[] = [],
): RuleViolation[] {
  const violations: RuleViolation[] = [];
  const byNorm = new Map(brothers.map((b) => [normalizeText(b.name), b]));
  const resolveBrother = (rawName: string): Brother | undefined => {
    const clean = rawName.trim();
    if (!clean) return undefined;
    const direct = byNorm.get(normalizeText(clean));
    if (direct) return direct;
    const canonical = resolveCanonicalBrotherName(clean, brothers);
    return canonical ? byNorm.get(normalizeText(canonical)) : undefined;
  };
  const chapelById = new Map(chapels.map((c) => [c.id, c]));
  const excludedAcolytes = getExcludedNames(brothers, rules);
  const excludedNorm = new Set(Array.from(excludedAcolytes).map(normalizeText));
  const inactivePriests = new Set(
    priests.filter((p) => !p.active).map((p) => normalizeText(p.name)),
  );
  const noAcolytePriests = new Set(
    priests.filter((p) => p.active && p.needsAcolyte === false).map((p) => normalizeText(p.name)),
  );

  const seenAssignments = new Map<string, { displayName: string; roles: string[] }>();
  const track = (name: string, role: string) => {
    const clean = name.trim();
    if (!clean) return;
    const br = resolveBrother(clean);
    const displayName = br?.name ?? clean;
    const key = normalizeText(displayName);
    const entry = seenAssignments.get(key) ?? { displayName, roles: [] };
    entry.roles.push(role);
    seenAssignments.set(key, entry);
  };

  // Validate Mass Schedule
  const priestMapByNorm = new Map(priests.map((p) => [normalizeText(p.name), p]));
  const mainRowForValidation = schedule.massSchedule.find((r) => {
    const s = chapelById.get(r.slotId);
    return Boolean(s?.isMainChapel || r.slotId === 'main-chapel-730');
  });
  const mainCelebrantNormVal =
    mainRowForValidation?.priest?.trim() &&
    mainRowForValidation.priest.trim().toLowerCase() !== 'open'
      ? normalizeText(mainRowForValidation.priest)
      : '';
  for (const row of schedule.massSchedule) {
    const slot = chapelById.get(row.slotId);
    const ac = row.acolyte.trim();
    if (!slot) continue;

    const rowPriestLower = row.priest.trim().toLowerCase();
    const rowPriestMissing = !rowPriestLower || rowPriestLower === 'open';
    const isMainRowVal = Boolean(slot.isMainChapel || row.slotId === 'main-chapel-730');
    const slotPriestObj = priestMapByNorm.get(normalizeText(row.priest));
    const slotPolicyVal = getSlotAcolytePolicy(slot);
    const effectiveNeedsAcolyte = resolveEffectiveSlotNeedsAcolyte(
      slot,
      row.priest,
      slotPriestObj,
    );
    const policy = resolveSlotPolicy(
      {
        ...slot,
        priest: row.priest,
        needsAcolyte: effectiveNeedsAcolyte,
        acolytePolicy: slotPolicyVal === 'always' ? 'always' : effectiveNeedsAcolyte ? 'assign' : 'none',
      },
      rules,
    );
    const label = `${slot.place.trim() || 'Oratory'} (${row.time} · ${row.priest})`;

    if (slot.isMainChapel && rowPriestMissing) {
      violations.push({
        id: `v-main-priest-missing-${row.slotId}`,
        severity: 'error',
        section: 'Mass Schedule',
        message: 'Main Chapel siempre debe tener un padre celebrante asignado.',
      });
    }

    if (
      !isMainRowVal &&
      !rowPriestMissing &&
      mainCelebrantNormVal &&
      normalizeText(row.priest) === mainCelebrantNormVal
    ) {
      violations.push({
        id: `v-main-priest-dup-${row.slotId}`,
        severity: 'error',
        section: 'Mass Schedule',
        message: `${row.priest} está en Capilla Principal esta semana y no puede celebrar en ${slot.place.trim() || 'Oratory'} (${row.time}); debe quedar en "Open".`,
      });
    }

    if (!rowPriestMissing && inactivePriests.has(normalizeText(row.priest))) {
      violations.push({
        id: `v-priest-inactive-${row.slotId}`,
        severity: 'warning',
        section: 'Priests',
        message: `${row.priest} está marcado como Ausente en Padres (${slot.place.trim() || 'Oratory'} ${row.time}).`,
      });
    }

    if (rowPriestMissing && !slot.isMainChapel) {
      continue;
    }

    if (noAcolytePriests.has(normalizeText(row.priest)) && slotPolicyVal !== 'always') {
      if (ac) {
        violations.push({
          id: `v-priest-no-acolyte-${row.slotId}`,
          severity: 'warning',
          section: 'Priests',
          message: `${row.priest} está activo sin necesidad de acólito (${slot.place.trim() || 'Oratory'} ${row.time}): debe quedar en blanco.`,
        });
        track(ac, label);
      }
      continue;
    }

    if (policy.leaveBlank && ac) {
      violations.push({
        id: `v-blank-${row.slotId}`,
        severity: 'error',
        section: 'Mass Schedule',
        message: `${label} debe permanecer en blanco según las reglas activas (actual: ${ac}).`,
      });
    }

    if (!policy.leaveBlank && !ac) {
      violations.push({
        id: `v-missing-${row.slotId}`,
        severity: 'warning',
        section: 'Mass Schedule',
        message: `Falta asignar acólito para ${label}.`,
      });
    }

    if (ac) {
      track(ac, label);
      const br = resolveBrother(ac);
      const canonicalAc = br?.name ?? ac;
      const priestObj = priestMapByNorm.get(normalizeText(row.priest));
      const priestMode = getEffectivePriestCohortMode(priestObj);
      const isOrdinary = isBrotherOrdinaryForPriest(canonicalAc, priestObj);
      const allowsAnyActiveGroup = priestMode === 'both';
      if (excludedNorm.has(normalizeText(canonicalAc)) && !isOrdinary) {
        violations.push({
          id: `v-excl-${row.slotId}`,
          severity: 'error',
          section: 'Mass Schedule',
          message: `${canonicalAc} está excluido de la columna Acolyte salvo petición expresa (${label}).`,
        });
      }
      if (
        !schedule.isHistorical &&
        priestMode === 'currents' &&
        priestObj?.ordinaryAcolytes?.length &&
        !isOrdinary
      ) {
        violations.push({
          id: `v-ord-${row.slotId}`,
          severity: 'warning',
          section: 'Mass Schedule',
          message: `${canonicalAc} no figura en los acólitos ordinarios (Currents) de ${priestObj.name} (${label}).`,
        });
      }
      if (
        !schedule.isHistorical &&
        (priestMode === 'novice' || priestMode === 'humanist') &&
        br &&
        br.group !== priestMode
      ) {
        const expectedLabel = priestMode === 'novice' ? 'novicios' : 'humanistas';
        violations.push({
          id: `v-priest-cohort-${row.slotId}`,
          severity: 'error',
          section: 'Priests',
          message: `${priestObj?.name ?? row.priest} tiene seleccionado ${expectedLabel} en Priests (${canonicalAc} es ${br.group === 'novice' ? 'novicio' : 'humanista'}).`,
        });
      }
      if (
        priestMode === null &&
        !isOrdinary &&
        !allowsAnyActiveGroup &&
        br &&
        policy.requiredGroup &&
        br.group !== policy.requiredGroup
      ) {
        const expectedLabel = policy.requiredGroup === 'novice' ? 'novicios' : 'humanistas';
        violations.push({
          id: `v-grp-${row.slotId}`,
          severity: 'error',
          section: 'Mass Schedule',
          message: `${label} requiere acólito del grupo de ${expectedLabel} (${canonicalAc} es ${br.group === 'novice' ? 'novicio' : 'humanista'}).`,
        });
      }
      if (policy.pinnedBrother && normalizeText(canonicalAc) !== normalizeText(policy.pinnedBrother)) {
        violations.push({
          id: `v-pin-${row.slotId}`,
          severity: 'warning',
          section: 'Mass Schedule',
          message: `Regla personalizada indica asignar a ${policy.pinnedBrother} en ${label}.`,
        });
      }
    }
  }

  // Validate Altar Servers
  const expectedWeekGroup: BrotherGroup = schedule.weekType === 'novices' ? 'novice' : 'humanist';
  const expectedWeekLabel = schedule.weekType === 'novices' ? 'novicios' : 'humanistas';
  const altarEntries = [
    { role: 'Altar Server 1', name: schedule.altarServers.server1 },
    { role: 'Altar Server 2', name: schedule.altarServers.server2 },
    { role: 'Thurifer', name: schedule.altarServers.thurifer },
  ];

  const altarBros: Brother[] = [];
  for (const item of altarEntries) {
    if (!item.name.trim()) {
      violations.push({
        id: `v-altar-empty-${item.role}`,
        severity: 'warning',
        section: 'Altar Servers',
        message: `Falta asignar hermano en ${item.role}.`,
      });
      continue;
    }
    const br = resolveBrother(item.name);
    const canonicalName = br?.name ?? item.name;
    track(canonicalName, item.role);
    if (excludedNorm.has(normalizeText(canonicalName))) {
      violations.push({
        id: `v-altar-excl-${item.role}`,
        severity: 'error',
        section: 'Altar Servers',
        message: `${canonicalName} solo puede asignarse si lo pides expresamente.`,
      });
    }
    if (br) {
      altarBros.push(br);
      if (br.group !== expectedWeekGroup) {
        violations.push({
          id: `v-altar-grp-${item.role}`,
          severity: 'error',
          section: 'Altar Servers',
          message: `${item.role} (${br.name}) debe pertenecer al grupo de ${expectedWeekLabel}.`,
        });
      }
    }
  }

  const sizeMatchEnabled = rules.find((r) => r.id === 'rule-altar-size-humanists')?.enabled ?? true;
  if (schedule.weekType === 'humanists' && sizeMatchEnabled && altarBros.length >= 2) {
    const sizes = new Set(altarBros.map((b) => b.size));
    if (sizes.size > 1) {
      const desc = altarBros.map((b) => `${b.name} (size ${b.size ?? '?'})`).join(', ');
      violations.push({
        id: 'v-altar-size',
        severity: 'error',
        section: 'Altar Servers',
        message: `En semana de humanistas todos los Altar Servers deben tener exactamente el mismo size: ${desc}.`,
      });
    }
  }

  const yearMixEnabled = rules.find((r) => r.id === 'rule-altar-year-novices')?.enabled ?? true;
  if (schedule.weekType === 'novices' && yearMixEnabled && altarBros.length === 3) {
    const years = new Set(altarBros.map((b) => b.year));
    if (years.size < 2) {
      violations.push({
        id: 'v-altar-year',
        severity: 'warning',
        section: 'Altar Servers',
        message: `En semana de novicios se debe procurar combinar H1 y H2 en Altar Servers (actualmente todos son ${altarBros[0].year}).`,
      });
    }
  }

  // Validate Gifts
  schedule.gifts.forEach((name, idx) => {
    const role = `Gifts ${idx + 1}`;
    if (!name.trim()) {
      violations.push({
        id: `v-gifts-empty-${idx}`,
        severity: 'warning',
        section: 'Gifts',
        message: `Falta asignar hermano en ${role}.`,
      });
      return;
    }
    const br = resolveBrother(name);
    const canonicalName = br?.name ?? name;
    track(canonicalName, role);
    if (excludedNorm.has(normalizeText(canonicalName))) {
      violations.push({
        id: `v-gifts-excl-${idx}`,
        severity: 'error',
        section: 'Gifts',
        message: `${canonicalName} solo puede asignarse si lo pides expresamente.`,
      });
    }
    if (br && br.group !== expectedWeekGroup) {
      violations.push({
        id: `v-gifts-grp-${idx}`,
        severity: 'error',
        section: 'Gifts',
        message: `${role} (${br.name}) debe pertenecer al grupo de ${expectedWeekLabel}.`,
      });
    }
  });

  // Validate Homilies (priests only, unlimited repeat eligibility, active & homilyEligible check)
  const priestByNorm = new Map(priests.map((p) => [normalizeText(p.name), p]));
  if (schedule.homilies && schedule.homilies.length > 0) {
    schedule.homilies.forEach((h, idx) => {
      const pName = h.priest.trim();
      const dStr = h.date.trim();
      if (!pName && !dStr) return;
      if (pName && !dStr) {
        violations.push({
          id: `v-homily-date-${h.id || idx}`,
          severity: 'warning',
          section: 'Homilies',
          message: `Falta indicar la fecha para la homilía de ${pName}.`,
        });
      }
      if (pName) {
        const matchedPriest = priestByNorm.get(normalizeText(pName));
        if (matchedPriest && !matchedPriest.active) {
          violations.push({
            id: `v-homily-inactive-${h.id || idx}`,
            severity: 'warning',
            section: 'Homilies',
            message: `${pName} está marcado como Ausente en Padres.`,
          });
        } else if (matchedPriest && matchedPriest.homilyEligible === false) {
          violations.push({
            id: `v-homily-ineligible-${h.id || idx}`,
            severity: 'warning',
            section: 'Homilies',
            message: `${pName} no está marcado como elegible en Padres → Homily.`,
          });
        }
      }
    });
  }

  // Validate Eucharistic Hour (only Humanists preach, no excluded brothers, no duplicate on both Thursdays)
  const ehHumanistsOnly = rules.find((r) => r.id === 'rule-eucharistic-hour-humanists')?.enabled ?? true;
  if (schedule.eucharisticHour) {
    schedule.eucharisticHour.forEach((name, idx) => {
      const clean = name.trim();
      if (!clean) return;
      const br = resolveBrother(clean);
      const canonical = br?.name ?? clean;
      if (excludedNorm.has(normalizeText(canonical))) {
        violations.push({
          id: `v-eh-excl-${idx}`,
          severity: 'error',
          section: 'Eucharistic Hour',
          message: `${canonical} está excluido y no puede realizar ningún acto litúrgico.`,
        });
      }
      if (ehHumanistsOnly && br && br.group !== 'humanist') {
        violations.push({
          id: `v-eh-group-${idx}`,
          severity: 'error',
          section: 'Eucharistic Hour',
          message: `Solo los humanistas pueden predicar la Hora Eucarística (${canonical} es novicio).`,
        });
      }
    });
    const eh0 = schedule.eucharisticHour[0]?.trim();
    const eh1 = schedule.eucharisticHour[1]?.trim();
    if (
      eh0 &&
      eh1 &&
      normalizeText(eh0) !== 't.b.d.' &&
      normalizeText(eh0) === normalizeText(eh1)
    ) {
      violations.push({
        id: 'v-eh-dup',
        severity: 'warning',
        section: 'Eucharistic Hour',
        message: `${eh0} aparece en ambos jueves de Eucharistic Hour.`,
      });
    }
  }

  // Validate Cross-Bearer & Extra Cross-Bearers exclusions + Sunday cohort/taller check
  const blankRuleEnabled = rules.find((r) => r.id === 'rule-blank-sections')?.enabled ?? true;
  const sundayAltarMaxSize = getAltarServersMaxSize(
    [schedule.altarServers.server1, schedule.altarServers.server2, schedule.altarServers.thurifer],
    byNorm,
  );
  (schedule.crossBearer ?? []).forEach((name, idx) => {
    const clean = name.trim();
    if (!clean) return;
    const br = resolveBrother(clean);
    const canonical = br?.name ?? clean;
    if (excludedNorm.has(normalizeText(canonical))) {
      violations.push({
        id: `v-cross-excl-${idx}`,
        severity: 'error',
        section: 'Cross-Bearer',
        message: `${canonical} está excluido y no puede hacer ningún acto litúrgico.`,
      });
    }
    if (idx === 0 && br && br.group !== expectedWeekGroup) {
      violations.push({
        id: `v-cross-grp-${idx}`,
        severity: 'error',
        section: 'Cross-Bearer',
        message: `El Cross-Bearer del primer domingo (${br.name}) debe pertenecer a ${expectedWeekLabel}.`,
      });
    }
    if (
      idx === 0 &&
      br &&
      blankRuleEnabled &&
      sundayAltarMaxSize !== null
    ) {
      const hasTaller = brothers.some(
        (b) =>
          b.active &&
          b.group === expectedWeekGroup &&
          !excludedNorm.has(normalizeText(b.name)) &&
          b.size !== null &&
          b.size > sundayAltarMaxSize,
      );
      if (hasTaller && (br.size === null || br.size <= sundayAltarMaxSize)) {
        violations.push({
          id: `v-cross-height-${idx}`,
          severity: 'warning',
          section: 'Cross-Bearer',
          message: `El Cross-Bearer (${br.name}, size ${br.size ?? '?'}) debe ser más alto que los acólitos (size > ${sundayAltarMaxSize}).`,
        });
      }
    }
  });
  (schedule.extraCrossBearers ?? []).forEach((entry, idx) => {
    const clean = entry.brother.trim();
    if (!clean) return;
    const br = resolveBrother(clean);
    const canonical = br?.name ?? clean;
    if (excludedNorm.has(normalizeText(canonical))) {
      violations.push({
        id: `v-extra-cross-excl-${entry.id || idx}`,
        severity: 'error',
        section: 'Cross-Bearer',
        message: `${canonical} está excluido y no puede hacer ningún acto litúrgico.`,
      });
    }
  });

  const noContradictions =
    rules.find((r) => r.id === 'rule-no-contradictory-roles')?.enabled ?? true;

  const nextWeekSeen = new Map<string, { displayName: string; days: string[] }>();
  Array.from({ length: 8 }, (_, i) => schedule.prayersOfTheFaithful?.[i] ?? '').forEach(
    (name, idx) => {
      const clean = name.trim();
      const label = READER_DAY_LABELS[idx] ?? `Día ${idx + 1}`;
      if (!clean) {
        violations.push({
          id: `v-next-reader-empty-${idx}`,
          severity: 'warning',
          section: 'Readers (2nd Section)',
          message: `Falta asignar lector de la segunda parte para ${label}.`,
        });
        return;
      }
      const br = resolveBrother(clean);
      if (br) {
        const err = checkBrotherNextWeekReaderEligibility(
          br,
          idx,
          schedule.weekType,
          rules,
          brothers,
          { allowNoviceFallback: idx !== 1 },
        );
        if (err) {
          violations.push({
            id: `v-next-reader-elig-${idx}`,
            severity: 'error',
            section: 'Readers (2nd Section)',
            message: `${label}: ${err}`,
          });
        }
      }
      const displayName = br?.name ?? clean;
      const key = normalizeText(displayName);
      const entry = nextWeekSeen.get(key) ?? { displayName, days: [] };
      entry.days.push(label);
      nextWeekSeen.set(key, entry);
    },
  );
  if (
    schedule.prayersOfTheFaithful?.[6]?.trim() &&
    schedule.prayersOfTheFaithful?.[7]?.trim() &&
    normalizeText(resolveBrother(schedule.prayersOfTheFaithful[6])?.name ?? schedule.prayersOfTheFaithful[6]) ===
      normalizeText(resolveBrother(schedule.prayersOfTheFaithful[7])?.name ?? schedule.prayersOfTheFaithful[7])
  ) {
    violations.push({
      id: 'v-next-reader-sunday-same',
      severity: 'error',
      section: 'Readers (2nd Section)',
      message: `${schedule.prayersOfTheFaithful[6]} aparece como primer y segundo lector (*) el mismo domingo en la segunda parte.`,
    });
  }
  if (noContradictions) {
    for (const { displayName, days } of nextWeekSeen.values()) {
      if (days.length > 1) {
        violations.push({
          id: `v-next-reader-dup-${displayName}`,
          severity: 'error',
          section: 'Readers (2nd Section)',
          message: `${displayName} aparece repetido en la segunda parte de lectores (${days.join(', ')}).`,
        });
      }
    }
  }

  // Validate Readers vs Acolytes, weekType group, language rules, H2 novice Tuesday rule, Sunday 2nd reader (*) & singing

  const readersList = Array.from({ length: 8 }, (_, i) => schedule.readers?.[i] ?? '');
  const readerSeen = new Map<string, { displayName: string; days: string[] }>();
  readersList.forEach((name, idx) => {
    const clean = name.trim();
    const label = READER_DAY_LABELS[idx] ?? `Día ${idx + 1}`;
    if (!clean) {
      violations.push({
        id: `v-reader-empty-${idx}`,
        severity: 'warning',
        section: 'Readers',
        message: `Falta asignar lector para ${label}.`,
      });
      return;
    }
    const br = resolveBrother(clean);
    if (br) {
      const eligibilityErr = checkBrotherReaderEligibility(
        br,
        idx,
        schedule.weekType,
        rules,
        brothers,
        { allowNoviceFallback: schedule.weekType === 'novices' && idx !== 1 },
      );
      if (eligibilityErr) {
        violations.push({
          id: `v-reader-elig-${idx}`,
          severity: 'error',
          section: 'Readers',
          message: `${label}: ${eligibilityErr}`,
        });
      }
    }
    const displayName = br?.name ?? clean;
    const key = normalizeText(displayName);
    const entry = readerSeen.get(key) ?? { displayName, days: [] };
    entry.days.push(label);
    readerSeen.set(key, entry);
  });

  if (
    readersList[6].trim() &&
    readersList[7].trim() &&
    normalizeText(resolveBrother(readersList[6])?.name ?? readersList[6]) ===
      normalizeText(resolveBrother(readersList[7])?.name ?? readersList[7])
  ) {
    violations.push({
      id: 'v-reader-sunday-same',
      severity: 'error',
      section: 'Readers (Sunday)',
      message: `${readersList[6]} aparece como primer y segundo lector (*) el mismo domingo.`,
    });
  }

  if (noContradictions) {
    for (const [key, { displayName, days }] of readerSeen.entries()) {
      const acolyteEntry = seenAssignments.get(key);
      if (acolyteEntry && acolyteEntry.roles.length > 0) {
        violations.push({
          id: `v-contradiction-reader-${displayName}`,
          severity: 'error',
          section: 'Contradiction: Reader / Acolyte',
          message: `${displayName} no puede ser lector (${days.join(', ')}) y acólito (${acolyteEntry.roles.join(', ')}) al mismo tiempo.`,
        });
      }
    }
  }

  // Check contradictory duplicate assignments across Mass Schedule Acolyte, Altar Servers & Gifts
  for (const { displayName, roles } of seenAssignments.values()) {
    if (roles.length > 1) {
      violations.push({
        id: `v-dup-${displayName}`,
        severity: noContradictions ? 'error' : 'warning',
        section: 'Weekly Rotation',
        message: `${displayName} aparece asignado ${roles.length} veces en roles de acólito incompatibles (${roles.join(' y ')}).`,
      });
    }
  }

  return violations;
}

export function repairWeeklySchedule(
  schedule: WeeklySchedule,
  brothers: Brother[],
  chapels: ChapelSlot[],
  rules: LiturgicalRule[],
  priests: Priest[] = [],
  history: WeeklySchedule[] = [],
  serviceAdjustments: ServiceAdjustment[] = [],
): WeeklySchedule {
  const repaired = reconcileScheduleWithRoster(
    schedule,
    brothers,
    chapels,
    rules,
    priests,
    history,
    { fillEmptyReaders: true, resolveContradictions: true },
    serviceAdjustments,
  );
  return {
    ...repaired,
    updatedAtIso: new Date().toISOString(),
  };
}

export interface WeeklyUsageSlot {
  target: AssignmentTarget;
  label: string;
  currentName: string;
}

const WEEKLY_READER_LABELS = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun 1st',
  'Sun 2nd',
];

export function formatWeeklyTargetLabel(
  target: AssignmentTarget,
  schedule: WeeklySchedule,
  chapels: ChapelSlot[] = [],
): string {
  switch (target.section) {
    case 'acolyte': {
      const row = schedule.massSchedule.find((r) => r.slotId === target.slotId);
      const slot = chapels.find((c) => c.id === target.slotId);
      const place = row?.place?.trim() || slot?.place?.trim() || 'Oratory';
      const time = row?.time?.trim() || slot?.time?.trim() || '';
      const priest = row?.priest?.trim() || '';
      return `Acólito · ${place}${time ? ` (${time})` : ''}${priest ? ` · ${priest}` : ''}`;
    }
    case 'altarServer': {
      const map: Record<'server1' | 'server2' | 'thurifer', string> = {
        server1: 'Altar Server 1',
        server2: 'Altar Server 2',
        thurifer: 'Thurifer',
      };
      return map[target.field];
    }
    case 'gifts':
      return `Gifts ${target.index + 1}`;
    case 'crossBearer':
      return target.index === 0 ? 'Cross-Bearer (Sun)' : 'Cross-Bearer (2)';
    case 'reader':
      return `Reading · ${WEEKLY_READER_LABELS[target.dayIndex] ?? `Day ${target.dayIndex + 1}`}`;
    case 'prayersOfTheFaithful':
      return `Prayers · ${WEEKLY_READER_LABELS[target.dayIndex] ?? `Day ${target.dayIndex + 1}`}`;
    case 'eucharisticHour':
      return `Eucharistic Hour ${target.index + 1}`;
  }
}

export function isSameWeeklyTarget(a: AssignmentTarget, b: AssignmentTarget): boolean {
  if (a.section !== b.section) return false;
  if (a.section === 'acolyte' && b.section === 'acolyte') return a.slotId === b.slotId;
  if (a.section === 'altarServer' && b.section === 'altarServer') return a.field === b.field;
  if (a.section === 'gifts' && b.section === 'gifts') return a.index === b.index;
  if (a.section === 'crossBearer' && b.section === 'crossBearer') return a.index === b.index;
  if (a.section === 'eucharisticHour' && b.section === 'eucharisticHour') return a.index === b.index;
  if (a.section === 'reader' && b.section === 'reader') return a.dayIndex === b.dayIndex;
  if (a.section === 'prayersOfTheFaithful' && b.section === 'prayersOfTheFaithful') {
    return a.dayIndex === b.dayIndex;
  }
  return false;
}

function resolveBrotherRecord(
  rawName: string,
  brothers: Brother[],
  byNorm: Map<string, Brother>,
): Brother | undefined {
  const clean = rawName.trim();
  if (!clean) return undefined;
  const direct = byNorm.get(normalizeText(clean));
  if (direct) return direct;
  const canonical = resolveCanonicalBrotherName(clean, brothers);
  return canonical ? byNorm.get(normalizeText(canonical)) : undefined;
}

export function findWeeklyBrotherUsages(
  schedule: WeeklySchedule,
  brotherName: string,
  excludeTarget: AssignmentTarget | null,
  brothers: Brother[],
  chapels: ChapelSlot[] = [],
): WeeklyUsageSlot[] {
  const clean = brotherName.trim();
  if (!clean) return [];
  const byNorm = new Map(brothers.map((b) => [normalizeText(b.name), b]));
  const canonNorm = (raw: string): string => {
    const t = raw.trim();
    if (!t) return '';
    const r = resolveBrotherRecord(t, brothers, byNorm);
    return normalizeText(r?.name ?? t);
  };
  const targetNorm = canonNorm(clean);
  if (!targetNorm) return [];

  const found: WeeklyUsageSlot[] = [];
  const pushIfMatch = (target: AssignmentTarget, rawName: string) => {
    if (!rawName.trim()) return;
    if (excludeTarget && isSameWeeklyTarget(target, excludeTarget)) return;
    if (canonNorm(rawName) === targetNorm) {
      found.push({
        target,
        label: formatWeeklyTargetLabel(target, schedule, chapels),
        currentName: rawName,
      });
    }
  };

  for (const r of schedule.massSchedule) {
    pushIfMatch({ section: 'acolyte', slotId: r.slotId }, r.acolyte);
  }
  pushIfMatch({ section: 'altarServer', field: 'server1' }, schedule.altarServers.server1);
  pushIfMatch({ section: 'altarServer', field: 'server2' }, schedule.altarServers.server2);
  pushIfMatch({ section: 'altarServer', field: 'thurifer' }, schedule.altarServers.thurifer);
  pushIfMatch({ section: 'gifts', index: 0 }, schedule.gifts[0] ?? '');
  pushIfMatch({ section: 'gifts', index: 1 }, schedule.gifts[1] ?? '');
  if (schedule.crossBearer) {
    pushIfMatch({ section: 'crossBearer', index: 0 }, schedule.crossBearer[0] ?? '');
    pushIfMatch({ section: 'crossBearer', index: 1 }, schedule.crossBearer[1] ?? '');
  }
  if (schedule.eucharisticHour) {
    pushIfMatch({ section: 'eucharisticHour', index: 0 }, schedule.eucharisticHour[0] ?? '');
    pushIfMatch({ section: 'eucharisticHour', index: 1 }, schedule.eucharisticHour[1] ?? '');
  }
  (schedule.readers ?? []).forEach((r, idx) => {
    pushIfMatch({ section: 'reader', dayIndex: idx }, r);
  });
  (schedule.prayersOfTheFaithful ?? []).forEach((p, idx) => {
    pushIfMatch({ section: 'prayersOfTheFaithful', dayIndex: idx }, p);
  });

  return found;
}

export function applyWeeklyTargetValue(
  schedule: WeeklySchedule,
  target: AssignmentTarget,
  value: string,
): WeeklySchedule {
  switch (target.section) {
    case 'acolyte':
      return {
        ...schedule,
        massSchedule: schedule.massSchedule.map((r) =>
          r.slotId === target.slotId ? { ...r, acolyte: value } : r,
        ),
      };
    case 'altarServer':
      return {
        ...schedule,
        altarServers: { ...schedule.altarServers, [target.field]: value },
      };
    case 'gifts': {
      const next: [string, string] = [schedule.gifts[0] ?? '', schedule.gifts[1] ?? ''];
      next[target.index] = value;
      return { ...schedule, gifts: next };
    }
    case 'crossBearer': {
      const next: [string, string] = [
        schedule.crossBearer?.[0] ?? '',
        schedule.crossBearer?.[1] ?? '',
      ];
      next[target.index] = value;
      return { ...schedule, crossBearer: next };
    }
    case 'eucharisticHour': {
      const next: [string, string] = [
        schedule.eucharisticHour?.[0] ?? '',
        schedule.eucharisticHour?.[1] ?? '',
      ];
      next[target.index] = value;
      return { ...schedule, eucharisticHour: next };
    }
    case 'reader': {
      const next = Array.from({ length: 8 }, (_, i) => schedule.readers?.[i] ?? '');
      next[target.dayIndex] = value;
      return { ...schedule, readers: next };
    }
    case 'prayersOfTheFaithful': {
      const next = Array.from(
        { length: 8 },
        (_, i) => schedule.prayersOfTheFaithful?.[i] ?? '',
      );
      next[target.dayIndex] = value;
      return { ...schedule, prayersOfTheFaithful: next };
    }
  }
}

export function getWeeklySlotReplacementOptions(
  schedule: WeeklySchedule,
  target: AssignmentTarget,
  brothers: Brother[],
  chapels: ChapelSlot[],
  rules: LiturgicalRule[],
  priests: Priest[] = [],
  blockedNorms: Set<string> = new Set(),
): Brother[] {
  const active = brothers.filter((b) => b.active);
  const byNorm = new Map(brothers.map((b) => [normalizeText(b.name), b]));
  return active.filter((b) => {
    const rec = resolveBrotherRecord(b.name, brothers, byNorm);
    if (blockedNorms.has(normalizeText(rec?.name ?? b.name))) return false;
    const conflict = findAssignmentConflict(
      schedule,
      target,
      b.name,
      rules,
      brothers,
      chapels,
      false,
      priests,
    );
    return conflict === null;
  });
}

export function resolveWeeklyConflictAuto(
  schedule: WeeklySchedule,
  keepTarget: AssignmentTarget,
  brotherName: string,
  conflictTargets: AssignmentTarget[],
  brothers: Brother[],
  chapels: ChapelSlot[],
  rules: LiturgicalRule[],
  priests: Priest[] = [],
): {
  schedule: WeeklySchedule;
  replacements: Array<{ label: string; replacement: string }>;
} {
  const byNorm = new Map(brothers.map((b) => [normalizeText(b.name), b]));
  const keepNorm = normalizeText(
    resolveBrotherRecord(brotherName, brothers, byNorm)?.name ?? brotherName,
  );
  let working = applyWeeklyTargetValue(schedule, keepTarget, brotherName);
  for (const t of conflictTargets) {
    working = applyWeeklyTargetValue(working, t, '');
  }
  const replacements: Array<{ label: string; replacement: string }> = [];
  for (const t of conflictTargets) {
    const options = getWeeklySlotReplacementOptions(
      working,
      t,
      brothers,
      chapels,
      rules,
      priests,
      new Set([keepNorm]),
    );
    const chosen = options[0]?.name ?? '';
    working = applyWeeklyTargetValue(working, t, chosen);
    replacements.push({
      label: formatWeeklyTargetLabel(t, working, chapels),
      replacement: chosen,
    });
  }
  return { schedule: working, replacements };
}
