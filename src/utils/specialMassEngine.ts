import {
  Brother,
  BrotherGroup,
  LiturgicalRule,
  SpecialMassDay,
  SpecialMassGroup,
  SpecialMassSchedule,
  SpecialMassViolation,
} from '../types/liturgy';
import { addDays, formatIsoDate, parseIsoDate } from './liturgicalCalendar';
import { canBrotherRead, formatSheetName } from './schedulerEngine';
import { normalizeLiturgyName, resolveCanonicalBrotherName } from './serviceStats';

const WEEKDAYS_EN = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function inferSpecialGroupCohort(group: Pick<SpecialMassGroup, 'id' | 'label' | 'cohort'>): BrotherGroup {
  if (/novic/i.test(group.id) || /novic/i.test(group.label)) {
    return 'novice';
  }
  if (/humanist/i.test(group.id) || /humanist/i.test(group.label)) {
    return 'humanist';
  }
  return group.cohort === 'novice' ? 'novice' : 'humanist';
}

export function createDefaultSpecialMassGroups(): SpecialMassGroup[] {
  return [
    { id: 'g1-humanistas', code: 'G1', label: 'G1 Humanistas', cohort: 'humanist', acolytes: ['', ''] },
    { id: 'g2-humanistas', code: 'G2', label: 'G2 Humanistas', cohort: 'humanist', acolytes: ['', ''] },
    { id: 'g3-humanistas', code: 'G3', label: 'G3 Humanistas', cohort: 'humanist', acolytes: ['', ''] },
    { id: 'g1-novicios', code: 'G1', label: 'G1 Novicios', cohort: 'novice', acolytes: ['', ''] },
    { id: 'g2-novicios', code: 'G2', label: 'G2 Novicios', cohort: 'novice', acolytes: ['', ''] },
    { id: 'g3-novicios', code: 'G3', label: 'G3 Novicios', cohort: 'novice', acolytes: ['', ''] },
  ];
}

export function buildSpecialMassDaysRange(
  startIso: string,
  endIso: string,
  defaultGroupId = 'g1-humanistas',
): SpecialMassDay[] {
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  const days: SpecialMassDay[] = [];
  let cursor = start;
  let guard = 0;

  while (cursor.getTime() <= end.getTime() && guard < 45) {
    const isoDate = formatIsoDate(cursor);
    const dayOfWeek = cursor.getUTCDay();
    const isSunday = dayOfWeek === 0;
    days.push({
      isoDate,
      dayNumber: cursor.getUTCDate(),
      weekdayLabel: WEEKDAYS_EN[dayOfWeek] ?? 'Day',
      groupId: defaultGroupId,
      reader1: '',
      ...(isSunday ? { reader2: '' } : {}),
      gifts: ['', ''],
      crossBearer: '',
      thurifer: '',
    });
    cursor = addDays(cursor, 1);
    guard += 1;
  }

  return days;
}

export function getSpecialExcludedNormSet(
  brothers: Brother[],
  rules: LiturgicalRule[],
): Set<string> {
  const excluded = new Set<string>();
  const exclusionEnabled =
    rules.find((r) => r.id === 'rule-acolyte-exclusions')?.enabled ?? true;
  if (exclusionEnabled) {
    for (const b of brothers) {
      if (b.excludeFromAcolyte) {
        excluded.add(normalizeLiturgyName(b.name));
      }
    }
  }
  for (const r of rules) {
    if (r.enabled && r.category === 'acolyte_exclusion' && r.targetBrotherName) {
      excluded.add(normalizeLiturgyName(r.targetBrotherName));
    }
  }
  return excluded;
}

export function isAltarSizeRuleEnabled(rules: LiturgicalRule[]): boolean {
  return rules.find((r) => r.id === 'rule-altar-size-humanists')?.enabled ?? true;
}

export function isNoContradictionsRuleEnabled(rules: LiturgicalRule[]): boolean {
  return rules.find((r) => r.id === 'rule-no-contradictory-roles')?.enabled ?? true;
}

export function isNovicesTuesdayRuleEnabled(rules: LiturgicalRule[]): boolean {
  return rules.find((r) => r.id === 'rule-novices-tuesday-only')?.enabled ?? true;
}

export function getHumanistGroupSize(
  group: SpecialMassGroup | undefined,
  brothers: Brother[],
): number | null {
  if (!group || group.cohort !== 'humanist') return null;
  for (const raw of group.acolytes) {
    if (!raw.trim()) continue;
    const canon = resolveCanonicalBrotherName(raw, brothers) ?? raw;
    const bro = brothers.find(
      (b) => normalizeLiturgyName(b.name) === normalizeLiturgyName(canon),
    );
    if (bro && bro.size !== null) return bro.size;
  }
  return null;
}

export function findSpecialGroupAcolyteConflict(
  group: SpecialMassGroup,
  slotIdx: 0 | 1,
  brotherName: string,
  brothers: Brother[],
  rules: LiturgicalRule[],
): string | null {
  const clean = brotherName.trim();
  if (!clean) return null;

  const resolved = resolveCanonicalBrotherName(clean, brothers) ?? clean;
  const norm = normalizeLiturgyName(resolved);
  const bro = brothers.find((b) => normalizeLiturgyName(b.name) === norm);

  if (!bro) return `${clean} no está en el directorio oficial.`;
  if (!bro.active) return `${bro.name} está marcado como ausente.`;
  if (bro.group !== group.cohort) {
    return `${group.label} solo acepta ${group.cohort === 'novice' ? 'Novicios' : 'Humanistas'}.`;
  }

  const excluded = getSpecialExcludedNormSet(brothers, rules);
  if (excluded.has(norm)) {
    return `${bro.name} está excluido de acólito (Sacristán / Organista).`;
  }

  const otherRaw = group.acolytes[slotIdx === 0 ? 1 : 0];
  if (otherRaw.trim()) {
    const otherCanon = resolveCanonicalBrotherName(otherRaw, brothers) ?? otherRaw;
    if (normalizeLiturgyName(otherCanon) === norm) {
      return `${bro.name} ya es el otro acólito de ${group.label}.`;
    }
    if (group.cohort === 'humanist' && isAltarSizeRuleEnabled(rules)) {
      const otherBro = brothers.find(
        (b) => normalizeLiturgyName(b.name) === normalizeLiturgyName(otherCanon),
      );
      if (otherBro && otherBro.size !== null && bro.size !== otherBro.size) {
        return `Regla de tamaños: ${bro.name} (size ${bro.size ?? '?'}) debe coincidir con ${otherBro.name} (size ${otherBro.size}).`;
      }
    }
  }

  return null;
}

