import {
  Brother,
  ServiceAdjustment,
  ServiceCategoryKey,
  WeeklySchedule,
} from '../types/liturgy';
import { addDays, formatIsoDate, parseIsoDate } from './liturgicalCalendar';

export const SERVICE_CATEGORY_ORDER: ServiceCategoryKey[] = [
  'massAcolyte',
  'altarServer',
  'thurifer',
  'gifts',
  'reader',
  'crossBearer',
  'eucharisticHour',
];

export const SERVICE_CATEGORY_LABELS: Record<ServiceCategoryKey, string> = {
  massAcolyte: 'Mass Acolyte',
  altarServer: 'Altar Server',
  thurifer: 'Thurifer',
  gifts: 'Gifts',
  reader: 'Reader',
  crossBearer: 'Cross-Bearer',
  eucharisticHour: 'Eucharistic Hour',
};

export const SERVICE_CATEGORY_SHORT_LABELS: Record<ServiceCategoryKey, string> = {
  massAcolyte: 'Mass',
  altarServer: 'Altar',
  thurifer: 'Thur.',
  gifts: 'Gifts',
  reader: 'Reader',
  crossBearer: 'Cross',
  eucharisticHour: 'Euch. Hr.',
};

export function normalizeLiturgyName(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\*/g, '')
    .replace(/^br\.\s*br\.\s*/i, 'br. ')
    .replace(/['’`]/g, "'")
    .trim()
    .toLowerCase();
}

const NON_BROTHER_LABELS = new Set([
  '',
  'open',
  't.b.d.',
  'tbd',
  'christmas',
  'thanksgiving',
  'thanksgiving day',
  'the immaculate conception',
  'our lady of guadalupe',
  'deacon',
]);

// Known historical spellings/abbreviations -> normalized canonical Brother names
const HISTORICAL_NAME_ALIASES: Record<string, string> = {
  'br. alvaro garcia': 'Br. Álvaro García de Alvear',
  'br. alvaro garica': 'Br. Álvaro García de Alvear',
  'br. alfredo arias': 'Br. Alfredo Arias González',
  'br. samuel botero': 'Br. Samuel Botero Marin',
  'br. jeronimo domenzain': 'Br. Jerónimo Domenzain del Paso',
  'br. diego arriaga': 'Br. Diego Arriaga Del Castillo',
  'br. dannan': "Br. Danann O'Brien",
  "br. dannan o'brien": "Br. Danann O'Brien",
  'br. juan-pablo gonzalez': 'Br. Juan Pablo González',
  'br. judewin norornha': 'Br. Judewin Noronha',
  'br. juan jose sepulvaeda': 'Br. Juan José Sepúlveda',
};

export function resolveCanonicalBrotherName(
  rawName: string,
  brothers: Brother[],
): string | null {
  const cleanedRaw = rawName
    .replace(/\*/g, '')
    .replace(/^Br\.\s*Br\.\s*/i, 'Br. ')
    .trim();
  if (!cleanedRaw) return null;

  const norm = normalizeLiturgyName(cleanedRaw);
  if (NON_BROTHER_LABELS.has(norm) || /^adoration\b/i.test(norm)) {
    return null;
  }

  const exact = brothers.find((b) => normalizeLiturgyName(b.name) === norm);
  if (exact) return exact.name;

  const aliasTarget = HISTORICAL_NAME_ALIASES[norm];
  if (aliasTarget) {
    const aliasBro = brothers.find(
      (b) => normalizeLiturgyName(b.name) === normalizeLiturgyName(aliasTarget),
    );
    return aliasBro ? aliasBro.name : aliasTarget;
  }

  // Fallback: strip "Br." and match prefix tokens (handles shortened names like "Br. Juan Pablo Pedraza" or extra middle/last names)
  const normWithoutPrefix = norm.replace(/^br\.\s*/i, '').trim();
  if (normWithoutPrefix.length >= 4) {
    const prefixMatch = brothers.find((b) => {
      const bNorm = normalizeLiturgyName(b.name).replace(/^br\.\s*/i, '').trim();
      return bNorm === normWithoutPrefix || bNorm.startsWith(`${normWithoutPrefix} `);
    });
    if (prefixMatch) return prefixMatch.name;
  }

  // Only treat as brother if it starts with "Br."
  if (/^br\.\s+/i.test(cleanedRaw)) {
    return cleanedRaw;
  }

  return null;
}

export interface BrotherServiceEntry {
  key: string;
  scheduleId: string;
  startDate: string;
  liturgicalWeekEn: string;
  category: ServiceCategoryKey;
  detailLabel: string;
  priestName?: string;
}

export interface BrotherServiceStat {
  brotherName: string;
  brotherId?: string;
  group?: Brother['group'];
  year?: Brother['year'];
  active: boolean;
  excluded: boolean;
  rawCounts: Record<ServiceCategoryKey, number>;
  adjustmentDeltas: Record<ServiceCategoryKey, number>;
  counts: Record<ServiceCategoryKey, number>;
  rawTotal: number;
  adjustmentTotal: number;
  total: number;
  lastServedDate: string | null;
  entries: BrotherServiceEntry[];
  adjustments: ServiceAdjustment[];
}

function emptyCounts(): Record<ServiceCategoryKey, number> {
  return {
    massAcolyte: 0,
    altarServer: 0,
    thurifer: 0,
    gifts: 0,
    reader: 0,
    crossBearer: 0,
    eucharisticHour: 0,
  };
}

export function computeBrotherServiceStats(
  schedules: WeeklySchedule[],
  brothers: Brother[],
  adjustments: ServiceAdjustment[] = [],
): BrotherServiceStat[] {
  const statsMap = new Map<string, BrotherServiceStat>();

  const ensureStat = (canonicalName: string): BrotherServiceStat => {
    const existing = statsMap.get(canonicalName);
    if (existing) return existing;
    const bro = brothers.find(
      (b) => normalizeLiturgyName(b.name) === normalizeLiturgyName(canonicalName),
    );
    const created: BrotherServiceStat = {
      brotherName: bro?.name ?? canonicalName,
      brotherId: bro?.id,
      group: bro?.group,
      year: bro?.year,
      active: bro?.active ?? true,
      excluded: bro?.excludeFromAcolyte ?? false,
      rawCounts: emptyCounts(),
      adjustmentDeltas: emptyCounts(),
      counts: emptyCounts(),
      rawTotal: 0,
      adjustmentTotal: 0,
      total: 0,
      lastServedDate: null,
      entries: [],
      adjustments: [],
    };
    statsMap.set(created.brotherName, created);
    return created;
  };

  for (const b of brothers) {
    ensureStat(b.name);
  }

  const recordEntry = (
    rawBrotherName: string,
    category: ServiceCategoryKey,
    sched: WeeklySchedule,
    detailLabel: string,
    priestName?: string,
    entryKeySuffix?: string,
  ) => {
    const resolved = resolveCanonicalBrotherName(rawBrotherName, brothers);
    if (!resolved) return;
    const stat = ensureStat(resolved);
    stat.rawCounts[category] += 1;
    stat.rawTotal += 1;
    if (!stat.lastServedDate || sched.startDate > stat.lastServedDate) {
      stat.lastServedDate = sched.startDate;
    }
    stat.entries.push({
      key: `${sched.id}-${category}-${entryKeySuffix ?? stat.entries.length}`,
      scheduleId: sched.id,
      startDate: sched.startDate,
      liturgicalWeekEn: sched.liturgicalWeekEn,
      category,
      detailLabel,
      ...(priestName ? { priestName } : {}),
    });
  };

  // Deduplicate cross-week overlapping Thursday / Sunday previews
  const seenEucharisticKeys = new Set<string>();
  const seenCrossBearerKeys = new Set<string>();

  const sortedSchedules = [...schedules].sort((a, b) =>
    a.startDate.localeCompare(b.startDate),
  );

  for (const sched of sortedSchedules) {
    const monDate = parseIsoDate(sched.startDate);

    // 1. Mass Schedule acolytes
    for (const row of sched.massSchedule) {
      if (!row.acolyte?.trim()) continue;
      const place = row.place.trim() || 'Oratory';
      const detail = row.priest?.trim()
        ? `${place} (${row.time.trim()} · ${row.priest.trim()})`
        : `${place} (${row.time.trim()})`;
      recordEntry(row.acolyte, 'massAcolyte', sched, detail, row.priest?.trim(), row.slotId);
    }

    // 2. Altar Servers + Thurifer
    if (sched.altarServers.server1?.trim()) {
      recordEntry(sched.altarServers.server1, 'altarServer', sched, 'Altar Server 1', undefined, 's1');
    }
    if (sched.altarServers.server2?.trim()) {
      recordEntry(sched.altarServers.server2, 'altarServer', sched, 'Altar Server 2', undefined, 's2');
    }
    if (sched.altarServers.thurifer?.trim()) {
      recordEntry(sched.altarServers.thurifer, 'thurifer', sched, 'Thurifer', undefined, 'th');
    }

    // 3. Gifts
    (sched.gifts ?? []).forEach((g, idx) => {
      if (g?.trim()) {
        recordEntry(g, 'gifts', sched, `Gifts ${idx + 1}`, undefined, `g${idx}`);
      }
    });

    // 4. Readers (current week's 8 slots — prayersOfTheFaithful is next week's sheet preview)
    const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun 1st', 'Sun 2nd (*)'];
    (sched.readers ?? []).forEach((r, idx) => {
      if (r?.trim()) {
        recordEntry(
          r,
          'reader',
          sched,
          `Reader · ${sched.readerDayLabels?.[idx]?.trim() || dayLabels[idx] || `Day ${idx + 1}`}`,
          undefined,
          `r${idx}`,
        );
      }
    });

    // 5. Cross-Bearer (2 Sundays deduplicated by Sunday ISO + extra feastdays)
    (sched.crossBearer ?? []).forEach((cb, idx) => {
      if (!cb?.trim()) return;
      const resolved = resolveCanonicalBrotherName(cb, brothers);
      if (!resolved) return;
      const sundayIso = formatIsoDate(addDays(monDate, idx === 0 ? 6 : 13));
      const dedupeKey = `${sundayIso}::${normalizeLiturgyName(resolved)}`;
      if (seenCrossBearerKeys.has(dedupeKey)) return;
      seenCrossBearerKeys.add(dedupeKey);
      recordEntry(cb, 'crossBearer', sched, `Cross-Bearer (${sundayIso})`, undefined, `cb-${sundayIso}`);
    });
    (sched.extraCrossBearers ?? []).forEach((extra) => {
      if (!extra.brother?.trim()) return;
      const resolved = resolveCanonicalBrotherName(extra.brother, brothers);
      if (!resolved) return;
      const dedupeKey = `${extra.date.trim()}::${normalizeLiturgyName(resolved)}`;
      if (seenCrossBearerKeys.has(dedupeKey)) return;
      seenCrossBearerKeys.add(dedupeKey);
      recordEntry(
        extra.brother,
        'crossBearer',
        sched,
        `Cross-Bearer (${extra.date})`,
        undefined,
        `cbx-${extra.id}`,
      );
    });

    // 6. Eucharistic Hour (2 Thursdays deduplicated by Thursday ISO)
    (sched.eucharisticHour ?? []).forEach((eh, idx) => {
      if (!eh?.trim()) return;
      const resolved = resolveCanonicalBrotherName(eh, brothers);
      if (!resolved) return;
      const thuIso = formatIsoDate(addDays(monDate, idx === 0 ? 3 : 10));
      const dedupeKey = `${thuIso}::${normalizeLiturgyName(resolved)}`;
      if (seenEucharisticKeys.has(dedupeKey)) return;
      seenEucharisticKeys.add(dedupeKey);
      recordEntry(
        eh,
        'eucharisticHour',
        sched,
        `Eucharistic Hour (${thuIso})`,
        undefined,
        `eh-${thuIso}`,
      );
    });
  }

  // Apply manual adjustments & recorded swaps
  for (const adj of adjustments) {
    const resolved = resolveCanonicalBrotherName(adj.brotherName, brothers) ?? adj.brotherName;
    const stat = ensureStat(resolved);
    stat.adjustmentDeltas[adj.category] += adj.delta;
    stat.adjustmentTotal += adj.delta;
    stat.adjustments.push(adj);
    if (adj.delta > 0 && adj.scheduleId && (!stat.lastServedDate || adj.scheduleId > stat.lastServedDate)) {
      stat.lastServedDate = adj.scheduleId;
    }
  }

  const results = Array.from(statsMap.values()).map((stat) => {
    const netCounts = emptyCounts();
    let netTotal = 0;
    for (const cat of SERVICE_CATEGORY_ORDER) {
      const val = Math.max(0, stat.rawCounts[cat] + stat.adjustmentDeltas[cat]);
      netCounts[cat] = val;
      netTotal += val;
    }
    stat.counts = netCounts;
    stat.total = netTotal;
    stat.entries.sort((a, b) => b.startDate.localeCompare(a.startDate));
    stat.adjustments.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
    return stat;
  });

  return results;
}

export interface PriestAcolyteStat {
  count: number;
  lastDate: string | null;
}

export function computePriestAcolyteStats(
  schedules: WeeklySchedule[],
  priestName: string,
  brothers: Brother[],
  adjustments: ServiceAdjustment[] = [],
): Map<string, PriestAcolyteStat> {
  const normPriest = normalizeLiturgyName(priestName);
  const result = new Map<string, PriestAcolyteStat>();

  const bump = (rawName: string, delta: number, dateIso?: string) => {
    const resolved = resolveCanonicalBrotherName(rawName, brothers);
    if (!resolved) return;
    const cur = result.get(resolved) ?? { count: 0, lastDate: null };
    const nextCount = cur.count + delta;
    const nextDate =
      delta > 0 && dateIso && (!cur.lastDate || dateIso > cur.lastDate)
        ? dateIso
        : cur.lastDate;
    result.set(resolved, { count: nextCount, lastDate: nextDate });
  };

  for (const sched of schedules) {
    for (const row of sched.massSchedule) {
      if (!row.acolyte?.trim()) continue;
      if (normalizeLiturgyName(row.priest ?? '') === normPriest) {
        bump(row.acolyte, 1, sched.startDate);
      }
    }
  }

  for (const adj of adjustments) {
    if (
      adj.category === 'massAcolyte' &&
      adj.priestName &&
      normalizeLiturgyName(adj.priestName) === normPriest
    ) {
      bump(adj.brotherName, adj.delta, adj.delta > 0 ? adj.scheduleId : undefined);
    }
  }

  // Clamp negatives to 0
  for (const [k, v] of result.entries()) {
    if (v.count < 0) {
      result.set(k, { ...v, count: 0 });
    }
  }

  return result;
}
