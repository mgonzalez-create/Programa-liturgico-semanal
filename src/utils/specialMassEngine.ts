import { SHEET_EXPORT_STRINGS } from '../i18n/extraStrings';
import { AppLanguage } from '../i18n/types';
import {
  Brother,
  BrotherGroup,
  LiturgicalRule,
  SpecialMassDay,
  SpecialMassGroup,
  SpecialMassSchedule,
  SpecialMassViolation,
} from '../types/liturgy';
import {
  addDays,
  formatHomilyDateLabel,
  formatIsoDate,
  parseIsoDate,
  translateWeekdayLabel,
} from './liturgicalCalendar';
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
  if (group.cohort === 'novice' || group.cohort === 'humanist') {
    if (/novic/i.test(group.label) || /^g\d+-novic/i.test(group.id)) return 'novice';
    if (/humanist/i.test(group.label) || /^g\d+-humanist/i.test(group.id)) return 'humanist';
    return group.cohort;
  }
  if (/novic/i.test(group.id) || /novic/i.test(group.label)) {
    return 'novice';
  }
  return 'humanist';
}

function getSpecialDayOfWeek(day: Pick<SpecialMassDay, 'isoDate' | 'weekdayLabel'>): number {
  if (day.isoDate && /^\d{4}-\d{2}-\d{2}$/.test(day.isoDate.trim())) {
    const dt = parseIsoDate(day.isoDate.trim());
    if (!Number.isNaN(dt.getTime())) {
      return dt.getUTCDay();
    }
  }
  const wd = day.weekdayLabel.trim().toLowerCase();
  if (wd.startsWith('sun') || wd.startsWith('dom') || wd.startsWith('niedz') || wd.startsWith('dim')) return 0;
  if (wd.startsWith('mon') || wd.startsWith('lun') || wd.startsWith('pon') || wd.startsWith('seg')) return 1;
  if (wd.startsWith('tue') || wd.startsWith('mar') || wd.startsWith('wto') || wd.startsWith('ter')) return 2;
  if (wd.startsWith('wed') || wd.startsWith('mié') || wd.startsWith('mie') || wd.startsWith('śro') || wd.startsWith('qua') || wd.startsWith('mer')) return 3;
  if (wd.startsWith('thu') || wd.startsWith('jue') || wd.startsWith('czw') || wd.startsWith('qui') || wd.startsWith('jeu')) return 4;
  if (wd.startsWith('fri') || wd.startsWith('vie') || wd.startsWith('pią') || wd.startsWith('sex') || wd.startsWith('ven')) return 5;
  if (wd.startsWith('sat') || wd.startsWith('sáb') || wd.startsWith('sab') || wd.startsWith('sob') || wd.startsWith('sam')) return 6;
  return 3;
}

function isSpecialDaySunday(day: Pick<SpecialMassDay, 'isoDate' | 'weekdayLabel'>): boolean {
  return getSpecialDayOfWeek(day) === 0;
}