export type SpecialDayRoleTarget =
  | 'reader1'
  | 'reader2'
  | 'gift0'
  | 'gift1'
  | 'crossBearer'
  | 'thurifer';

export function findSpecialMassDayConflict(
  schedule: SpecialMassSchedule,
  day: SpecialMassDay,
  target: SpecialDayRoleTarget,
  brotherName: string,
  brothers: Brother[],
  rules: LiturgicalRule[],
): string | null {
  const clean = brotherName.trim();
  if (!clean) return null;

  const resolved = resolveCanonicalBrotherName(clean, brothers) ?? clean;
  const norm = normalizeLiturgyName(resolved);
  const bro = brothers.find((b) => normalizeLiturgyName(b.name) === norm);

  if (!bro) {
    return `${clean} no se encuentra en el directorio oficial.`;
  }
  if (!bro.active) {
    return `${bro.name} está marcado como ausente.`;
  }

  const group = schedule.groups.find((g) => g.id === day.groupId);

  const excluded = getSpecialExcludedNormSet(brothers, rules);
  const isReaderRole = target === 'reader1' || target === 'reader2';
  if (isReaderRole) {
    if (excluded.has(norm) && !canBrotherRead(bro)) {
      return `${bro.name} está excluido y no tiene activado "Read".`;
    }
    if (
      day.weekdayLabel.toLowerCase() === 'tuesday' &&
      isNovicesTuesdayRuleEnabled(rules) &&
      bro.group === 'novice' &&
      bro.year !== 'H2'
    ) {
      return `Regla de martes: entre novicios solo leen los de H2 (${bro.name} es H1). Puedes desligar esta regla para este documento.`;
    }
  } else if (excluded.has(norm)) {
    return `${bro.name} está excluido de acolitar/ofrendas/cruz/turiferario.`;
  }

  // Size rule: if Humanist group acolytes have a defined size and Thurifer is Humanist, enforce exact size match
  // (Novices have size: null and can serve as Thurifer with any group)
  if (
    target === 'thurifer' &&
    group?.cohort === 'humanist' &&
    bro.group === 'humanist' &&
    isAltarSizeRuleEnabled(rules)
  ) {
    const groupSize = getHumanistGroupSize(group, brothers);
    if (groupSize !== null && bro.size !== groupSize) {
      return `Regla de tamaños: con ${group.label} (size ${groupSize}), un turiferario humanista debe tener size ${groupSize} (o puedes elegir un novicio).`;
    }
  }

  // Cannot hold two roles on the same day unless rule-no-contradictory-roles is unlinked/paused
  if (isNoContradictionsRuleEnabled(rules)) {
    const dayRoles: Array<{ roleKey: string; label: string; value: string }> = [
      { roleKey: 'acolyte0', label: 'Acólito 1 del grupo', value: group?.acolytes[0] ?? '' },
      { roleKey: 'acolyte1', label: 'Acólito 2 del grupo', value: group?.acolytes[1] ?? '' },
      { roleKey: 'reader1', label: 'Lector 1', value: day.reader1 },
      { roleKey: 'reader2', label: 'Lector 2', value: day.reader2 ?? '' },
      { roleKey: 'gift0', label: 'Ofrendas 1', value: day.gifts[0] },
      { roleKey: 'gift1', label: 'Ofrendas 2', value: day.gifts[1] },
      { roleKey: 'crossBearer', label: 'Cross-Bearer', value: day.crossBearer },
      { roleKey: 'thurifer', label: 'Thurifer', value: day.thurifer },
    ];

    for (const r of dayRoles) {
      if (r.roleKey === target) continue;
      if (!r.value.trim()) continue;
      const rResolved = resolveCanonicalBrotherName(r.value, brothers) ?? r.value;
      if (normalizeLiturgyName(rResolved) === norm) {
        return `${bro.name} ya está asignado como ${r.label} ese día.`;
      }
    }
  }

  return null;
}

