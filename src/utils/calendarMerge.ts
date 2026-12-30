import { LcCalendarDay, LcCalendarMonth, LcDayRank } from '../data/lcCalendar2027';
import { LiturgicalColor } from '../types/liturgy';

const baseUrl =
  typeof import.meta !== 'undefined' &&
  (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL
    ? (import.meta as { env?: { BASE_URL?: string } }).env!.BASE_URL!
    : '/';

export const BASIC_CALENDAR_INDEX_PATH = `${baseUrl}assets/basic_calendar_2026_2027.json`;
export const BASIC_CALENDAR_RAW_ICS_PATH = `${baseUrl}assets/aistudio/basic_c4bf2206.txt`;

export interface ParsedCalendarEvent {
  id: string;
  dateIso: string; // YYYY-MM-DD
  title: string;
  rank: LcDayRank;
  color?: LiturgicalColor;
  candles?: string;
  mealAntiphon?: string;
  complineAntiphon?: string;
  preface?: string;
  eucharisticPrayer?: string;
  hasIncense?: boolean;
  isHolyDay?: boolean;
  fastAndAbstinence?: boolean;
  noAbstinence?: boolean;
  plenaryIndulgence?: boolean;
  cmLatin?: boolean;
  description?: string;
}

export interface StoredCalendarDataset {
  id: 'primary' | 'secondary';
  sourceName: string;
  sourceType: 'builtin_pdf' | 'builtin_basic' | 'ics' | 'json';
  importedAtIso: string;
  eventCount: number;
  rangeStart: string;
  rangeEnd: string;
  events: ParsedCalendarEvent[];
}

export type CalendarMergeMode = 'merge' | 'prefer_secondary' | 'primary_only' | 'secondary_only';

export interface MergedCalendarDay extends LcCalendarDay {
  sources: Array<'primary' | 'secondary'>;
  secondaryTitles?: string[];
  secondaryDescriptions?: Array<{ title: string; description: string }>;
  candles?: string;
  mealAntiphon?: string;
  complineAntiphon?: string;
  preface?: string;
  eucharisticPrayer?: string;
  hasIncense?: boolean;
  isHolyDay?: boolean;
}

export interface CalendarStoreState {
  primaryCustom: StoredCalendarDataset | null;
  secondary: StoredCalendarDataset | null;
  secondaryEnabled: boolean;
  mergeMode: CalendarMergeMode;
}

const CAL_IDB_NAME = 'ordo_liturgical_calendars_v1';
const CAL_IDB_STORE = 'datasets';
const CAL_LS_META_KEY = 'ordo_calendar_merge_prefs_v1';

const DAY_NAMES_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_NAMES_ES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

function getDayOfWeekEn(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return 'Mon';
  return DAY_NAMES_EN[new Date(Date.UTC(y, m - 1, d)).getUTCDay()] ?? 'Mon';
}

function cleanHtmlText(raw: string): string {
  return raw
    .replace(/\\n/g, '\n')
    .replace(/\\,/g, ',')
    .replace(/\\;/g, ';')
    .replace(/\\\\/g, '\\')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|li|div|ul|h\d)>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

function stripBoilerplateHeader(desc: string): string {
  const idx = desc.search(
    /---\s*\n|Antiphon before and after|TODAY'S MASS|Today's Mass|Fast and abstinence|Compline:|Note\n/i,
  );
  if (idx > 0 && idx < 950) {
    return desc.slice(idx).replace(/^---\s*\n?/, '').trim();
  }
  return desc;
}

function inferColor(text: string, summary: string): LiturgicalColor | undefined {
  const t = `${summary}\n${text}`.toLowerCase();
  if (/rose vestments|gaudete|laetare|l[æa]tare/.test(t)) return 'rose';
  if (/violet vestments|purple vestments/.test(t)) return 'violet';
  if (/red vestments/.test(t)) return 'red';
  if (/white vestments|gold or silver/.test(t)) return 'white';
  if (/green vestments/.test(t)) return 'green';
  if (/advent|lent|ash wednesday/.test(t)) return 'violet';
  if (/ordinary time/.test(t)) return 'green';
  if (/easter|christmas|epiphany|mary|joseph|solemnity|sacred heart|corpus christi/.test(t)) {
    return 'white';
  }
  return undefined;
}

function inferRank(summary: string, text: string): LcDayRank {
  const s = summary.trim();
  const t = text.toLowerCase();
  if (/\b(triduum|holy thursday|good friday|easter vigil|passion of the lord)\b/i.test(s)) {
    return 'triduum';
  }
  if (s === s.toUpperCase() && /[A-Z]{4,}/.test(s) && !s.startsWith('*')) {
    return 'solemnity';
  }
  if (/\ba solemnity\b|\bsolemn mass\b/i.test(t) && !/other permitted/i.test(t.slice(0, 120))) {
    return 'solemnity';
  }
  if (/\bsunday\b/i.test(s)) return 'sunday';
  if (/\b(feast|feastday)\b/i.test(s) || /\ba feast\.\b/i.test(t)) return 'feast';
  if (/\b(st |saint |memorial)\b/i.test(s) || /\bobligatory memorial\b/i.test(t)) {
    return 'memorial';
  }
  return 'weekday';
}

function extractField(desc: string, regex: RegExp): string | undefined {
  const m = desc.match(regex);
  return m ? m[1].replace(/^•\s*/, '').trim() : undefined;
}

export function parseIcsCalendarText(
  rawText: string,
  sourceName: string,
  slotId: 'primary' | 'secondary',
): StoredCalendarDataset {
  const unfolded = rawText.replace(/\r?\n[ \t]/g, '');
  const blocks = unfolded.split('BEGIN:VEVENT').slice(1);
  const events: ParsedCalendarEvent[] = [];

  for (let i = 0; i < blocks.length; i++) {
    const ev = blocks[i];
    const dtMatch = ev.match(/DTSTART(?:;[^:]*)?:(\d{8})/);
    if (!dtMatch) continue;
    const dt = dtMatch[1];
    const dateIso = `${dt.slice(0, 4)}-${dt.slice(4, 6)}-${dt.slice(6, 8)}`;
    const sumRaw = (ev.match(/SUMMARY:(.*)/) || [])[1] || '';
    const title = sumRaw
      .replace(/\\,/g, ',')
      .replace(/\\;/g, ';')
      .replace(/\\n/g, ' ')
      .trim();
    if (!title) continue;

    const uid = ((ev.match(/UID:(.*)/) || [])[1] || `${dateIso}-${i}`).trim();
    const descRaw = (ev.match(/DESCRIPTION:(.*)/) || [])[1] || '';
    const cleanDesc = stripBoilerplateHeader(cleanHtmlText(descRaw));

    const color = inferColor(cleanDesc, title);
    const rank = inferRank(title, cleanDesc);
    const candles = extractField(cleanDesc, /(\d+(?:\s*or\s*\d+)?\s+lit\s+candles?)/i);
    const mealAntiphon = extractField(
      cleanDesc,
      /Antiphon before and after\s*Meals\s*\n\s*(?:•\s*)?([^\n]+)/i,
    );
    const complineAntiphon = extractField(
      cleanDesc,
      /Compline:\s*Marian\s*Antiphon\s*\n\s*(?:•\s*)?([^\n]+)/i,
    );
    const eucharisticPrayer = extractField(
      cleanDesc,
      /((?:LC:\s*)?Eucharistic\s+Prayer\s+[IVX]+[^\n.]*)/i,
    );
    const preface = extractField(cleanDesc, /((?:Proper\s+)?Preface[^\n•]{3,90})/i);
    const hasIncense = /\bincense\b/i.test(cleanDesc);
    const isHolyDay = /holy day of obligation/i.test(cleanDesc);
    const fastAndAbstinence = /fast and abstinence|abstinence and fasting/i.test(cleanDesc);
    const noAbstinence = /no abstinence|dispensation from abstinence|not obliged to abstain/i.test(
      cleanDesc,
    );
    const plenaryIndulgence = /plenary indulgence/i.test(cleanDesc);
    const cmLatin = /in latin/i.test(cleanDesc) && /community mass|solemn mass/i.test(cleanDesc);

    events.push({
      id: uid,
      dateIso,
      title,
      rank,
      color,
      candles,
      mealAntiphon,
      complineAntiphon,
      preface,
      eucharisticPrayer,
      hasIncense: hasIncense || undefined,
      isHolyDay: isHolyDay || undefined,
      fastAndAbstinence: fastAndAbstinence || undefined,
      noAbstinence: noAbstinence || undefined,
      plenaryIndulgence: plenaryIndulgence || undefined,
      cmLatin: cmLatin || undefined,
      description: cleanDesc,
    });
  }

  events.sort((a, b) => a.dateIso.localeCompare(b.dateIso) || a.title.localeCompare(b.title));
  return {
    id: slotId,
    sourceName,
    sourceType: 'ics',
    importedAtIso: new Date().toISOString(),
    eventCount: events.length,
    rangeStart: events[0]?.dateIso ?? '',
    rangeEnd: events[events.length - 1]?.dateIso ?? '',
    events,
  };
}

export function parseJsonCalendarText(
  rawText: string,
  sourceName: string,
  slotId: 'primary' | 'secondary',
): StoredCalendarDataset {
  const parsed = JSON.parse(rawText) as
    | { events?: ParsedCalendarEvent[]; days?: LcCalendarDay[]; months?: LcCalendarMonth[] }
    | ParsedCalendarEvent[];

  let events: ParsedCalendarEvent[] = [];
  if (Array.isArray(parsed)) {
    events = parsed
      .filter((x) => x && typeof x.dateIso === 'string' && typeof x.title === 'string')
      .map((x, idx) => ({
        ...x,
        id: x.id || `${x.dateIso}-${idx}`,
        rank: x.rank || 'weekday',
      }));
  } else if (Array.isArray(parsed.events)) {
    events = parsed.events.filter((x) => x && typeof x.dateIso === 'string' && typeof x.title === 'string');
  } else if (Array.isArray(parsed.days)) {
    events = parsed.days.map((d, idx) => ({
      id: `${d.dateIso}-${idx}`,
      dateIso: d.dateIso,
      title: d.title,
      rank: d.rank,
      color: d.color,
      fastAndAbstinence: d.fastAndAbstinence,
      noAbstinence: d.noAbstinence,
      plenaryIndulgence: d.plenaryIndulgence,
      cmLatin: d.cmLatin,
      description: (d.notes ?? []).join('\n'),
    }));
  } else if (Array.isArray(parsed.months)) {
    for (const m of parsed.months) {
      for (let i = 0; i < (m.days ?? []).length; i++) {
        const d = m.days[i];
        events.push({
          id: `${d.dateIso}-${i}`,
          dateIso: d.dateIso,
          title: d.title,
          rank: d.rank,
          color: d.color,
          fastAndAbstinence: d.fastAndAbstinence,
          noAbstinence: d.noAbstinence,
          plenaryIndulgence: d.plenaryIndulgence,
          cmLatin: d.cmLatin,
          description: (d.notes ?? []).join('\n'),
        });
      }
    }
  } else {
    throw new Error('Unsupported JSON calendar format.');
  }

  events.sort((a, b) => a.dateIso.localeCompare(b.dateIso) || a.title.localeCompare(b.title));
  return {
    id: slotId,
    sourceName,
    sourceType: 'json',
    importedAtIso: new Date().toISOString(),
    eventCount: events.length,
    rangeStart: events[0]?.dateIso ?? '',
    rangeEnd: events[events.length - 1]?.dateIso ?? '',
    events,
  };
}

export function parseUploadedCalendarFile(
  fileName: string,
  content: string,
  slotId: 'primary' | 'secondary',
): StoredCalendarDataset {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.json') || content.trim().startsWith('{') || content.trim().startsWith('[')) {
    return parseJsonCalendarText(content, fileName, slotId);
  }
  if (content.includes('BEGIN:VCALENDAR') || content.includes('BEGIN:VEVENT') || lower.endsWith('.ics')) {
    return parseIcsCalendarText(content, fileName, slotId);
  }
  throw new Error('El archivo debe ser .ics, .txt (formato Google Calendar / iCal) o .json.');
}

function openCalendarDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(CAL_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(CAL_IDB_STORE)) {
          db.createObjectStore(CAL_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadCalendarDataset(
  key: 'primary' | 'secondary',
): Promise<StoredCalendarDataset | null> {
  const db = await openCalendarDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(CAL_IDB_STORE, 'readonly');
      const req = tx.objectStore(CAL_IDB_STORE).get(key);
      req.onsuccess = () => resolve((req.result as StoredCalendarDataset) ?? null);
      req.onerror = () => resolve(null);
      tx.oncomplete = () => db.close();
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function saveCalendarDataset(
  key: 'primary' | 'secondary',
  data: StoredCalendarDataset | null,
): Promise<void> {
  const db = await openCalendarDb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(CAL_IDB_STORE, 'readwrite');
      const store = tx.objectStore(CAL_IDB_STORE);
      if (data === null) store.delete(key);
      else store.put(data, key);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export function loadCalendarMergePrefs(): {
  mergeMode: CalendarMergeMode;
  secondaryEnabled: boolean;
} {
  try {
    const raw = localStorage.getItem(CAL_LS_META_KEY);
    if (!raw) return { mergeMode: 'merge', secondaryEnabled: true };
    const parsed = JSON.parse(raw) as Partial<{
      mergeMode: CalendarMergeMode;
      secondaryEnabled: boolean;
    }>;
    return {
      mergeMode:
        parsed.mergeMode &&
        ['merge', 'prefer_secondary', 'primary_only', 'secondary_only'].includes(parsed.mergeMode)
          ? parsed.mergeMode
          : 'merge',
      secondaryEnabled: parsed.secondaryEnabled !== false,
    };
  } catch {
    return { mergeMode: 'merge', secondaryEnabled: true };
  }
}

export function saveCalendarMergePrefs(prefs: {
  mergeMode: CalendarMergeMode;
  secondaryEnabled: boolean;
}): void {
  try {
    localStorage.setItem(CAL_LS_META_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export async function fetchBundledBasicCalendar(): Promise<StoredCalendarDataset | null> {
  try {
    const res = await fetch(BASIC_CALENDAR_INDEX_PATH, { cache: 'no-store' });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      sourceName: string;
      importedAtIso: string;
      eventCount: number;
      rangeStart: string;
      rangeEnd: string;
      events: ParsedCalendarEvent[];
    };
    if (!Array.isArray(json.events)) return null;
    return {
      id: 'secondary',
      sourceName: json.sourceName || 'basic.txt (NA Territory)',
      sourceType: 'builtin_basic',
      importedAtIso: json.importedAtIso || new Date().toISOString(),
      eventCount: json.events.length,
      rangeStart: json.rangeStart || json.events[0]?.dateIso || '',
      rangeEnd: json.rangeEnd || json.events[json.events.length - 1]?.dateIso || '',
      events: json.events,
    };
  } catch {
    return null;
  }
}

export async function fetchFullRawBasicCalendar(): Promise<StoredCalendarDataset> {
  const res = await fetch(BASIC_CALENDAR_RAW_ICS_PATH, { cache: 'no-store' });
  if (!res.ok) {
    throw new Error('Could not load basic.txt archive.');
  }
  const text = await res.text();
  return parseIcsCalendarText(text, 'basic.txt (Full 2021–2027 · NA Territory)', 'secondary');
}

const RANK_PRIORITY: Record<LcDayRank, number> = {
  triduum: 7,
  lc_solemnity: 6,
  solemnity: 5,
  feast: 4,
  sunday: 3,
  memorial: 2,
  weekday: 1,
};

function eventToBaseDay(ev: ParsedCalendarEvent, source: 'primary' | 'secondary'): MergedCalendarDay {
  return {
    dateIso: ev.dateIso,
    dayOfWeekEn: getDayOfWeekEn(ev.dateIso),
    title: ev.title,
    rank: ev.rank,
    color: ev.color ?? 'green',
    cmLatin: ev.cmLatin,
    fastAndAbstinence: ev.fastAndAbstinence,
    noAbstinence: ev.noAbstinence,
    plenaryIndulgence: ev.plenaryIndulgence,
    candles: ev.candles,
    mealAntiphon: ev.mealAntiphon,
    complineAntiphon: ev.complineAntiphon,
    preface: ev.preface,
    eucharisticPrayer: ev.eucharisticPrayer,
    hasIncense: ev.hasIncense,
    isHolyDay: ev.isHolyDay,
    sources: [source],
    secondaryTitles: source === 'secondary' ? [ev.title] : undefined,
    secondaryDescriptions:
      source === 'secondary' && ev.description
        ? [{ title: ev.title, description: ev.description }]
        : undefined,
  };
}

export function buildMergedCalendarMonths(
  builtinMonths: LcCalendarMonth[],
  primaryCustom: StoredCalendarDataset | null,
  secondary: StoredCalendarDataset | null,
  mergeMode: CalendarMergeMode,
  secondaryEnabled: boolean,
): LcCalendarMonth[] {
  const usePrimary = mergeMode !== 'secondary_only';
  const useSecondary = secondaryEnabled && secondary !== null && mergeMode !== 'primary_only';

  const daysMap = new Map<string, MergedCalendarDay>();
  const monthMetaMap = new Map<string, LcCalendarMonth>();

  for (const m of builtinMonths) {
    monthMetaMap.set(m.yearMonth, m);
  }

  if (usePrimary) {
    if (primaryCustom) {
      for (const ev of primaryCustom.events) {
        const existing = daysMap.get(ev.dateIso);
        if (!existing) {
          daysMap.set(ev.dateIso, eventToBaseDay(ev, 'primary'));
        } else if ((RANK_PRIORITY[ev.rank] ?? 0) > (RANK_PRIORITY[existing.rank] ?? 0)) {
          daysMap.set(ev.dateIso, {
            ...existing,
            title: `${ev.title} · ${existing.title}`,
            rank: ev.rank,
            color: ev.color ?? existing.color,
            candles: existing.candles ?? ev.candles,
            mealAntiphon: existing.mealAntiphon ?? ev.mealAntiphon,
            complineAntiphon: existing.complineAntiphon ?? ev.complineAntiphon,
            preface: existing.preface ?? ev.preface,
            eucharisticPrayer: existing.eucharisticPrayer ?? ev.eucharisticPrayer,
            hasIncense: existing.hasIncense || ev.hasIncense,
            isHolyDay: existing.isHolyDay || ev.isHolyDay,
          });
        } else if (!existing.title.toLowerCase().includes(ev.title.toLowerCase())) {
          daysMap.set(ev.dateIso, {
            ...existing,
            title: `${existing.title} · ${ev.title}`,
          });
        }
      }
    } else {
      for (const m of builtinMonths) {
        for (const d of m.days) {
          daysMap.set(d.dateIso, { ...d, sources: ['primary'] });
        }
      }
    }
  }

  if (useSecondary && secondary) {
    const secByDate = new Map<string, ParsedCalendarEvent[]>();
    for (const ev of secondary.events) {
      const list = secByDate.get(ev.dateIso) ?? [];
      list.push(ev);
      secByDate.set(ev.dateIso, list);
    }

    for (const [dateIso, secList] of secByDate.entries()) {
      const sorted = [...secList].sort(
        (a, b) => (RANK_PRIORITY[b.rank] ?? 0) - (RANK_PRIORITY[a.rank] ?? 0),
      );
      const top = sorted[0];
      const existing = daysMap.get(dateIso);
      const combinedDescriptions = sorted
        .filter((e) => e.description && e.description.trim().length > 0)
        .map((e) => ({ title: e.title, description: e.description!.trim() }));
      const secTitles = Array.from(new Set(sorted.map((e) => e.title.trim()).filter(Boolean)));
      const anyCandles = sorted.find((e) => e.candles)?.candles;
      const anyMealAnt = sorted.find((e) => e.mealAntiphon)?.mealAntiphon;
      const anyComplineAnt = sorted.find((e) => e.complineAntiphon)?.complineAntiphon;
      const anyPreface = sorted.find((e) => e.preface)?.preface;
      const anyEp = sorted.find((e) => e.eucharisticPrayer)?.eucharisticPrayer;
      const anyIncense = sorted.some((e) => e.hasIncense);
      const anyHolyDay = sorted.some((e) => e.isHolyDay);
      const anyFast = sorted.some((e) => e.fastAndAbstinence);
      const anyNoAbst = sorted.some((e) => e.noAbstinence);
      const anyPlenary = sorted.some((e) => e.plenaryIndulgence);
      const anyCmLatin = sorted.some((e) => e.cmLatin);

      if (!existing) {
        const base = eventToBaseDay(top, 'secondary');
        daysMap.set(dateIso, {
          ...base,
          candles: anyCandles,
          mealAntiphon: anyMealAnt,
          complineAntiphon: anyComplineAnt,
          preface: anyPreface,
          eucharisticPrayer: anyEp,
          hasIncense: anyIncense || undefined,
          isHolyDay: anyHolyDay || undefined,
          fastAndAbstinence: anyFast || undefined,
          noAbstinence: anyNoAbst || undefined,
          plenaryIndulgence: anyPlenary || undefined,
          cmLatin: anyCmLatin || undefined,
          secondaryTitles: secTitles,
          secondaryDescriptions: combinedDescriptions,
        });
      } else {
        const preferSec = mergeMode === 'prefer_secondary';
        daysMap.set(dateIso, {
          ...existing,
          title: preferSec ? top.title : existing.title,
          rank: preferSec
            ? top.rank
            : (RANK_PRIORITY[top.rank] ?? 0) > (RANK_PRIORITY[existing.rank] ?? 0)
              ? top.rank
              : existing.rank,
          color: preferSec ? top.color ?? existing.color : existing.color,
          cmLatin: existing.cmLatin || anyCmLatin || undefined,
          fastAndAbstinence: existing.fastAndAbstinence || anyFast || undefined,
          noAbstinence: existing.noAbstinence || anyNoAbst || undefined,
          plenaryIndulgence: existing.plenaryIndulgence || anyPlenary || undefined,
          candles: anyCandles ?? existing.candles,
          mealAntiphon: anyMealAnt ?? existing.mealAntiphon,
          complineAntiphon: anyComplineAnt ?? existing.complineAntiphon,
          preface: anyPreface ?? existing.preface,
          eucharisticPrayer: anyEp ?? existing.eucharisticPrayer,
          hasIncense: anyIncense || existing.hasIncense || undefined,
          isHolyDay: anyHolyDay || existing.isHolyDay || undefined,
          sources: existing.sources.includes('secondary')
            ? existing.sources
            : [...existing.sources, 'secondary'],
          secondaryTitles: secTitles,
          secondaryDescriptions: combinedDescriptions,
        });
      }
    }
  }

  const byYm = new Map<string, MergedCalendarDay[]>();
  for (const d of daysMap.values()) {
    const ym = d.dateIso.slice(0, 7);
    const list = byYm.get(ym) ?? [];
    list.push(d);
    byYm.set(ym, list);
  }

  const allYms = Array.from(byYm.keys()).sort();
  return allYms.map((ym) => {
    const [yStr, mStr] = ym.split('-');
    const year = Number(yStr);
    const month = Number(mStr);
    const existingMeta = monthMetaMap.get(ym);
    const days = (byYm.get(ym) ?? []).sort((a, b) => a.dateIso.localeCompare(b.dateIso));
    return {
      yearMonth: ym,
      year,
      month,
      monthNameEn:
        existingMeta?.monthNameEn ?? `${MONTH_NAMES_EN[month - 1] ?? mStr} ${year}`,
      monthNameEs:
        existingMeta?.monthNameEs ?? `${MONTH_NAMES_ES[month - 1] ?? mStr} ${year}`,
      liturgicalCycleNote:
        existingMeta?.liturgicalCycleNote ??
        `Calendar ${year} · ${days.length} days`,
      directives: existingMeta?.directives ?? [],
      days,
    };
  });
}

export function exportMergedCalendarJson(
  months: LcCalendarMonth[],
  primaryName: string,
  secondaryName: string | null,
): void {
  const payload = {
    exportedAtIso: new Date().toISOString(),
    sources: secondaryName ? [primaryName, secondaryName] : [primaryName],
    months,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `liturgical-calendar-merged-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

function escapeIcsText(val: string): string {
  return val
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function exportMergedCalendarIcs(months: LcCalendarMonth[]): void {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Weekly Liturgical Ordo//Merged Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:LC Liturgical Calendar (Merged)',
  ];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  for (const m of months) {
    for (const day of m.days as MergedCalendarDay[]) {
      const dtStart = day.dateIso.replace(/-/g, '');
      const [y, mo, d] = day.dateIso.split('-').map(Number);
      const next = new Date(Date.UTC(y, mo - 1, d + 1));
      const dtEnd = `${next.getUTCFullYear()}${String(next.getUTCMonth() + 1).padStart(
        2,
        '0',
      )}${String(next.getUTCDate()).padStart(2, '0')}`;
      const descParts: string[] = [];
      if (day.candles) descParts.push(`Candles: ${day.candles}`);
      if (day.mealAntiphon) descParts.push(`Meal Antiphon: ${day.mealAntiphon}`);
      if (day.eucharisticPrayer) descParts.push(`EP: ${day.eucharisticPrayer}`);
      if (day.preface) descParts.push(`Preface: ${day.preface}`);
      if (day.notes?.length) descParts.push(...day.notes);
      if (day.secondaryDescriptions?.length) {
        for (const sd of day.secondaryDescriptions) {
          descParts.push(`[${sd.title}]\n${sd.description}`);
        }
      }
      lines.push(
        'BEGIN:VEVENT',
        `UID:${dtStart}-ordo-merged@lc`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${dtStart}`,
        `DTEND;VALUE=DATE:${dtEnd}`,
        `SUMMARY:${escapeIcsText(day.title)}`,
        `DESCRIPTION:${escapeIcsText(descParts.join('\n\n'))}`,
        'STATUS:CONFIRMED',
        'TRANSP:TRANSPARENT',
        'END:VEVENT',
      );
    }
  }
  lines.push('END:VCALENDAR');
  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `liturgical-calendar-merged-${new Date().toISOString().slice(0, 10)}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}