function toCanonicalNorm(raw: string, brothers: Brother[]): string {
  const clean = raw.trim();
  if (!clean) return '';
  const canon = resolveCanonicalBrotherName(clean, brothers) ?? clean;
  return normalizeLiturgyName(canon);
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

export function isAltarYearMixRuleEnabled(rules: LiturgicalRule[]): boolean {
  return rules.find((r) => r.id === 'rule-altar-year-novices')?.enabled ?? true;
}

export function isNoContradictionsRuleEnabled(rules: LiturgicalRule[]): boolean {
  return rules.find((r) => r.id === 'rule-no-contradictory-roles')?.enabled ?? true;
}

export function isNovicesTuesdayRuleEnabled(rules: LiturgicalRule[]): boolean {
  return rules.find((r) => r.id === 'rule-novices-tuesday-only')?.enabled ?? true;
}

export function isBlankSectionsRuleEnabled(rules: LiturgicalRule[]): boolean {
  return rules.find((r) => r.id === 'rule-blank-sections')?.enabled ?? true;
}

export function getSpecialDayAltarMaxSize(
  group: SpecialMassGroup | undefined,
  thuriferName: string,
  brothers: Brother[],
): number | null {
  let maxSz: number | null = null;
  for (const raw of [...(group?.acolytes ?? []), thuriferName]) {
    const clean = raw.trim();
    if (!clean) continue;
    const canon = resolveCanonicalBrotherName(clean, brothers) ?? clean;
    const n = normalizeLiturgyName(canon);
    const br = brothers.find((b) => normalizeLiturgyName(b.name) === n);
    if (br && br.size !== null) {
      maxSz = maxSz === null ? br.size : Math.max(maxSz, br.size);
    }
  }
  return maxSz;
}

export function getHumanistGroupSize(
  group: SpecialMassGroup | undefined,
  brothers: Brother[],
): number | null {
  if (!group || inferSpecialGroupCohort(group) !== 'humanist') return null;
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

function getSpecialReaderRuleConflict(
  bro: Brother,
  day: SpecialMassDay,
  target: 'reader1' | 'reader2',
  brothers: Brother[],
  rules: LiturgicalRule[],
): string | null {
  const excluded = getSpecialExcludedNormSet(brothers, rules);
  const norm = normalizeLiturgyName(bro.name);
  if (excluded.has(norm) && !canBrotherRead(bro)) {
    return `${bro.name} está excluido y no tiene activado "Read".`;
  }

  const dow = getSpecialDayOfWeek(day);
  const isSunday = dow === 0;
  const isTuesday = dow === 2;
  const isLatin = dow === 1 || dow === 5;
  const isEnglish = !isTuesday && !isLatin;

  if (bro.group === 'humanist') {
    if (!canBrotherRead(bro)) {
      return `${bro.name} está desactivado para leer.`;
    }
    if (isTuesday && bro.canReadEs === false) {
      return `${bro.name} está desactivado para leer en español (martes).`;
    }
    if (isEnglish && bro.canReadEn === false) {
      return `${bro.name} está desactivado para leer en inglés.`;
    }
  } else {
    if (isTuesday) {
      if (isNovicesTuesdayRuleEnabled(rules) && bro.year !== 'H2') {
        return `Regla de martes: entre novicios solo leen los de H2 (${bro.name} es H1).`;
      }
      if (!canBrotherRead(bro)) {
        return `${bro.name} está desactivado para leer.`;
      }
      if (bro.canReadEs === false) {
        return `${bro.name} está desactivado para leer en español (martes).`;
      }
    } else if (isEnglish) {
      const hasEnNovices = brothers.some(
        (x) =>
          x.active &&
          x.group === 'novice' &&
          (!excluded.has(normalizeLiturgyName(x.name)) || canBrotherRead(x)) &&
          canBrotherRead(x) &&
          x.canReadEn !== false,
      );
      if (hasEnNovices) {
        if (!canBrotherRead(bro)) {
          return `${bro.name} está desactivado para leer.`;
        }
        if (bro.canReadEn === false) {
          return `${bro.name} está desactivado para leer en inglés.`;
        }
      } else if (!canBrotherRead(bro)) {
        return `${bro.name} está desactivado para leer.`;
      }
    } else if (!canBrotherRead(bro)) {
      return `${bro.name} está desactivado para leer.`;
    }
  }

  if (target === 'reader2' && isSunday) {
    const hasSingersInCohort = brothers.some(
      (x) =>
        x.active &&
        x.group === bro.group &&
        (!excluded.has(normalizeLiturgyName(x.name)) || canBrotherRead(x)) &&
        canBrotherRead(x) &&
        Boolean(x.canSing),
    );
    if (hasSingersInCohort && !bro.canSing) {
      return `${bro.name}: el segundo lector de domingo (*) debe tener marcado "Aleluya on Sundays".`;
    }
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

  const cohort = inferSpecialGroupCohort(group);
  const resolved = resolveCanonicalBrotherName(clean, brothers) ?? clean;
  const norm = normalizeLiturgyName(resolved);
  const bro = brothers.find((b) => normalizeLiturgyName(b.name) === norm);

  if (!bro) return `${clean} no está en el directorio oficial.`;
  if (!bro.active) return `${bro.name} está marcado como ausente.`;
  if (bro.group !== cohort) {
    return `${group.label} solo acepta ${cohort === 'novice' ? 'Novicios' : 'Humanistas'} (no mezclar grupos).`;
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
    if (cohort === 'humanist' && isAltarSizeRuleEnabled(rules)) {
      const otherBro = brothers.find(
        (b) => normalizeLiturgyName(b.name) === normalizeLiturgyName(otherCanon),
      );
      if (otherBro && (otherBro.size === null || bro.size === null || bro.size !== otherBro.size)) {
        return `Regla de tamaños: ${bro.name} (size ${bro.size ?? '?'}) debe coincidir con ${otherBro.name} (size ${otherBro.size ?? '?'}).`;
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
  const groupCohort = group ? inferSpecialGroupCohort(group) : null;

  const excluded = getSpecialExcludedNormSet(brothers, rules);
  const isReaderRole = target === 'reader1' || target === 'reader2';
  if (isReaderRole) {
    const readerErr = getSpecialReaderRuleConflict(bro, day, target, brothers, rules);
    if (readerErr) return readerErr;
  } else if (excluded.has(norm)) {
    return `${bro.name} está excluido de acolitar/ofrendas/cruz/turiferario.`;
  }

  // Enforce strict cohort separation (no unexpected Novice/Humanist mixing within a day's liturgical group)
  if (group && groupCohort && bro.group !== groupCohort) {
    const expectedLabel = groupCohort === 'novice' ? 'Novicios' : 'Humanistas';
    const actualLabel = bro.group === 'novice' ? 'Novicio' : 'Humanista';
    return `No mezclar novicios y humanistas: en ${group.label} solo corresponde ${expectedLabel} (${bro.name} es ${actualLabel}).`;
  }

  // Size rule: Humanist group acolytes + Humanist thurifer must share the exact same size
  if (
    target === 'thurifer' &&
    group &&
    groupCohort === 'humanist' &&
    bro.group === 'humanist' &&
    isAltarSizeRuleEnabled(rules)
  ) {
    const groupSize = getHumanistGroupSize(group, brothers);
    if (groupSize !== null && bro.size !== groupSize) {
      return `Regla de tamaños: con ${group.label} (size ${groupSize}), el turiferario debe tener size ${groupSize} (${bro.name} tiene size ${bro.size ?? '?'}).`;
    }
  }

  // Sunday Cross-Bearer height rule when active
  if (
    target === 'crossBearer' &&
    isSpecialDaySunday(day) &&
    isBlankSectionsRuleEnabled(rules) &&
    group &&
    groupCohort
  ) {
    const altarMaxSize = getSpecialDayAltarMaxSize(group, day.thurifer, brothers);
    if (altarMaxSize !== null) {
      const hasTaller = brothers.some(
        (b) =>
          b.active &&
          b.group === groupCohort &&
          !excluded.has(normalizeLiturgyName(b.name)) &&
          b.size !== null &&
          b.size > altarMaxSize,
      );
      if (hasTaller && (bro.size === null || bro.size <= altarMaxSize)) {
        return `Regla de domingos: el Cross-Bearer debe ser más alto (size > ${altarMaxSize}) que los acólitos (${bro.name} es size ${bro.size ?? '?'}).`;
      }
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
  const yearMixRuleEnabled = isAltarYearMixRuleEnabled(rules);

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
          ([, list]) => list.length >= 3,
        );
        if (sizeBuckets.length === 0) {
          sizeBuckets = Array.from(bySize.entries()).filter(
            ([, list]) => list.length >= 2,
          );
        }
        if (sizeBuckets.length === 0) {
          const fallbackBySize = new Map<number, Brother[]>();
          for (const b of pool) {
            if (b.size === null) continue;
            const arr = fallbackBySize.get(b.size) ?? [];
            arr.push(b);
            fallbackBySize.set(b.size, arr);
          }
          const fb3 = Array.from(fallbackBySize.entries()).filter(
            ([, list]) => list.length >= 3,
          );
          sizeBuckets =
            fb3.length > 0
              ? fb3
              : Array.from(fallbackBySize.entries()).filter(([, list]) => list.length >= 2);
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
        (cohort === 'novice' && yearMixRuleEnabled && first
          ? rotated.find(
              (b) =>
                b.id !== first.id &&
                b.year !== first.year &&
                !usedByCohort[cohort].has(normalizeLiturgyName(b.name)),
            ) ??
            rotated.find((b) => b.id !== first.id && b.year !== first.year)
          : undefined) ??
        rotated.find(
          (b) =>
            b.id !== first?.id &&
            !usedByCohort[cohort].has(normalizeLiturgyName(b.name)),
        ) ??
        rotated.find((b) => b.id !== first?.id);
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

  const blankSectionsRuleEnabled = isBlankSectionsRuleEnabled(rules);

  const pickCohortCandidate = (
    day: SpecialMassDay,
    dayIdx: number,
    usedTodayNorm: Set<string>,
    requiredCohort: BrotherGroup,
    options: {
      isReader?: boolean;
      isSundaySecondReader?: boolean;
      requiredHumanistSize?: number | null;
      minTallerThanSize?: number | null;
      preferYear?: 'H1' | 'H2';
    } = {},
  ): string => {
    const {
      isReader = false,
      isSundaySecondReader = false,
      requiredHumanistSize = null,
      minTallerThanSize = null,
      preferYear,
    } = options;

    const filterPool = (respectNoContradictions: boolean) =>
      activeBrothers.filter((b) => {
        const n = normalizeLiturgyName(b.name);
        if (b.group !== requiredCohort) return false;
        if (respectNoContradictions && usedTodayNorm.has(n)) return false;
        if (isReader) {
          const readerTarget: 'reader1' | 'reader2' = isSundaySecondReader ? 'reader2' : 'reader1';
          if (getSpecialReaderRuleConflict(b, day, readerTarget, brothers, rules) !== null) {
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

    let pool = filterPool(noContradictions);
    // Never silently steal an already-assigned brother on the same day when noContradictions is enabled!
    // If Sunday Reader 2 runs out of unused singers, keep cohort + noContradictions using eligible readers first.
    if (pool.length === 0 && isReader && isSundaySecondReader && noContradictions) {
      pool = activeBrothers.filter((b) => {
        const n = normalizeLiturgyName(b.name);
        if (b.group !== requiredCohort || usedTodayNorm.has(n)) return false;
        return getSpecialReaderRuleConflict(b, day, 'reader1', brothers, rules) === null;
      });
    }
    if (pool.length === 0 && !noContradictions) {
      pool = filterPool(false);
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

    const isTuesday = getSpecialDayOfWeek(day) === 2;
    pool.sort((a, b) => {
      if (preferYear) {
        const aPref = a.year === preferYear ? 0 : 1;
        const bPref = b.year === preferYear ? 0 : 1;
        if (aPref !== bPref) return aPref - bPref;
      }
      if (isReader) {
        const aCan = isTuesday ? a.canReadEs !== false : a.canRead !== false;
        const bCan = isTuesday ? b.canReadEs !== false : b.canRead !== false;
        if (aCan !== bCan) return aCan ? -1 : 1;
      }
      const nA = normalizeLiturgyName(a.name);
      const nB = normalizeLiturgyName(b.name);
      const cA = (roleCount.get(nA) ?? 0) * 3 + (historyRoleCount.get(nA) ?? 0);
      const cB = (roleCount.get(nB) ?? 0) * 3 + (historyRoleCount.get(nB) ?? 0);
      if (cA !== cB) return cA - cB;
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
    const grpCohort: BrotherGroup = grp ? inferSpecialGroupCohort(grp) : 'humanist';
    const usedToday = new Set<string>();
    const groupYearSet = new Set<string>();
    (grp?.acolytes ?? ['', '']).forEach((a) => {
      const n = toCanonicalNorm(a, brothers);
      if (n) {
        usedToday.add(n);
        const br = activeBrothers.find((b) => normalizeLiturgyName(b.name) === n);
        if (br) groupYearSet.add(br.year);
      }
    });

    const isSunday = isSpecialDaySunday(day);
    const needsSecondReader = day.reader2 !== undefined || isSunday;

    // Assign constrained roles FIRST so scarce pools (thurifer size, Sunday taller cross-bearer, Sunday reader 2 singer)
    // never collide with acolytes, gifts, or weekday readers.
    const groupSizeForThurifer =
      sizeRuleEnabled && grpCohort === 'humanist'
        ? getHumanistGroupSize(grp, brothers)
        : null;
    const preferNoviceYearForThurifer: 'H1' | 'H2' | undefined =
      grpCohort === 'novice' && yearMixRuleEnabled && groupYearSet.size === 1
        ? groupYearSet.has('H2')
          ? 'H1'
          : 'H2'
        : undefined;

    const thurifer = pickCohortCandidate(day, dayIdx, usedToday, grpCohort, {
      requiredHumanistSize: groupSizeForThurifer,
      preferYear: preferNoviceYearForThurifer,
    });

    const altarMaxSize =
      isSunday && blankSectionsRuleEnabled
        ? getSpecialDayAltarMaxSize(grp, thurifer, brothers)
        : null;

    const crossBearer = pickCohortCandidate(day, dayIdx, usedToday, grpCohort, {
      minTallerThanSize: altarMaxSize,
    });

    const reader2 = needsSecondReader
      ? pickCohortCandidate(day, dayIdx, usedToday, grpCohort, {
          isReader: true,
          isSundaySecondReader: isSunday,
        })
      : undefined;

    const reader1 = pickCohortCandidate(day, dayIdx, usedToday, grpCohort, {
      isReader: true,
    });

    const gift0 = pickCohortCandidate(day, dayIdx, usedToday, grpCohort);
    const gift1 = pickCohortCandidate(day, dayIdx, usedToday, grpCohort);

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

  const groupCohort = inferSpecialGroupCohort(newGroup);
  const excluded = getSpecialExcludedNormSet(brothers, rules);
  const sizeRuleEnabled = isAltarSizeRuleEnabled(rules);
  const yearMixRuleEnabled = isAltarYearMixRuleEnabled(rules);
  const noContradictions = isNoContradictionsRuleEnabled(rules);
  const blankSectionsRuleEnabled = isBlankSectionsRuleEnabled(rules);
  const newHumanistSize =
    sizeRuleEnabled && groupCohort === 'humanist'
      ? getHumanistGroupSize(newGroup, brothers)
      : null;
  const activePool = brothers.filter((b) => b.active);

  const nextDays = schedule.days.map((day) => {
    if (day.isoDate !== dayIso) return day;

    const usedToday = new Set<string>();
    const groupYearSet = new Set<string>();
    newGroup.acolytes.forEach((a) => {
      const canon = resolveCanonicalBrotherName(a, brothers) ?? a;
      const n = normalizeLiturgyName(canon);
      if (n) {
        usedToday.add(n);
        const br = activePool.find((b) => normalizeLiturgyName(b.name) === n);
        if (br) groupYearSet.add(br.year);
      }
    });

    const isSunday = isSpecialDaySunday(day);

    const keepOrReplace = (
      currentVal: string,
      roleTarget: SpecialDayRoleTarget,
      enforceHumanistSize: number | null,
      preferYear?: 'H1' | 'H2',
    ): string => {
      const isReader = roleTarget === 'reader1' || roleTarget === 'reader2';
      const clean = currentVal.trim();
      if (clean) {
        const n = toCanonicalNorm(clean, brothers);
        const bro = activePool.find((b) => normalizeLiturgyName(b.name) === n);
        const cohortOk = Boolean(bro && bro.group === groupCohort);
        const sizeOk =
          enforceHumanistSize === null ||
          bro?.group !== 'humanist' ||
          bro.size === enforceHumanistSize;
        const exclOk = isReader
          ? Boolean(bro && getSpecialReaderRuleConflict(bro, day, roleTarget, brothers, rules) === null)
          : !excluded.has(n);
        const ok =
          Boolean(bro) &&
          cohortOk &&
          (!noContradictions || !usedToday.has(n)) &&
          exclOk &&
          sizeOk;
        if (ok && bro) {
          usedToday.add(n);
          return bro.name;
        }
      }
      const candidates = activePool.filter((b) => {
        const bn = normalizeLiturgyName(b.name);
        if (b.group !== groupCohort) return false;
        const sizeOk =
          enforceHumanistSize === null ||
          b.group !== 'humanist' ||
          b.size === enforceHumanistSize;
        const exclOk = isReader
          ? getSpecialReaderRuleConflict(b, day, roleTarget, brothers, rules) === null
          : !excluded.has(bn);
        return (!noContradictions || !usedToday.has(bn)) && exclOk && sizeOk;
      });
      // Never silently create a double-role contradiction when noContradictions is enabled
      let fallback = candidates;
      if (fallback.length === 0 && roleTarget === 'reader2' && noContradictions) {
        fallback = activePool.filter((b) => {
          const bn = normalizeLiturgyName(b.name);
          if (b.group !== groupCohort || usedToday.has(bn)) return false;
          return getSpecialReaderRuleConflict(b, day, 'reader1', brothers, rules) === null;
        });
      }
      if (fallback.length === 0 && !noContradictions) {
        fallback = activePool.filter((b) => {
          const bn = normalizeLiturgyName(b.name);
          if (b.group !== groupCohort) return false;
          const sizeOk =
            enforceHumanistSize === null ||
            b.group !== 'humanist' ||
            b.size === enforceHumanistSize;
          const exclOk = isReader
            ? getSpecialReaderRuleConflict(b, day, roleTarget, brothers, rules) === null
            : !excluded.has(bn);
          return exclOk && sizeOk;
        });
      }
      const ordered = preferYear
        ? [...fallback].sort((a, b) => (a.year === preferYear ? -1 : b.year === preferYear ? 1 : 0))
        : fallback;
      const replacement = ordered[0];
      if (replacement) {
        usedToday.add(normalizeLiturgyName(replacement.name));
        return replacement.name;
      }
      return '';
    };

    const preferNoviceYear: 'H1' | 'H2' | undefined =
      groupCohort === 'novice' && yearMixRuleEnabled && groupYearSet.size === 1
        ? groupYearSet.has('H2')
          ? 'H1'
          : 'H2'
        : undefined;

    // Reconcile in constrained-first order so acolytes, thurifer, cross-bearer, and readers never collide
    const thurifer = keepOrReplace(day.thurifer, 'thurifer', newHumanistSize, preferNoviceYear);

    let crossBearer: string;
    if (isSunday && blankSectionsRuleEnabled) {
      const altarMaxSize = getSpecialDayAltarMaxSize(newGroup, thurifer, brothers);
      const cohortEligible = activePool.filter((b) => {
        const bn = normalizeLiturgyName(b.name);
        return b.group === groupCohort && !excluded.has(bn);
      });
      const strictlyTaller =
        altarMaxSize !== null
          ? cohortEligible.filter((b) => b.size !== null && b.size > altarMaxSize)
          : [];
      const heightPool = strictlyTaller.length > 0 ? strictlyTaller : cohortEligible;
      const unusedHeightPool = noContradictions
        ? heightPool.filter((b) => !usedToday.has(normalizeLiturgyName(b.name)))
        : heightPool;
      const candidatePool =
        unusedHeightPool.length > 0
          ? unusedHeightPool
          : noContradictions
            ? cohortEligible.filter((b) => !usedToday.has(normalizeLiturgyName(b.name)))
            : heightPool;

      const curNorm = toCanonicalNorm(day.crossBearer, brothers);
      const kept = curNorm
        ? candidatePool.find((b) => normalizeLiturgyName(b.name) === curNorm)
        : undefined;
      const chosen = kept ?? candidatePool[0];
      if (chosen) {
        usedToday.add(normalizeLiturgyName(chosen.name));
        crossBearer = chosen.name;
      } else {
        crossBearer = keepOrReplace(day.crossBearer, 'crossBearer', null);
      }
    } else {
      crossBearer = keepOrReplace(day.crossBearer, 'crossBearer', null);
    }

    const reader2 =
      day.reader2 !== undefined ? keepOrReplace(day.reader2, 'reader2', null) : undefined;
    const reader1 = keepOrReplace(day.reader1, 'reader1', null);
    const gift0 = keepOrReplace(day.gifts[0], 'gift0', null);
    const gift1 = keepOrReplace(day.gifts[1], 'gift1', null);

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

  const noContradictions = isNoContradictionsRuleEnabled(rules);
  const eligibleHumanistsBySize = new Map<number, Brother[]>();
  for (const b of activePool) {
    if (b.group !== 'humanist' || b.size === null || excluded.has(normalizeLiturgyName(b.name))) {
      continue;
    }
    const arr = eligibleHumanistsBySize.get(b.size) ?? [];
    arr.push(b);
    eligibleHumanistsBySize.set(b.size, arr);
  }
  const hasAnyHumanistTripleSize = Array.from(eligibleHumanistsBySize.values()).some(
    (list) => list.length >= 3,
  );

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
        if (
          cohort === 'humanist' &&
          sizeRuleEnabled &&
          noContradictions &&
          hasAnyHumanistTripleSize &&
          bro.size !== null &&
          (eligibleHumanistsBySize.get(bro.size)?.length ?? 0) < 3
        ) {
          return;
        }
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

    // Refill missing slots strictly from matching cohort (preferring sizes with >=3 brothers for Humanists so Thurifer never duplicates)
    ([0, 1] as const).forEach((idx) => {
      if (kept[idx]) return;
      const partner = bros[idx === 0 ? 1 : 0];
      const candidates = activePool.filter((b) => {
        const n = normalizeLiturgyName(b.name);
        if (b.group !== cohort || excluded.has(n)) return false;
        if (partner && partner.id === b.id) return false;
        if (sizeRuleEnabled && cohort === 'humanist') {
          if (partner?.size !== null && partner?.size !== undefined) {
            if (b.size !== partner.size) return false;
          } else if (noContradictions && hasAnyHumanistTripleSize) {
            if (b.size === null || (eligibleHumanistsBySize.get(b.size)?.length ?? 0) < 3) {
              return false;
            }
          }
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

  const noContradictions = isNoContradictionsRuleEnabled(rules);
  const eligibleHumanistsBySize = new Map<number, Brother[]>();
  for (const b of activePool) {
    if (b.group !== 'humanist' || b.size === null || excluded.has(normalizeLiturgyName(b.name))) {
      continue;
    }
    const arr = eligibleHumanistsBySize.get(b.size) ?? [];
    arr.push(b);
    eligibleHumanistsBySize.set(b.size, arr);
  }
  const hasAnyHumanistTripleSize = Array.from(eligibleHumanistsBySize.values()).some(
    (list) => list.length >= 3,
  );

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
        if (
          cohort === 'humanist' &&
          sizeRuleEnabled &&
          noContradictions &&
          hasAnyHumanistTripleSize &&
          bro.size !== null &&
          (eligibleHumanistsBySize.get(bro.size)?.length ?? 0) < 3
        ) {
          return;
        }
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
        if (sizeRuleEnabled && cohort === 'humanist') {
          if (partner?.size !== null && partner?.size !== undefined) {
            if (b.size !== partner.size) return false;
          } else if (noContradictions && hasAnyHumanistTripleSize) {
            if (b.size === null || (eligibleHumanistsBySize.get(b.size)?.length ?? 0) < 3) {
              return false;
            }
          }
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

export function repairSpecialMassSchedule(
  schedule: SpecialMassSchedule,
  brothers: Brother[],
  rules: LiturgicalRule[],
): SpecialMassSchedule {
  return reconcileSpecialMassWithPolicy(schedule, brothers, rules);
}

export function validateSpecialMassSchedule(
  schedule: SpecialMassSchedule,
  brothers: Brother[],
  rules: LiturgicalRule[],
): SpecialMassViolation[] {
  const violations: SpecialMassViolation[] = [];
  const excluded = getSpecialExcludedNormSet(brothers, rules);
  const sizeRuleEnabled = isAltarSizeRuleEnabled(rules);
  const yearMixRuleEnabled = isAltarYearMixRuleEnabled(rules);
  const noContradictions = isNoContradictionsRuleEnabled(rules);
  const blankSectionsRuleEnabled = isBlankSectionsRuleEnabled(rules);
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
    } else if (toCanonicalNorm(a0, brothers) === toCanonicalNorm(a1, brothers)) {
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

  // 2. Validate every day: strict cohort match (no Novice/Humanist mixing), all liturgical rules, sizes, cross-bearer height, and uniqueness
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

    const grpCohort = inferSpecialGroupCohort(grp);
    const grpCohortLabel = grpCohort === 'novice' ? 'Novicios' : 'Humanistas';
    const groupHumanistSize =
      sizeRuleEnabled && grpCohort === 'humanist'
        ? getHumanistGroupSize(grp, brothers)
        : null;
    const isSunday = isSpecialDaySunday(day);

    const seenDay = new Map<string, string>();
    const noviceAltarBros: Brother[] = [];
    const checkRole = (
      roleLabel: string,
      rawVal: string,
      readerTarget: 'reader1' | 'reader2' | null,
      options: { isThurifer?: boolean; isCrossBearer?: boolean; isGroupAcolyte?: boolean } = {},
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
        if (bro.group !== grpCohort) {
          violations.push({
            id: `sp-day-cohort-${day.isoDate}-${roleLabel}`,
            severity: 'error',
            dayIso: day.isoDate,
            message: `${day.weekdayLabel} ${day.dayNumber} (${roleLabel}): mezcla de grupos — ${bro.name} debe ser de ${grpCohortLabel}.`,
          });
        }

        if (readerTarget) {
          const readerErr = getSpecialReaderRuleConflict(bro, day, readerTarget, brothers, rules);
          if (readerErr) {
            violations.push({
              id: `sp-day-reader-${day.isoDate}-${roleLabel}`,
              severity: 'error',
              dayIso: day.isoDate,
              message: `${day.weekdayLabel} ${day.dayNumber} (${roleLabel}): ${readerErr}`,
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
          options.isThurifer &&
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

        if ((options.isGroupAcolyte || options.isThurifer) && grpCohort === 'novice') {
          noviceAltarBros.push(bro);
        }

        if (
          options.isCrossBearer &&
          isSunday &&
          blankSectionsRuleEnabled
        ) {
          const altarMaxSize = getSpecialDayAltarMaxSize(grp, day.thurifer, brothers);
          if (altarMaxSize !== null) {
            const hasTaller = brothers.some(
              (b) =>
                b.active &&
                b.group === grpCohort &&
                !excluded.has(normalizeLiturgyName(b.name)) &&
                b.size !== null &&
                b.size > altarMaxSize,
            );
            if (hasTaller && (bro.size === null || bro.size <= altarMaxSize)) {
              violations.push({
                id: `sp-day-cb-height-${day.isoDate}`,
                severity: 'error',
                dayIso: day.isoDate,
                message: `${day.weekdayLabel} ${day.dayNumber} (Cross-Bearer): ${bro.name} debe ser más alto (size > ${altarMaxSize}) que los acólitos.`,
              });
            }
          }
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

    checkRole('Acólito 1', grp.acolytes[0], null, { isGroupAcolyte: true });
    checkRole('Acólito 2', grp.acolytes[1], null, { isGroupAcolyte: true });
    checkRole('Lector 1', day.reader1, 'reader1');
    if (day.reader2) checkRole('Lector 2', day.reader2, 'reader2');
    checkRole('Ofrendas 1', day.gifts[0], null);
    checkRole('Ofrendas 2', day.gifts[1], null);
    checkRole('Cross-Bearer', day.crossBearer, null, { isCrossBearer: true });
    checkRole('Thurifer', day.thurifer, null, { isThurifer: true });

    if (
      grpCohort === 'novice' &&
      yearMixRuleEnabled &&
      noviceAltarBros.length === 3 &&
      new Set(noviceAltarBros.map((b) => b.year)).size < 2
    ) {
      violations.push({
        id: `sp-day-year-${day.isoDate}`,
        severity: 'warning',
        dayIso: day.isoDate,
        message: `${day.weekdayLabel} ${day.dayNumber} (${grp.label}): con novicios conviene combinar H1 y H2 entre los acólitos y turiferario.`,
      });
    }
  }

  return violations;
}

export function buildSpecialMassTsv(
  schedule: SpecialMassSchedule,
  brothers: Brother[],
  lang: AppLanguage = 'en',
): string {
  const s = SHEET_EXPORT_STRINGS[lang] ?? SHEET_EXPORT_STRINGS.en;
  const fmt = (raw: string) => {
    if (!raw.trim()) return '';
    return formatSheetName(resolveCanonicalBrotherName(raw, brothers) ?? raw);
  };
  const groupById = new Map(schedule.groups.map((g) => [g.id, g]));
  const lines: string[] = [
    s.mottoTop,
    schedule.title,
    schedule.subtitle,
    '',
    s.noOratoriesNote,
    `${s.group}\t${s.cohort}\t${s.acolyte1}\t${s.acolyte2}`,
  ];

  for (const g of schedule.groups) {
    lines.push(
      `${g.label}\t${g.cohort === 'novice' ? s.novices : s.humanists}\t${fmt(g.acolytes[0])}\t${fmt(g.acolytes[1])}`,
    );
  }

  lines.push('');
  lines.push(
    `${s.date}\t${s.day}\t${s.feast}\t${s.group}\t${s.acolyte1}\t${s.acolyte2}\t${s.reader1}\t${s.reader2}\t${s.gifts1}\t${s.gifts2}\t${s.crossBearer}\t${s.thurifer}`,
  );
  for (const d of schedule.days) {
    const g = groupById.get(d.groupId);
    const feast = [d.feastLabel, d.feastSubLabel].filter(Boolean).join(' / ');
    lines.push(
      [
        d.isoDate,
        `${translateWeekdayLabel(d.weekdayLabel, lang)} ${d.dayNumber}`,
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
    lines.push(s.homily);
    for (const h of schedule.homilies) {
      lines.push(`${formatHomilyDateLabel(h.date, lang)}\t${h.priest}`);
    }
  }

  lines.push('');
  lines.push(s.notes);
  lines.push(schedule.notes);
  return lines.join('\n');
}

export type SpecialConflictField =
  | SpecialDayRoleTarget
  | 'groupAcolyte0'
  | 'groupAcolyte1';

export interface SpecialUsageSlot {
  field: SpecialConflictField;
  label: string;
  currentName: string;
  isSharedGroup?: boolean;
}

export function formatSpecialFieldLabel(
  field: SpecialConflictField,
  groupLabel?: string,
): string {
  switch (field) {
    case 'groupAcolyte0':
      return `${groupLabel || 'Grupo'} · Acólito 1`;
    case 'groupAcolyte1':
      return `${groupLabel || 'Grupo'} · Acólito 2`;
    case 'thurifer':
      return 'Turiferario';
    case 'crossBearer':
      return 'Crucífero (Domingo)';
    case 'reader1':
      return 'Lectura 1';
    case 'reader2':
      return 'Lectura 2 (Domingo)';
    case 'gift0':
      return 'Ofrendas 1';
    case 'gift1':
      return 'Ofrendas 2';
  }
}

export function findSpecialBrotherUsages(
  schedule: SpecialMassSchedule,
  dayIso: string,
  brotherName: string,
  excludeField: SpecialConflictField | null,
  brothers: Brother[],
): SpecialUsageSlot[] {
  const day = schedule.days.find((d) => d.isoDate === dayIso);
  if (!day || !brotherName.trim()) return [];
  const grp = schedule.groups.find((g) => g.id === day.groupId);
  const targetNorm = toCanonicalNorm(brotherName, brothers);
  if (!targetNorm) return [];

  const found: SpecialUsageSlot[] = [];
  const push = (
    field: SpecialConflictField,
    currentName: string,
    isSharedGroup = false,
  ) => {
    if (!currentName.trim()) return;
    if (excludeField && field === excludeField) return;
    if (toCanonicalNorm(currentName, brothers) === targetNorm) {
      found.push({
        field,
        label: formatSpecialFieldLabel(field, grp?.label),
        currentName,
        isSharedGroup,
      });
    }
  };

  if (grp) {
    push('groupAcolyte0', grp.acolytes[0] ?? '', true);
    push('groupAcolyte1', grp.acolytes[1] ?? '', true);
  }
  push('thurifer', day.thurifer ?? '');
  push('crossBearer', day.crossBearer ?? '');
  push('reader1', day.reader1 ?? '');
  push('reader2', day.reader2 ?? '');
  push('gift0', day.gifts[0] ?? '');
  push('gift1', day.gifts[1] ?? '');
  return found;
}

export function applySpecialFieldValue(
  schedule: SpecialMassSchedule,
  dayIso: string,
  field: SpecialConflictField,
  value: string,
): SpecialMassSchedule {
  const day = schedule.days.find((d) => d.isoDate === dayIso);
  if (!day) return schedule;
  if (field === 'groupAcolyte0' || field === 'groupAcolyte1') {
    const slotIdx = field === 'groupAcolyte0' ? 0 : 1;
    return {
      ...schedule,
      groups: schedule.groups.map((g) => {
        if (g.id !== day.groupId) return g;
        const nextAc: [string, string] = [g.acolytes[0] ?? '', g.acolytes[1] ?? ''];
        nextAc[slotIdx] = value;
        return { ...g, acolytes: nextAc };
      }),
      updatedAtIso: new Date().toISOString(),
    };
  }
  return {
    ...schedule,
    days: schedule.days.map((d) => {
      if (d.isoDate !== dayIso) return d;
      if (field === 'reader1') return { ...d, reader1: value };
      if (field === 'reader2') return { ...d, reader2: value };
      if (field === 'gift0') return { ...d, gifts: [value, d.gifts[1] ?? ''] };
      if (field === 'gift1') return { ...d, gifts: [d.gifts[0] ?? '', value] };
      if (field === 'crossBearer') return { ...d, crossBearer: value };
      return { ...d, thurifer: value };
    }),
    updatedAtIso: new Date().toISOString(),
  };
}

export function getSpecialFieldReplacementOptions(
  schedule: SpecialMassSchedule,
  dayIso: string,
  field: SpecialConflictField,
  brothers: Brother[],
  rules: LiturgicalRule[],
  blockedNorms: Set<string> = new Set(),
): Brother[] {
  const day = schedule.days.find((d) => d.isoDate === dayIso);
  if (!day) return [];
  const grp = schedule.groups.find((g) => g.id === day.groupId);
  const active = brothers.filter((b) => b.active);

  return active.filter((b) => {
    if (blockedNorms.has(toCanonicalNorm(b.name, brothers))) return false;
    if (field === 'groupAcolyte0' || field === 'groupAcolyte1') {
      if (!grp) return false;
      const slotIdx = field === 'groupAcolyte0' ? 0 : 1;
      const normalizedGrp = { ...grp, cohort: inferSpecialGroupCohort(grp) };
      if (
        findSpecialGroupAcolyteConflict(normalizedGrp, slotIdx, b.name, brothers, rules) !== null
      ) {
        return false;
      }
      // Also ensure the replacement isn't already serving on any day that uses this shared group
      return schedule.days
        .filter((d) => d.groupId === grp.id)
        .every(
          (d) =>
            findSpecialBrotherUsages(schedule, d.isoDate, b.name, field, brothers).length === 0,
        );
    }
    return findSpecialMassDayConflict(schedule, day, field, b.name, brothers, rules) === null;
  });
}

export function resolveSpecialConflictAuto(
  schedule: SpecialMassSchedule,
  dayIso: string,
  keepField: SpecialConflictField,
  brotherName: string,
  conflictFields: SpecialConflictField[],
  brothers: Brother[],
  rules: LiturgicalRule[],
): {
  schedule: SpecialMassSchedule;
  replacements: Array<{ label: string; replacement: string }>;
} {
  const day = schedule.days.find((d) => d.isoDate === dayIso);
  const grp = day ? schedule.groups.find((g) => g.id === day.groupId) : undefined;
  const keepNorm = toCanonicalNorm(brotherName, brothers);

  let working = applySpecialFieldValue(schedule, dayIso, keepField, brotherName);
  for (const f of conflictFields) {
    working = applySpecialFieldValue(working, dayIso, f, '');
  }
  const replacements: Array<{ label: string; replacement: string }> = [];
  for (const f of conflictFields) {
    const opts = getSpecialFieldReplacementOptions(
      working,
      dayIso,
      f,
      brothers,
      rules,
      new Set([keepNorm]),
    );
    const chosen = opts[0]?.name ?? '';
    working = applySpecialFieldValue(working, dayIso, f, chosen);
    replacements.push({
      label: formatSpecialFieldLabel(f, grp?.label),
      replacement: chosen,
    });
  }
  return { schedule: working, replacements };
}