export function generateSpecialMassSchedule(
  schedule: SpecialMassSchedule,
  brothers: Brother[],
  rules: LiturgicalRule[],
  seedOffset = 0,
  preserveExistingGroups = false,
  priorSchedules: SpecialMassSchedule[] = [],
): SpecialMassSchedule {
  const activeBrothers = brothers.filter((b) => b.active);
  const excluded = getSpecialExcludedNormSet(brothers, rules);
  const sizeRuleEnabled = isAltarSizeRuleEnabled(rules);
  const noContradictions = isNoContradictionsRuleEnabled(rules);
  const novicesTuesdayRule = isNovicesTuesdayRuleEnabled(rules);

  // Build historical rotation load from prior Special Mass programs (General + Folder history)
  const historyRoleCount = new Map<string, number>();
  const historyAcolyteGroupCount = new Map<string, number>();
  const bumpHist = (map: Map<string, number>, rawName: string, weight = 1) => {
    const clean = rawName.trim();
    if (!clean) return;
    const canon = resolveCanonicalBrotherName(clean, brothers) ?? clean;
    const n = normalizeLiturgyName(canon);
    if (!n) return;
    map.set(n, (map.get(n) ?? 0) + weight);
  };

  for (const prev of priorSchedules) {
    if (prev.id === schedule.id) continue;
    const prevGrpMap = new Map(prev.groups.map((g) => [g.id, g]));
    for (const g of prev.groups) {
      g.acolytes.forEach((a) => bumpHist(historyAcolyteGroupCount, a, 1));
    }
    for (const d of prev.days) {
      const grp = prevGrpMap.get(d.groupId);
      grp?.acolytes.forEach((a) => bumpHist(historyRoleCount, a, 1));
      bumpHist(historyRoleCount, d.reader1, 1);
      if (d.reader2) bumpHist(historyRoleCount, d.reader2, 1);
      bumpHist(historyRoleCount, d.gifts[0], 1);
      bumpHist(historyRoleCount, d.gifts[1], 1);
      bumpHist(historyRoleCount, d.crossBearer, 1);
      bumpHist(historyRoleCount, d.thurifer, 1);
    }
  }

  const sortPoolByGroupHistory = (list: Brother[], offset: number): Brother[] => {
    return [...list].sort((a, b) => {
      const cA = historyAcolyteGroupCount.get(normalizeLiturgyName(a.name)) ?? 0;
      const cB = historyAcolyteGroupCount.get(normalizeLiturgyName(b.name)) ?? 0;
      if (cA !== cB) return cA - cB;
      return ((a.name.length + offset) % 7) - ((b.name.length + offset) % 7);
    });
  };

  const assignGroupAcolytes = (groups: SpecialMassGroup[]): SpecialMassGroup[] => {
    const usedByCohort: Record<BrotherGroup, Set<string>> = {
      humanist: new Set(),
      novice: new Set(),
    };

    const nextGroups = groups.map((g) => ({
      ...g,
      cohort: inferSpecialGroupCohort(g),
      acolytes: [...g.acolytes] as [string, string],
    }));

    if (preserveExistingGroups) {
      for (const g of nextGroups) {
        g.acolytes.forEach((a) => {
          const r = resolveCanonicalBrotherName(a, brothers) ?? a;
          const n = normalizeLiturgyName(r);
          if (!n) return;
          const bro = activeBrothers.find((b) => normalizeLiturgyName(b.name) === n);
          if (bro && bro.group === g.cohort && !excluded.has(n)) {
            usedByCohort[g.cohort].add(n);
          }
        });
      }
    }

    const pickAcolytePair = (
      cohort: BrotherGroup,
      groupIdx: number,
      pinnedFirst?: Brother,
    ): [string, string] => {
      const validPinned =
        pinnedFirst && pinnedFirst.group === cohort ? pinnedFirst : undefined;
      const eligible = activeBrothers.filter(
        (b) => b.group === cohort && !excluded.has(normalizeLiturgyName(b.name)),
      );
      const pool =
        eligible.length >= 2
          ? eligible
          : activeBrothers.filter((b) => b.group === cohort);
      if (pool.length === 0) return ['', ''];

      if (cohort === 'humanist' && sizeRuleEnabled) {
        if (validPinned && validPinned.size !== null) {
          const sameSizeUnused = sortPoolByGroupHistory(
            pool.filter(
              (b) =>
                b.id !== validPinned.id &&
                b.size === validPinned.size &&
                !usedByCohort.humanist.has(normalizeLiturgyName(b.name)),
            ),
            seedOffset + groupIdx,
          );
          const sameSizeAny = sortPoolByGroupHistory(
            pool.filter(
              (b) => b.id !== validPinned.id && b.size === validPinned.size,
            ),
            seedOffset + groupIdx,
          );
          const partner = sameSizeUnused[0] ?? sameSizeAny[0];
          if (partner) {
            usedByCohort.humanist.add(normalizeLiturgyName(partner.name));
            return [validPinned.name, partner.name];
          }
        }

        // Group unused eligible Humanists by exact size
        const bySize = new Map<number, Brother[]>();
        for (const b of pool) {
          if (b.size === null || usedByCohort.humanist.has(normalizeLiturgyName(b.name))) {
            continue;
          }
          const arr = bySize.get(b.size) ?? [];
          arr.push(b);
          bySize.set(b.size, arr);
        }
        let sizeBuckets = Array.from(bySize.entries()).filter(
          ([, list]) => list.length >= 2,
        );
        if (sizeBuckets.length === 0) {
          const fallbackBySize = new Map<number, Brother[]>();
          for (const b of pool) {
            if (b.size === null) continue;
            const arr = fallbackBySize.get(b.size) ?? [];
            arr.push(b);
            fallbackBySize.set(b.size, arr);
          }
          sizeBuckets = Array.from(fallbackBySize.entries()).filter(
            ([, list]) => list.length >= 2,
          );
        }

        if (sizeBuckets.length > 0) {
          const [, rawList] =
            sizeBuckets[(seedOffset + groupIdx) % sizeBuckets.length];
          const list = sortPoolByGroupHistory(rawList, seedOffset + groupIdx);
          const b0 = list[(seedOffset + groupIdx) % list.length];
          const b1 = list.find((b) => b.id !== b0.id) ?? list[0];
          usedByCohort.humanist.add(normalizeLiturgyName(b0.name));
          usedByCohort.humanist.add(normalizeLiturgyName(b1.name));
          return [b0.name, b1.name];
        }
      }

      // Novices (or if size rule disabled)
      const unused = pool.filter(
        (b) => !usedByCohort[cohort].has(normalizeLiturgyName(b.name)),
      );
      const source = sortPoolByGroupHistory(
        unused.length >= 2 ? unused : pool,
        seedOffset + groupIdx,
      );
      const rotated =
        historyAcolyteGroupCount.size > 0
          ? source
          : source.map((_, i) => source[(i + seedOffset + groupIdx * 2) % source.length]);
      const first = validPinned ?? rotated[seedOffset % rotated.length] ?? rotated[0];
      if (first) usedByCohort[cohort].add(normalizeLiturgyName(first.name));
      const second =
        rotated.find(
          (b) =>
            b.id !== first?.id &&
            !usedByCohort[cohort].has(normalizeLiturgyName(b.name)),
        ) ?? rotated.find((b) => b.id !== first?.id);
      if (second) usedByCohort[cohort].add(normalizeLiturgyName(second.name));
      return [first?.name ?? '', second?.name ?? ''];
    };

    nextGroups.forEach((g, idx) => {
      const findValidSlotBro = (raw: string): Brother | undefined => {
        if (!raw.trim()) return undefined;
        const canon = resolveCanonicalBrotherName(raw, brothers) ?? raw;
        const norm = normalizeLiturgyName(canon);
        return activeBrothers.find(
          (b) =>
            normalizeLiturgyName(b.name) === norm &&
            b.group === g.cohort &&
            !excluded.has(normalizeLiturgyName(b.name)),
        );
      };
      const bro0 = preserveExistingGroups ? findValidSlotBro(g.acolytes[0]) : undefined;
      const bro1 = preserveExistingGroups ? findValidSlotBro(g.acolytes[1]) : undefined;

      const sizeOk =
        !sizeRuleEnabled ||
        g.cohort !== 'humanist' ||
        (bro0 && bro1 && bro0.size !== null && bro0.size === bro1.size);

      if (bro0 && bro1 && bro0.id !== bro1.id && sizeOk) {
        g.acolytes = [bro0.name, bro1.name];
      } else if (bro0 || bro1) {
        const pinned = bro0 ?? bro1;
        g.acolytes = pickAcolytePair(g.cohort, idx, pinned);
      } else {
        g.acolytes = pickAcolytePair(g.cohort, idx);
      }
    });

    return nextGroups;
  };

  const groups = assignGroupAcolytes(schedule.groups);
  const groupById = new Map(groups.map((g) => [g.id, g]));

  // Track service counts across the special schedule + prior history for balanced rotation across Humanists & Novices
  const roleCount = new Map<string, number>();
  const lastDayUsed = new Map<string, number>();
  const bump = (name: string, dayIdx: number) => {
    const n = normalizeLiturgyName(name);
    if (!n) return;
    roleCount.set(n, (roleCount.get(n) ?? 0) + 1);
    lastDayUsed.set(n, dayIdx);
  };

  for (const d of schedule.days) {
    const g = groupById.get(d.groupId);
    if (!g) continue;
    g.acolytes.forEach((a) => {
      const n = normalizeLiturgyName(a);
      if (n) roleCount.set(n, (roleCount.get(n) ?? 0) + 1);
    });
  }

  const pickMixedCandidate = (
    dayIdx: number,
    usedTodayNorm: Set<string>,
    options: {
      isReader?: boolean;
      preferCanRead?: boolean;
      isTuesday?: boolean;
      requiredHumanistSize?: number | null;
      requiredCohort?: BrotherGroup;
      minTallerThanSize?: number | null;
      preferCohort?: BrotherGroup;
    } = {},
  ): string => {
    const {
      isReader = false,
      preferCanRead = false,
      isTuesday = false,
      requiredHumanistSize = null,
      requiredCohort,
      minTallerThanSize = null,
      preferCohort,
    } = options;

    let pool = activeBrothers.filter((b) => {
      const n = normalizeLiturgyName(b.name);
      if (noContradictions && usedTodayNorm.has(n)) return false;
      if (requiredCohort && b.group !== requiredCohort) return false;
      if (isReader) {
        if (excluded.has(n) && !canBrotherRead(b)) return false;
        if (isTuesday && novicesTuesdayRule && b.group === 'novice' && b.year !== 'H2') {
          return false;
        }
      } else if (excluded.has(n)) {
        return false;
      }
      if (
        requiredHumanistSize !== null &&
        b.group === 'humanist' &&
        b.size !== requiredHumanistSize
      ) {
        return false;
      }
      return true;
    });

    if (pool.length === 0 && !isReader && noContradictions) {
      // Fallback: if all brothers of requiredCohort are busy in another role, still fill Sunday Cross-Bearer avoiding acolytes if possible
      pool = activeBrothers.filter((b) => {
        const n = normalizeLiturgyName(b.name);
        if (requiredCohort && b.group !== requiredCohort) return false;
        if (excluded.has(n)) return false;
        return true;
      });
    }

    if (pool.length === 0 && isReader) {
      pool = activeBrothers.filter((b) => {
        const n = normalizeLiturgyName(b.name);
        if (noContradictions && usedTodayNorm.has(n)) return false;
        if (excluded.has(n) && !canBrotherRead(b)) return false;
        if (
          requiredHumanistSize !== null &&
          b.group === 'humanist' &&
          b.size !== requiredHumanistSize
        ) {
          return false;
        }
        return true;
      });
    }
    if (pool.length === 0) return '';

    if (minTallerThanSize !== null) {
      const strictlyTaller = pool.filter((b) => b.size !== null && b.size > minTallerThanSize);
      if (strictlyTaller.length > 0) {
        pool = strictlyTaller;
      } else {
        const knownSized = pool.filter((b) => b.size !== null);
        if (knownSized.length > 0) {
          const tallest = Math.max(...knownSized.map((b) => b.size as number));
          pool = knownSized.filter((b) => (b.size as number) >= tallest);
        }
      }
    }

    pool.sort((a, b) => {
      if (preferCanRead) {
        const aCan = isTuesday ? a.canReadEs !== false : a.canRead !== false;
        const bCan = isTuesday ? b.canReadEs !== false : b.canRead !== false;
        if (aCan !== bCan) return aCan ? -1 : 1;
      }
      const nA = normalizeLiturgyName(a.name);
      const nB = normalizeLiturgyName(b.name);
      const cA = (roleCount.get(nA) ?? 0) * 3 + (historyRoleCount.get(nA) ?? 0);
      const cB = (roleCount.get(nB) ?? 0) * 3 + (historyRoleCount.get(nB) ?? 0);
      if (cA !== cB) return cA - cB;
      if (preferCohort) {
        const aPref = a.group === preferCohort ? 0 : 1;
        const bPref = b.group === preferCohort ? 0 : 1;
        if (aPref !== bPref) return aPref - bPref;
      }
      const lA = lastDayUsed.get(nA) ?? -99;
      const lB = lastDayUsed.get(nB) ?? -99;
      if (lA !== lB) return lA - lB;
      return ((a.name.length + seedOffset + dayIdx) % 7) - ((b.name.length + seedOffset + dayIdx) % 7);
    });

    const chosen = pool[0]?.name ?? '';
    if (chosen) {
      usedTodayNorm.add(normalizeLiturgyName(chosen));
      bump(chosen, dayIdx);
    }
    return chosen;
  };

  const nextDays: SpecialMassDay[] = schedule.days.map((day, dayIdx) => {
    const grp = groupById.get(day.groupId) ?? groups[0];
    const usedToday = new Set<string>();
    (grp?.acolytes ?? ['', '']).forEach((a) => {
      const n = normalizeLiturgyName(resolveCanonicalBrotherName(a, brothers) ?? a);
      if (n) usedToday.add(n);
    });

    const isTuesday = day.weekdayLabel.toLowerCase() === 'tuesday';
    const needsSecondReader =
      day.reader2 !== undefined || day.weekdayLabel.toLowerCase() === 'sunday';

    // Alternate natural preference slightly by day index so both Humanists and Novices appear cleanly across days
    const cohortCycleA: BrotherGroup = (dayIdx + seedOffset) % 2 === 0 ? 'humanist' : 'novice';
    const cohortCycleB: BrotherGroup = (dayIdx + seedOffset) % 2 === 0 ? 'novice' : 'humanist';

    const reader1 = pickMixedCandidate(dayIdx, usedToday, {
      isReader: true,
      preferCanRead: true,
      isTuesday,
      preferCohort: isTuesday ? undefined : cohortCycleA,
    });
    const reader2 = needsSecondReader
      ? pickMixedCandidate(dayIdx, usedToday, {
          isReader: true,
          preferCanRead: true,
          isTuesday: false,
          preferCohort: cohortCycleB,
        })
      : undefined;

    const gift0 = pickMixedCandidate(dayIdx, usedToday, {
      preferCohort: cohortCycleA,
    });
    const gift1 = pickMixedCandidate(dayIdx, usedToday, {
      preferCohort: cohortCycleB,
    });

    const groupSizeForThurifer =
      sizeRuleEnabled && grp?.cohort === 'humanist'
        ? getHumanistGroupSize(grp, brothers)
        : null;
    const thurifer = pickMixedCandidate(dayIdx, usedToday, {
      requiredHumanistSize: groupSizeForThurifer,
      preferCohort: cohortCycleA,
    });

    const isSunday = day.weekdayLabel.toLowerCase() === 'sunday';
    const altarMaxSize = (() => {
      let maxSz: number | null = null;
      for (const name of [...(grp?.acolytes ?? []), thurifer]) {
        const clean = name.trim();
        if (!clean) continue;
        const n = normalizeLiturgyName(resolveCanonicalBrotherName(clean, brothers) ?? clean);
        const br = brothers.find((b) => normalizeLiturgyName(b.name) === n);
        if (br && br.size !== null) {
          maxSz = maxSz === null ? br.size : Math.max(maxSz, br.size);
        }
      }
      return maxSz;
    })();

    const crossBearer = isSunday
      ? pickMixedCandidate(dayIdx, usedToday, {
          requiredCohort: grp?.cohort ?? cohortCycleB,
          minTallerThanSize: altarMaxSize,
        })
      : pickMixedCandidate(dayIdx, usedToday, {
          preferCohort: cohortCycleB,
        });

    return {
      ...day,
      groupId: grp?.id ?? day.groupId,
      reader1,
      ...(needsSecondReader ? { reader2: reader2 ?? '' } : {}),
      gifts: [gift0, gift1],
      crossBearer,
      thurifer,
    };
  });

  return {
    ...schedule,
    groups,
    days: nextDays,
    updatedAtIso: new Date().toISOString(),
  };
}

export function reconcileSpecialMassDayOnGroupChange(
  schedule: SpecialMassSchedule,
  dayIso: string,
  newGroupId: string,
  brothers: Brother[],
  rules: LiturgicalRule[],
): SpecialMassSchedule {
  const newGroup = schedule.groups.find((g) => g.id === newGroupId);
  if (!newGroup) return schedule;

  const excluded = getSpecialExcludedNormSet(brothers, rules);
  const sizeRuleEnabled = isAltarSizeRuleEnabled(rules);
  const noContradictions = isNoContradictionsRuleEnabled(rules);
  const novicesTuesdayRule = isNovicesTuesdayRuleEnabled(rules);
  const newHumanistSize =
    sizeRuleEnabled && newGroup.cohort === 'humanist'
      ? getHumanistGroupSize(newGroup, brothers)
      : null;
  const activePool = brothers.filter((b) => b.active);

  const nextDays = schedule.days.map((day) => {
    if (day.isoDate !== dayIso) return day;

    const isTuesday = day.weekdayLabel.toLowerCase() === 'tuesday';
    const usedToday = new Set<string>();
    newGroup.acolytes.forEach((a) => {
      const n = normalizeLiturgyName(resolveCanonicalBrotherName(a, brothers) ?? a);
      if (n) usedToday.add(n);
    });

    const keepOrReplace = (
      currentVal: string,
      isReader: boolean,
      enforceHumanistSize: number | null,
    ): string => {
      const clean = currentVal.trim();
      if (clean) {
        const canon = resolveCanonicalBrotherName(clean, brothers) ?? clean;
        const n = normalizeLiturgyName(canon);
        const bro = activePool.find((b) => normalizeLiturgyName(b.name) === n);
        const sizeOk =
          enforceHumanistSize === null ||
          bro?.group !== 'humanist' ||
          bro.size === enforceHumanistSize;
        const tuesdayOk =
          !isReader ||
          !isTuesday ||
          !novicesTuesdayRule ||
          bro?.group !== 'novice' ||
          bro.year === 'H2';
        const exclOk = isReader
          ? !excluded.has(n) || Boolean(bro && canBrotherRead(bro))
          : !excluded.has(n);
        const ok =
          Boolean(bro) &&
          (!noContradictions || !usedToday.has(n)) &&
          exclOk &&
          sizeOk &&
          tuesdayOk;
        if (ok && bro) {
          usedToday.add(n);
          return bro.name;
        }
      }
      const replacement = activePool.find((b) => {
        const bn = normalizeLiturgyName(b.name);
        const sizeOk =
          enforceHumanistSize === null ||
          b.group !== 'humanist' ||
          b.size === enforceHumanistSize;
        const tuesdayOk =
          !isReader ||
          !isTuesday ||
          !novicesTuesdayRule ||
          b.group !== 'novice' ||
          b.year === 'H2';
        const exclOk = isReader
          ? !excluded.has(bn) || canBrotherRead(b)
          : !excluded.has(bn);
        return (
          (!noContradictions || !usedToday.has(bn)) &&
          exclOk &&
          sizeOk &&
          tuesdayOk
        );
      });
      if (replacement) {
        usedToday.add(normalizeLiturgyName(replacement.name));
        return replacement.name;
      }
      return '';
    };

    const reader1 = keepOrReplace(day.reader1, true, null);
    const reader2 =
      day.reader2 !== undefined ? keepOrReplace(day.reader2, true, null) : undefined;
    const gift0 = keepOrReplace(day.gifts[0], false, null);
    const gift1 = keepOrReplace(day.gifts[1], false, null);
    const thurifer = keepOrReplace(day.thurifer, false, newHumanistSize);

    const isSunday = day.weekdayLabel.toLowerCase() === 'sunday';
    let crossBearer: string;
    if (isSunday) {
      const altarMaxSize = (() => {
        let maxSz: number | null = null;
        for (const name of [...newGroup.acolytes, thurifer]) {
          const clean = name.trim();
          if (!clean) continue;
          const n = normalizeLiturgyName(resolveCanonicalBrotherName(clean, brothers) ?? clean);
          const br = brothers.find((b) => normalizeLiturgyName(b.name) === n);
          if (br && br.size !== null) {
            maxSz = maxSz === null ? br.size : Math.max(maxSz, br.size);
          }
        }
        return maxSz;
      })();

      const cohortEligible = activePool.filter((b) => {
        const bn = normalizeLiturgyName(b.name);
        return b.group === newGroup.cohort && !excluded.has(bn);
      });
      const strictlyTaller =
        altarMaxSize !== null
          ? cohortEligible.filter((b) => b.size !== null && b.size > altarMaxSize)
          : [];
      const heightPool =
        strictlyTaller.length > 0 ? strictlyTaller : cohortEligible;
      const unusedHeightPool = noContradictions
        ? heightPool.filter((b) => !usedToday.has(normalizeLiturgyName(b.name)))
        : heightPool;
      const candidatePool = unusedHeightPool.length > 0 ? unusedHeightPool : heightPool;

      const curClean = day.crossBearer.trim();
      const curNorm = curClean
        ? normalizeLiturgyName(resolveCanonicalBrotherName(curClean, brothers) ?? curClean)
        : '';
      const kept = candidatePool.find((b) => normalizeLiturgyName(b.name) === curNorm);
      const chosen = kept ?? candidatePool[0];
      if (chosen) {
        usedToday.add(normalizeLiturgyName(chosen.name));
        crossBearer = chosen.name;
      } else {
        crossBearer = keepOrReplace(day.crossBearer, false, null);
      }
    } else {
      crossBearer = keepOrReplace(day.crossBearer, false, null);
    }

    return {
      ...day,
      groupId: newGroupId,
      reader1,
      ...(day.reader2 !== undefined ? { reader2 } : {}),
      gifts: [gift0, gift1] as [string, string],
      crossBearer,
      thurifer,
    };
  });

  return {
    ...schedule,
    days: nextDays,
    updatedAtIso: new Date().toISOString(),
  };
}

export function reconcileSpecialMassWithPolicy(
  schedule: SpecialMassSchedule,
  brothers: Brother[],
  rules: LiturgicalRule[],
): SpecialMassSchedule {
  const excluded = getSpecialExcludedNormSet(brothers, rules);
  const sizeRuleEnabled = isAltarSizeRuleEnabled(rules);
  const activePool = brothers.filter((b) => b.active);

  const usedAcolytesByCohort: Record<BrotherGroup, Set<string>> = {
    humanist: new Set(),
    novice: new Set(),
  };

  // Validate group acolytes first and replace only invalid/excluded/mismatched ones
  const nextGroups = schedule.groups.map((g) => {
    const cohort = inferSpecialGroupCohort(g);
    const kept: [string, string] = ['', ''];
    const bros: Array<Brother | undefined> = [undefined, undefined];

    g.acolytes.forEach((raw, idx) => {
      const clean = raw.trim();
      if (!clean) return;
      const canon = resolveCanonicalBrotherName(clean, brothers) ?? clean;
      const n = normalizeLiturgyName(canon);
      const bro = activePool.find(
        (b) => normalizeLiturgyName(b.name) === n && b.group === cohort,
      );
      if (bro && !excluded.has(n)) {
        if (idx === 1 && bros[0]) {
          if (bros[0].id === bro.id) return;
          if (
            sizeRuleEnabled &&
            cohort === 'humanist' &&
            (bros[0].size === null || bro.size !== bros[0].size)
          ) {
            return;
          }
        }
        kept[idx] = bro.name;
        bros[idx] = bro;
        usedAcolytesByCohort[cohort].add(n);
      }
    });

    // Refill missing slots strictly from matching cohort
    ([0, 1] as const).forEach((idx) => {
      if (kept[idx]) return;
      const partner = bros[idx === 0 ? 1 : 0];
      const candidates = activePool.filter((b) => {
        const n = normalizeLiturgyName(b.name);
        if (b.group !== cohort || excluded.has(n)) return false;
        if (partner && partner.id === b.id) return false;
        if (
          sizeRuleEnabled &&
          cohort === 'humanist' &&
          partner?.size !== null &&
          partner?.size !== undefined &&
          b.size !== partner.size
        ) {
          return false;
        }
        return true;
      });
      const chosen =
        candidates.find((b) => !usedAcolytesByCohort[cohort].has(normalizeLiturgyName(b.name))) ??
        candidates[0];
      if (chosen) {
        kept[idx] = chosen.name;
        bros[idx] = chosen;
        usedAcolytesByCohort[cohort].add(normalizeLiturgyName(chosen.name));
      }
    });

    return { ...g, cohort, acolytes: kept };
  });

  let reconciled: SpecialMassSchedule = {
    ...schedule,
    groups: nextGroups,
    updatedAtIso: new Date().toISOString(),
  };

  for (const day of reconciled.days) {
    reconciled = reconcileSpecialMassDayOnGroupChange(
      reconciled,
      day.isoDate,
      day.groupId,
      brothers,
      rules,
    );
  }
  return reconciled;
}

/**
 * Startup/load sanitizer: ensures every group's cohort strictly matches its identity
 * (Novicios -> novice, Humanistas -> humanist) and replaces any wrong-cohort, missing,
 * duplicate, or invalid group acolytes without touching valid assignments.
 */
export function sanitizeSpecialMassScheduleGroups(
  schedule: SpecialMassSchedule,
  brothers: Brother[],
  rules: LiturgicalRule[],
): SpecialMassSchedule {
  const excluded = getSpecialExcludedNormSet(brothers, rules);
  const sizeRuleEnabled = isAltarSizeRuleEnabled(rules);
  const activePool = brothers.filter((b) => b.active);

  const usedByCohort: Record<BrotherGroup, Set<string>> = {
    humanist: new Set(),
    novice: new Set(),
  };

  let groupsChanged = false;
  const changedGroupIds = new Set<string>();

  const nextGroups = schedule.groups.map((g) => {
    const cohort = inferSpecialGroupCohort(g);
    if (g.cohort !== cohort) {
      groupsChanged = true;
      changedGroupIds.add(g.id);
    }

    const kept: [string, string] = ['', ''];
    const bros: Array<Brother | undefined> = [undefined, undefined];

    g.acolytes.forEach((raw, idx) => {
      const clean = raw.trim();
      if (!clean) return;
      const canon = resolveCanonicalBrotherName(clean, brothers) ?? clean;
      const n = normalizeLiturgyName(canon);
      const bro = activePool.find(
        (b) => normalizeLiturgyName(b.name) === n && b.group === cohort,
      );
      if (bro && !excluded.has(n)) {
        if (idx === 1 && bros[0]) {
          if (bros[0].id === bro.id) return;
          if (
            sizeRuleEnabled &&
            cohort === 'humanist' &&
            (bros[0].size === null || bro.size !== bros[0].size)
          ) {
            return;
          }
        }
        kept[idx] = bro.name;
        bros[idx] = bro;
        usedByCohort[cohort].add(n);
      }
    });

    ([0, 1] as const).forEach((idx) => {
      if (kept[idx]) return;
      const partner = bros[idx === 0 ? 1 : 0];
      const candidates = activePool.filter((b) => {
        const n = normalizeLiturgyName(b.name);
        if (b.group !== cohort || excluded.has(n)) return false;
        if (partner && partner.id === b.id) return false;
        if (
          sizeRuleEnabled &&
          cohort === 'humanist' &&
          partner?.size !== null &&
          partner?.size !== undefined &&
          b.size !== partner.size
        ) {
          return false;
        }
        return true;
      });
      const chosen =
        candidates.find((b) => !usedByCohort[cohort].has(normalizeLiturgyName(b.name))) ??
        candidates[0];
      if (chosen) {
        kept[idx] = chosen.name;
        bros[idx] = chosen;
        usedByCohort[cohort].add(normalizeLiturgyName(chosen.name));
      }
    });

    if (
      normalizeLiturgyName(kept[0]) !== normalizeLiturgyName(g.acolytes[0]) ||
      normalizeLiturgyName(kept[1]) !== normalizeLiturgyName(g.acolytes[1])
    ) {
      groupsChanged = true;
      changedGroupIds.add(g.id);
    }

    return { ...g, cohort, acolytes: kept };
  });

  if (!groupsChanged) return schedule;

  let nextSchedule: SpecialMassSchedule = {
    ...schedule,
    groups: nextGroups,
    updatedAtIso: new Date().toISOString(),
  };

  for (const day of nextSchedule.days) {
    if (changedGroupIds.has(day.groupId)) {
      nextSchedule = reconcileSpecialMassDayOnGroupChange(
        nextSchedule,
        day.isoDate,
        day.groupId,
        brothers,
        rules,
      );
    }
  }
  return nextSchedule;
}

export function reconcileSpecialMassOnGroupAcolyteChange(
  schedule: SpecialMassSchedule,
  groupId: string,
  slotIdx: 0 | 1,
  brotherName: string,
  brothers: Brother[],
  rules: LiturgicalRule[],
): SpecialMassSchedule {
  const targetGroup = schedule.groups.find((g) => g.id === groupId);
  if (!targetGroup) return schedule;
  const normalizedTarget: SpecialMassGroup = {
    ...targetGroup,
    cohort: inferSpecialGroupCohort(targetGroup),
  };

  if (brotherName.trim()) {
    const conflict = findSpecialGroupAcolyteConflict(
      normalizedTarget,
      slotIdx,
      brotherName,
      brothers,
      rules,
    );
    if (conflict) return schedule;
  }

  const nextGroups = schedule.groups.map((g) => {
    if (g.id !== groupId) return g;
    const nextAcolytes: [string, string] = [...g.acolytes] as [string, string];
    nextAcolytes[slotIdx] = brotherName;
    return { ...g, cohort: normalizedTarget.cohort, acolytes: nextAcolytes };
  });

  const updatedSchedule: SpecialMassSchedule = {
    ...schedule,
    groups: nextGroups,
    updatedAtIso: new Date().toISOString(),
  };

  let reconciled = updatedSchedule;
  for (const day of updatedSchedule.days) {
    if (day.groupId === groupId) {
      reconciled = reconcileSpecialMassDayOnGroupChange(
        reconciled,
        day.isoDate,
        groupId,
        brothers,
        rules,
      );
    }
  }
  return reconciled;
}

export function validateSpecialMassSchedule(
  schedule: SpecialMassSchedule,
  brothers: Brother[],
  rules: LiturgicalRule[],
): SpecialMassViolation[] {
  const violations: SpecialMassViolation[] = [];
  const excluded = getSpecialExcludedNormSet(brothers, rules);
  const sizeRuleEnabled = isAltarSizeRuleEnabled(rules);
  const noContradictions = isNoContradictionsRuleEnabled(rules);
  const novicesTuesdayRule = isNovicesTuesdayRuleEnabled(rules);
  const groupById = new Map(schedule.groups.map((g) => [g.id, g]));

  // 1. Validate group definitions (strict cohort + exact Humanist size match)
  for (const g of schedule.groups) {
    const expectedCohort = inferSpecialGroupCohort(g);
    if (g.cohort !== expectedCohort) {
      violations.push({
        id: `sp-grp-cohort-def-${g.id}`,
        severity: 'error',
        message: `${g.label}: la cohorte del grupo debe ser ${expectedCohort === 'novice' ? 'Novicios' : 'Humanistas'}.`,
      });
    }
    const [a0, a1] = g.acolytes;
    if (!a0.trim() || !a1.trim()) {
      violations.push({
        id: `sp-grp-incomplete-${g.id}`,
        severity: 'warning',
        message: `${g.label}: faltan asignar los 2 acólitos del grupo.`,
      });
    } else if (normalizeLiturgyName(a0) === normalizeLiturgyName(a1)) {
      violations.push({
        id: `sp-grp-dup-${g.id}`,
        severity: 'error',
        message: `${g.label}: los 2 acólitos del grupo no pueden ser el mismo hermano.`,
      });
    }

    const groupBros: Brother[] = [];
    [a0, a1].forEach((a, idx) => {
      if (!a.trim()) return;
      const canon = resolveCanonicalBrotherName(a, brothers) ?? a;
      const bro = brothers.find(
        (b) => normalizeLiturgyName(b.name) === normalizeLiturgyName(canon),
      );
      if (!bro || !bro.active) {
        violations.push({
          id: `sp-grp-absent-${g.id}-${idx}`,
          severity: 'error',
          message: `${g.label}: ${a} está ausente o no existe en el roster.`,
        });
      } else {
        groupBros.push(bro);
        if (bro.group !== expectedCohort) {
          violations.push({
            id: `sp-grp-cohort-${g.id}-${idx}`,
            severity: 'error',
            message: `${g.label}: ${bro.name} no es ${expectedCohort === 'novice' ? 'Novicio' : 'Humanista'}.`,
          });
        }
        if (excluded.has(normalizeLiturgyName(bro.name))) {
          violations.push({
            id: `sp-grp-excl-${g.id}-${idx}`,
            severity: 'warning',
            message: `${g.label}: ${bro.name} está marcado como excluido de acólito.`,
          });
        }
      }
    });

    if (expectedCohort === 'humanist' && sizeRuleEnabled && groupBros.length === 2) {
      if (
        groupBros[0].size === null ||
        groupBros[1].size === null ||
        groupBros[0].size !== groupBros[1].size
      ) {
        violations.push({
          id: `sp-grp-size-${g.id}`,
          severity: 'error',
          message: `${g.label}: regla de tamaños — los 2 acólitos deben tener el mismo size (${groupBros[0].name}: ${groupBros[0].size ?? '?'}, ${groupBros[1].name}: ${groupBros[1].size ?? '?'}).`,
        });
      }
    }
  }

  // 2. Validate every day: same-day uniqueness, exclusions, and Humanist Thurifer size rule
  for (const day of schedule.days) {
    const grp = groupById.get(day.groupId);
    if (!grp) {
      violations.push({
        id: `sp-day-nogrp-${day.isoDate}`,
        severity: 'error',
        dayIso: day.isoDate,
        message: `${day.weekdayLabel} ${day.dayNumber}: sin grupo asignado.`,
      });
      continue;
    }

    const groupHumanistSize =
      sizeRuleEnabled && grp.cohort === 'humanist'
        ? getHumanistGroupSize(grp, brothers)
        : null;
    const isTuesday = day.weekdayLabel.toLowerCase() === 'tuesday';

    const seenDay = new Map<string, string>();
    const checkRole = (
      roleLabel: string,
      rawVal: string,
      isReader: boolean,
      isThurifer = false,
    ) => {
      if (!rawVal.trim()) return;
      const canon = resolveCanonicalBrotherName(rawVal, brothers) ?? rawVal;
      const n = normalizeLiturgyName(canon);
      const bro = brothers.find((b) => normalizeLiturgyName(b.name) === n);
      if (!bro || !bro.active) {
        violations.push({
          id: `sp-day-abs-${day.isoDate}-${roleLabel}`,
          severity: 'error',
          dayIso: day.isoDate,
          message: `${day.weekdayLabel} ${day.dayNumber} (${roleLabel}): ${canon} está ausente.`,
        });
      } else {
        if (isReader) {
          if (excluded.has(n) && !canBrotherRead(bro)) {
            violations.push({
              id: `sp-day-excl-${day.isoDate}-${roleLabel}`,
              severity: 'error',
              dayIso: day.isoDate,
              message: `${day.weekdayLabel} ${day.dayNumber} (${roleLabel}): ${bro.name} está excluido y no tiene "Read" activo.`,
            });
          }
          if (isTuesday && novicesTuesdayRule && bro.group === 'novice' && bro.year !== 'H2') {
            violations.push({
              id: `sp-day-tue-${day.isoDate}-${roleLabel}`,
              severity: 'error',
              dayIso: day.isoDate,
              message: `${day.weekdayLabel} ${day.dayNumber} (${roleLabel}): regla de martes H2 (${bro.name} es H1).`,
            });
          }
        } else if (excluded.has(n)) {
          violations.push({
            id: `sp-day-excl-${day.isoDate}-${roleLabel}`,
            severity: 'error',
            dayIso: day.isoDate,
            message: `${day.weekdayLabel} ${day.dayNumber} (${roleLabel}): ${bro.name} está excluido de acólito/ofrendas.`,
          });
        }
        if (
          isThurifer &&
          groupHumanistSize !== null &&
          bro.group === 'humanist' &&
          bro.size !== groupHumanistSize
        ) {
          violations.push({
            id: `sp-day-size-${day.isoDate}-thurifer`,
            severity: 'error',
            dayIso: day.isoDate,
            message: `${day.weekdayLabel} ${day.dayNumber} (Thurifer): ${bro.name} (size ${bro.size ?? '?'}) debe tener size ${groupHumanistSize} para coincidir con ${grp.label}.`,
          });
        }
      }

      if (noContradictions) {
        const prevRole = seenDay.get(n);
        if (prevRole) {
          violations.push({
            id: `sp-day-dup-${day.isoDate}-${roleLabel}`,
            severity: 'error',
            dayIso: day.isoDate,
            message: `${day.weekdayLabel} ${day.dayNumber}: ${canon} tiene doble función (${prevRole} y ${roleLabel}).`,
          });
        } else {
          seenDay.set(n, roleLabel);
        }
      }
    };

    checkRole('Acólito 1', grp.acolytes[0], false);
    checkRole('Acólito 2', grp.acolytes[1], false);
    checkRole('Lector 1', day.reader1, true);
    if (day.reader2) checkRole('Lector 2', day.reader2, true);
    checkRole('Ofrendas 1', day.gifts[0], false);
    checkRole('Ofrendas 2', day.gifts[1], false);
    checkRole('Cross-Bearer', day.crossBearer, false);
    checkRole('Thurifer', day.thurifer, false, true);
  }

  return violations;
}

export function buildSpecialMassTsv(
  schedule: SpecialMassSchedule,
  brothers: Brother[],
): string {
  const fmt = (raw: string) => {
    if (!raw.trim()) return '';
    return formatSheetName(resolveCanonicalBrotherName(raw, brothers) ?? raw);
  };
  const groupById = new Map(schedule.groups.map((g) => [g.id, g]));
  const lines: string[] = [
    'Thy Kingdom Come!',
    schedule.title,
    schedule.subtitle,
    '',
    'Acolyte Groups (No Oratories — Community Mass Only)',
    'Group\tCohort\tAcolyte 1\tAcolyte 2',
  ];

  for (const g of schedule.groups) {
    lines.push(
      `${g.label}\t${g.cohort === 'novice' ? 'Novicios' : 'Humanistas'}\t${fmt(g.acolytes[0])}\t${fmt(g.acolytes[1])}`,
    );
  }

  lines.push('');
  lines.push('Date\tDay\tFeast\tGroup\tAcolyte 1\tAcolyte 2\tReader 1\tReader 2\tGifts 1\tGifts 2\tCross-Bearer\tThurifer');
  for (const d of schedule.days) {
    const g = groupById.get(d.groupId);
    const feast = [d.feastLabel, d.feastSubLabel].filter(Boolean).join(' / ');
    lines.push(
      [
        d.isoDate,
        `${d.weekdayLabel} ${d.dayNumber}`,
        feast,
        g?.label ?? '',
        fmt(g?.acolytes[0] ?? ''),
        fmt(g?.acolytes[1] ?? ''),
        fmt(d.reader1),
        fmt(d.reader2 ?? ''),
        fmt(d.gifts[0]),
        fmt(d.gifts[1]),
        fmt(d.crossBearer),
        fmt(d.thurifer),
      ].join('\t'),
    );
  }

  if (schedule.homilies.length > 0) {
    lines.push('');
    lines.push('Homily');
    for (const h of schedule.homilies) {
      lines.push(`${h.date}\t${h.priest}`);
    }
  }

  lines.push('');
  lines.push('Notes');
  lines.push(schedule.notes);
  return lines.join('\n');
}
