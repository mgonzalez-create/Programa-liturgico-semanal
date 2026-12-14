import * as XLSX from 'xlsx';
import {
  Brother,
  ChapelSlot,
  HomilyAssignment,
  MassAssignmentRow,
  Priest,
  WeekType,
  WeeklySchedule,
} from '../types/liturgy';
import {
  addDays,
  formatIsoDate,
  getLiturgicalWeekInfo,
  getMondayOfWeek,
  parseIsoDate,
} from './liturgicalCalendar';

export interface ParsedImportedWeek {
  importId: string;
  sourceName: string;
  sheetName: string;
  dateConfidence: 'exact' | 'inferred';
  assignedCount: number;
  schedule: WeeklySchedule;
}

const MONTH_LOOKUP: Record<string, number> = {
  jan: 0,
  january: 0,
  ene: 0,
  enero: 0,
  feb: 1,
  february: 1,
  febrero: 1,
  mar: 2,
  march: 2,
  marzo: 2,
  apr: 3,
  april: 3,
  abr: 3,
  abril: 3,
  may: 4,
  mayo: 4,
  jun: 5,
  june: 5,
  junio: 5,
  jul: 6,
  july: 6,
  julio: 6,
  aug: 7,
  august: 7,
  ago: 7,
  agosto: 7,
  sep: 8,
  sept: 8,
  september: 8,
  septiembre: 8,
  oct: 9,
  october: 9,
  octubre: 9,
  nov: 10,
  november: 10,
  noviembre: 10,
  dec: 11,
  december: 11,
  dic: 11,
  diciembre: 11,
};

function normText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).replace(/\r\n/g, '\n').trim();
}

function stripNamePrefixes(raw: string): string {
  return raw
    .replace(/^\*+/, '')
    .replace(/\*/g, '')
    .replace(/^(br|bro|hno|fr|padre|p)\.\s*/i, '')
    .replace(/^(br|bro|hno)\s+/i, '')
    .trim();
}

function matchBrother(raw: string, brothers: Brother[]): { name: string; brother?: Brother } {
  const trimmed = raw.replace(/^\*+/, '').replace(/\*+$/, '').trim();
  if (!trimmed) return { name: '' };
  if (/^deacon$/i.test(trimmed)) return { name: '' };
  if (/^t\.?b\.?d\.?$/i.test(trimmed)) return { name: 'T.B.D.' };
  if (/^(thanksgiving|christmas|the immaculate conception|our lady of guadalupe|adoration.*)$/i.test(trimmed)) {
    return { name: trimmed };
  }

  const stripped = stripNamePrefixes(trimmed);
  const targetNorm = normText(stripped);
  if (!targetNorm) return { name: '' };

  // 1. Exact full name match (ignoring Br. prefix and accents)
  for (const b of brothers) {
    if (normText(stripNamePrefixes(b.name)) === targetNorm) {
      return { name: b.name, brother: b };
    }
  }

  // 2. Match initial(s) + surname (e.g. "B. Bedolla", "J. P. Gonzalez", "J P Pedraza")
  const tokens = targetNorm.split(' ').filter(Boolean);
  if (tokens.length >= 2) {
    const firstPart = tokens[0];
    const lastTokens = tokens.filter((t, idx) => idx > 0 && t.length > 1);
    const surnameTail = lastTokens.length > 0 ? lastTokens.join(' ') : tokens[tokens.length - 1];

    const candidates = brothers.filter((b) => {
      const bTokens = normText(stripNamePrefixes(b.name)).split(' ').filter(Boolean);
      if (bTokens.length < 2) return false;
      const firstInitialMatches = bTokens[0].startsWith(firstPart[0]);
      const bFull = bTokens.join(' ');
      return firstInitialMatches && bFull.includes(surnameTail);
    });

    if (candidates.length === 1) {
      return { name: candidates[0].name, brother: candidates[0] };
    }
    if (candidates.length > 1 && tokens.length >= 3) {
      // Narrow by second initial if provided (e.g. "J P Pedraza" vs "J P Gonzalez")
      const secondInit = tokens[1][0];
      const narrowed = candidates.filter((b) => {
        const bTokens = normText(stripNamePrefixes(b.name)).split(' ').filter(Boolean);
        return bTokens[1]?.startsWith(secondInit);
      });
      if (narrowed.length === 1) {
        return { name: narrowed[0].name, brother: narrowed[0] };
      }
    }
  }

  // 3. Unique last name or substring match
  if (tokens.length >= 1) {
    const last = tokens[tokens.length - 1];
    if (last.length >= 4) {
      const byLast = brothers.filter((b) =>
        normText(stripNamePrefixes(b.name)).split(' ').includes(last),
      );
      if (byLast.length === 1) {
        return { name: byLast[0].name, brother: byLast[0] };
      }
    }
  }

  // Fallback: keep formatted name so rotation/display retains historical record
  const hasPrefix = /^(br|bro)\./i.test(trimmed);
  return { name: hasPrefix ? trimmed : `Br. ${stripped}` };
}

function matchPriest(raw: string, priests: Priest[]): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^open$/i.test(trimmed)) return 'Open';
  if (/^t\.?b\.?d\.?$/i.test(trimmed)) return 'T.B.D.';

  const stripped = stripNamePrefixes(trimmed);
  const targetNorm = normText(stripped);
  if (!targetNorm) return trimmed;

  for (const p of priests) {
    if (normText(stripNamePrefixes(p.name)) === targetNorm) {
      return p.name;
    }
  }

  const tokens = targetNorm.split(' ').filter(Boolean);
  const last = tokens[tokens.length - 1];
  if (last && last.length >= 4) {
    const matches = priests.filter((p) =>
      normText(stripNamePrefixes(p.name)).split(' ').includes(last),
    );
    if (matches.length === 1) return matches[0].name;
  }

  return trimmed;
}

function inferAcademicYear(monthIdx: number): number {
  const now = new Date();
  const curYear = now.getUTCFullYear();
  const curMonth = now.getUTCMonth();
  // Formation academic year spans roughly Aug..Dec -> 2026 (or current) and Jan..Jul -> 2026/2027
  if (curMonth >= 8 && monthIdx <= 4) {
    return curYear; // earlier in current calendar year
  }
  return curYear;
}

function parseDateFromText(
  text: string,
): { mondayIso: string; confidence: 'exact' | 'inferred' } | null {
  const clean = text.trim();
  if (!clean) return null;

  // ISO YYYY-MM-DD
  const isoMatch = clean.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]) - 1;
    const d = Number(isoMatch[3]);
    if (m >= 0 && m <= 11 && d >= 1 && d <= 31) {
      const mon = getMondayOfWeek(new Date(Date.UTC(y, m, d)));
      return { mondayIso: formatIsoDate(mon), confidence: 'exact' };
    }
  }

  // Month name + day (+ optional end date + optional year)
  const monthNames = Object.keys(MONTH_LOOKUP).join('|');
  const textDateRegex = new RegExp(
    `\\b(${monthNames})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:\\s*[-–—to]+\\s*(?:(?:${monthNames})\\.?\\s+)?\\d{1,2}(?:st|nd|rd|th)?)?(?:,?\\s*(20\\d{2}))?`,
    'i',
  );
  const mMatch = clean.match(textDateRegex);
  if (mMatch) {
    const monthKey = mMatch[1].toLowerCase();
    const monthIdx = MONTH_LOOKUP[monthKey];
    const day = Number(mMatch[2]);
    const explicitYear = mMatch[3] ? Number(mMatch[3]) : null;
    if (monthIdx !== undefined && day >= 1 && day <= 31) {
      const year = explicitYear ?? inferAcademicYear(monthIdx);
      const mon = getMondayOfWeek(new Date(Date.UTC(year, monthIdx, day)));
      return {
        mondayIso: formatIsoDate(mon),
        confidence: explicitYear ? 'exact' : 'inferred',
      };
    }
  }

  // Numeric MM/DD/YYYY or MM-DD-YYYY
  const slashMatch = clean.match(/\b(\d{1,2})[\/\-](\d{1,2})[\/\-](20\d{2})\b/);
  if (slashMatch) {
    const first = Number(slashMatch[1]);
    const second = Number(slashMatch[2]);
    const y = Number(slashMatch[3]);
    // Assume US MM/DD/YYYY unless first > 12
    const m = first > 12 ? second - 1 : first - 1;
    const d = first > 12 ? first : second;
    if (m >= 0 && m <= 11 && d >= 1 && d <= 31) {
      const mon = getMondayOfWeek(new Date(Date.UTC(y, m, d)));
      return { mondayIso: formatIsoDate(mon), confidence: 'exact' };
    }
  }

  return null;
}

function normalizeTimeLabel(raw: string): string {
  const clean = raw.trim();
  const match = clean.match(/(\d{1,2}:\d{2})/);
  return match ? match[1] : clean;
}

function normalizePlaceKey(raw: string): string {
  const norm = normText(raw).replace(/\s+/g, ' ');
  if (norm === 'humanist chape') return 'humanist chapel';
  if (norm === 'novice chapel') return 'novices chapel';
  return norm;
}

function isNonMassSectionLabel(text: string): boolean {
  const n = normText(text);
  if (!n) return false;
  return (
    n.includes('homil') ||
    n.includes('altar server') ||
    n === 'community' ||
    n === 'gifts' ||
    n === 'readers' ||
    n.includes('cross bearer') ||
    n.includes('eucharistic') ||
    n.includes('prayers of the faithful') ||
    n === 'notes' ||
    n.includes('latin') ||
    n.includes('through the kingdom')
  );
}

function looksLikeChapelPlace(rawPlace: string): boolean {
  const n = normText(rawPlace);
  if (!n) return false;
  return (
    n.includes('chapel') ||
    n.includes('oratory') ||
    n.includes('capilla') ||
    n.includes('oratorio') ||
    n.includes('church') ||
    n.includes('basilica') ||
    n.includes('sanctuary')
  );
}

function looksLikeDateOrWeekday(raw: string): boolean {
  const n = normText(raw);
  if (!n) return false;
  const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
  if (weekdays.some((w) => n === w || n.startsWith(`${w} `))) return true;
  const monthNames = Object.keys(MONTH_LOOKUP);
  if (monthNames.some((m) => new RegExp(`\\b${m}\\b`).test(n)) && /\d/.test(n)) return true;
  return false;
}

function findRowContaining(
  matrix: string[][],
  needleNorm: string,
  startRow = 0,
): number {
  for (let r = startRow; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (normText(matrix[r][c] ?? '') === needleNorm || normText(matrix[r][c] ?? '').includes(needleNorm)) {
        return r;
      }
    }
  }
  return -1;
}

function nextNonEmptyRight(row: string[], startCol: number, maxCol = row.length - 1): string {
  for (let c = startCol; c <= Math.min(maxCol, row.length - 1); c++) {
    const v = cleanCell(row[c]);
    if (v) return v;
  }
  return '';
}

function parseHomilyDate(rawDate: string, mondayIso: string): string {
  const clean = rawDate.trim();
  if (!clean) return mondayIso;
  const mon = parseIsoDate(mondayIso);
  const year = mon.getUTCFullYear();

  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) return clean;

  const monthNames = Object.keys(MONTH_LOOKUP).join('|');
  const mRegex = new RegExp(`\\b(${monthNames})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s*(20\\d{2}))?`, 'i');
  const m = clean.match(mRegex);
  if (m) {
    const mIdx = MONTH_LOOKUP[m[1].toLowerCase()];
    const day = Number(m[2]);
    let targetYear = m[3] ? Number(m[3]) : year;
    if (!m[3] && mon.getUTCMonth() === 11 && mIdx === 0) targetYear = year + 1;
    if (!m[3] && mon.getUTCMonth() === 0 && mIdx === 11) targetYear = year - 1;
    if (mIdx !== undefined && day >= 1 && day <= 31) {
      return formatIsoDate(new Date(Date.UTC(targetYear, mIdx, day)));
    }
  }

  // Check weekday name (e.g. "Wednesday", "Friday")
  const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
  const idx = days.findIndex((d) => normText(clean).includes(d));
  if (idx >= 0) {
    return formatIsoDate(addDays(mon, idx));
  }

  return clean;
}

export function rebuildImportedScheduleMetadata(
  schedule: WeeklySchedule,
  newMondayIso: string,
  newWeekType: WeekType,
): WeeklySchedule {
  const mon = getMondayOfWeek(parseIsoDate(newMondayIso));
  const resolvedMon = formatIsoDate(mon);
  const endIso = formatIsoDate(addDays(mon, 6));
  const lit = getLiturgicalWeekInfo(resolvedMon);
  return {
    ...schedule,
    id: resolvedMon,
    startDate: resolvedMon,
    endDate: endIso,
    weekType: newWeekType,
    liturgicalWeekEn: lit.liturgicalWeekEn,
    liturgicalWeekEs: lit.liturgicalWeekEs,
    liturgicalSeasonEs: lit.liturgicalSeasonEs,
    liturgicalColor: lit.liturgicalColor,
    dateRangeLabel: lit.dateRangeLabel,
  };
}

export function parseScheduleMatrix(
  rawMatrix: unknown[][],
  sourceName: string,
  sheetName: string,
  brothers: Brother[],
  chapels: ChapelSlot[],
  priests: Priest[],
): ParsedImportedWeek | null {
  const matrix: string[][] = rawMatrix.map((row) =>
    Array.isArray(row) ? row.map((cell) => cleanCell(cell)) : [],
  );

  const nonEmptyCells = matrix.flat().filter(Boolean).length;
  if (nonEmptyCells < 6) return null;

  // Verify this looks like a weekly ordo sheet
  const flatNorm = normText(matrix.slice(0, 40).flat().join(' '));
  const looksLikeOrdo =
    flatNorm.includes('mass schedule') ||
    flatNorm.includes('altar server') ||
    flatNorm.includes('acolyte') ||
    flatNorm.includes('liturgy schedule') ||
    flatNorm.includes('readers');
  if (!looksLikeOrdo) return null;

  // 1. Detect Monday start date from top rows, then sheetName, then sourceName
  let detectedDate: { mondayIso: string; confidence: 'exact' | 'inferred' } | null = null;
  for (let r = 0; r < Math.min(10, matrix.length); r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      const cell = matrix[r][c];
      if (!cell) continue;
      const parsed = parseDateFromText(cell);
      if (parsed) {
        detectedDate = parsed;
        break;
      }
    }
    if (detectedDate) break;
  }
  if (!detectedDate) {
    detectedDate = parseDateFromText(sheetName) ?? parseDateFromText(sourceName);
  }
  const fallbackMon = formatIsoDate(getMondayOfWeek(new Date()));
  const startDate = detectedDate?.mondayIso ?? fallbackMon;
  const dateConfidence: 'exact' | 'inferred' = detectedDate ? detectedDate.confidence : 'inferred';
  const lit = getLiturgicalWeekInfo(startDate);
  const endDate = formatIsoDate(addDays(parseIsoDate(startDate), 6));

  // Optional liturgical heading override from row 3/4 if present
  let customLiturgicalHeading = '';
  for (let r = 0; r < Math.min(7, matrix.length); r++) {
    const rowText = matrix[r].filter(Boolean).join(' ').trim();
    const rowNorm = normText(rowText);
    if (
      rowText &&
      !rowNorm.includes('thy kingdom') &&
      !rowNorm.includes('liturgy schedule') &&
      !rowNorm.includes('mass schedule') &&
      (rowNorm.includes('week') ||
        rowNorm.includes('advent') ||
        rowNorm.includes('lent') ||
        rowNorm.includes('easter') ||
        rowNorm.includes('christmas') ||
        rowNorm.includes('ordinary') ||
        rowNorm.includes('octave'))
    ) {
      customLiturgicalHeading = rowText;
      break;
    }
  }

  // 2. Parse Mass Schedule
  const massRows: MassAssignmentRow[] = chapels.map((c) => ({
    slotId: c.id,
    place: c.place,
    time: c.time,
    priest: c.priest,
    acolyte: '',
  }));

  const placeHeaderRowIdx = findRowContaining(matrix, 'place');
  const altarHeaderRowIdx = findRowContaining(matrix, 'altar server');
  const massStartRow = placeHeaderRowIdx >= 0 ? placeHeaderRowIdx + 1 : 9;
  const massEndLimit = altarHeaderRowIdx > massStartRow ? altarHeaderRowIdx : Math.min(matrix.length, massStartRow + 22);

  let placeHeaderCol = 1;
  let timeHeaderCol = 2;
  let priestHeaderCol = 3;
  let acolyteHeaderCol = 5;

  if (placeHeaderRowIdx >= 0) {
    const headerRow = matrix[placeHeaderRowIdx];
    headerRow.forEach((cell, cIdx) => {
      const n = normText(cell);
      if (n === 'place') placeHeaderCol = cIdx;
      else if (n === 'time') timeHeaderCol = cIdx;
      else if (n === 'priest') priestHeaderCol = cIdx;
      else if (n === 'acolyte') acolyteHeaderCol = cIdx;
    });
  }

  let currentPlaceContext = '';
  const usedSlotIndices = new Set<number>();

  for (let r = massStartRow; r < massEndLimit; r++) {
    const row = matrix[r];
    if (!row) continue;
    const rawPlace = cleanCell(row[placeHeaderCol]);
    const rawTime = normalizeTimeLabel(cleanCell(row[timeHeaderCol]));
    const rawPriest = nextNonEmptyRight(row, priestHeaderCol, Math.max(priestHeaderCol + 1, acolyteHeaderCol - 1));
    const rawAcolyte = nextNonEmptyRight(row, acolyteHeaderCol, acolyteHeaderCol + 2);
    const rowJoinedNorm = normText(row.join(' '));

    if (!rawPlace && !rawTime && !rawPriest && !rawAcolyte) continue;
    if (
      isNonMassSectionLabel(rawPlace) ||
      isNonMassSectionLabel(rowJoinedNorm) ||
      isNonMassSectionLabel(rawPriest)
    ) {
      break;
    }

    // Skip stray date/weekday lines (e.g. from an adjacent/inline Homily block) without corrupting currentPlaceContext
    if (looksLikeDateOrWeekday(rawPlace)) {
      continue;
    }

    if (rawPlace) {
      currentPlaceContext = rawPlace;
    }

    const placeKey = normalizePlaceKey(rawPlace || currentPlaceContext);
    let slotIdx = -1;

    // Match against chapels list by normalized place + time
    for (let i = 0; i < chapels.length; i++) {
      if (usedSlotIndices.has(i)) continue;
      // Determine effective place name for chapel i (if empty, inherit previous non-empty chapel)
      let chapelPlace = chapels[i].place;
      if (!chapelPlace.trim()) {
        for (let k = i - 1; k >= 0; k--) {
          if (chapels[k].place.trim()) {
            chapelPlace = chapels[k].place;
            break;
          }
        }
      }
      const cPlaceKey = normalizePlaceKey(chapelPlace);
      const cTime = normalizeTimeLabel(chapels[i].time);

      if (placeKey && cPlaceKey === placeKey && (!rawTime || cTime === rawTime)) {
        slotIdx = i;
        break;
      }
    }

    // Fallback: match by priest name only if place was missing or genuinely looks like a chapel/oratory
    if (
      slotIdx === -1 &&
      rawPriest &&
      normText(rawPriest) !== 'open' &&
      (!rawPlace || looksLikeChapelPlace(rawPlace))
    ) {
      const matchedPriest = matchPriest(rawPriest, priests);
      const pNorm = normText(stripNamePrefixes(matchedPriest));
      for (let i = 0; i < chapels.length; i++) {
        if (usedSlotIndices.has(i)) continue;
        if (normText(stripNamePrefixes(chapels[i].priest)) === pNorm) {
          slotIdx = i;
          break;
        }
      }
    }

    const matchedPriestName = rawPriest ? matchPriest(rawPriest, priests) : '';
    const matchedAcolyte = rawAcolyte ? matchBrother(rawAcolyte, brothers).name : '';

    if (slotIdx >= 0) {
      usedSlotIndices.add(slotIdx);
      massRows[slotIdx] = {
        ...massRows[slotIdx],
        priest: matchedPriestName || massRows[slotIdx].priest,
        acolyte: matchedAcolyte,
      };
    } else if (
      rawPlace.trim() &&
      (looksLikeChapelPlace(rawPlace) || (/\d{1,2}:\d{2}/.test(rawTime) && !isNonMassSectionLabel(rawPlace))) &&
      !isNonMassSectionLabel(rawPlace) &&
      !looksLikeDateOrWeekday(rawPlace)
    ) {
      massRows.push({
        slotId: `imported-${r}`,
        place: rawPlace,
        time: rawTime || '7:30',
        priest: matchedPriestName || 'Open',
        acolyte: matchedAcolyte,
      });
    }
  }

  // 3. Parse Altar Servers & Thurifer & Gifts
  let server1 = '';
  let server2 = '';
  let thurifer = '';
  const gifts: [string, string] = ['', ''];
  const altarAndGiftsBrothers: Brother[] = [];

  let serverCount = 0;
  for (let r = 0; r < matrix.length; r++) {
    const row = matrix[r];
    for (let c = 0; c < Math.min(3, row.length); c++) {
      const cellNorm = normText(row[c] ?? '');
      if (!cellNorm) continue;

      if (cellNorm.startsWith('altar server') && !cellNorm.includes('altar servers')) {
        const val = nextNonEmptyRight(row, c + 1, c + 3);
        const matched = matchBrother(val, brothers);
        if (matched.brother) altarAndGiftsBrothers.push(matched.brother);
        if (serverCount === 0) {
          server1 = matched.name;
          serverCount++;
        } else if (serverCount === 1) {
          server2 = matched.name;
          serverCount++;
        }
        break;
      }

      if (cellNorm.startsWith('thurifer')) {
        const val = nextNonEmptyRight(row, c + 1, c + 3);
        const matched = matchBrother(val, brothers);
        if (matched.brother) altarAndGiftsBrothers.push(matched.brother);
        thurifer = matched.name;
        break;
      }

      if (cellNorm === 'gifts') {
        const g1Raw = nextNonEmptyRight(row, c + 1, c + 3);
        const m1 = matchBrother(g1Raw, brothers);
        if (m1.brother) altarAndGiftsBrothers.push(m1.brother);
        gifts[0] = m1.name;

        const nextRow = matrix[r + 1];
        if (nextRow) {
          const g2Raw = nextNonEmptyRight(nextRow, c + 1, c + 3);
          const m2 = matchBrother(g2Raw, brothers);
          if (m2.brother) altarAndGiftsBrothers.push(m2.brother);
          gifts[1] = m2.name;
        }
        break;
      }
    }
  }

  // 4. Parse Homilies (supports both "Homily" and "Homilies")
  const homilies: HomilyAssignment[] = [];
  const homilyHeaderRow = findRowContaining(matrix, 'homil');
  const readersHeaderRowForBounds = findRowContaining(matrix, 'readers');
  const readersColBound =
    readersHeaderRowForBounds >= 0
      ? matrix[readersHeaderRowForBounds].findIndex((c) => normText(c) === 'readers')
      : -1;
  if (homilyHeaderRow >= 0) {
    const hCol = matrix[homilyHeaderRow].findIndex((c) => {
      const n = normText(c);
      return n === 'homily' || n === 'homilies' || n.startsWith('homil');
    });
    const colStart = hCol >= 0 ? hCol : 1;
    const maxPriestCol =
      readersColBound > colStart + 1 ? Math.min(colStart + 2, readersColBound - 1) : colStart + 2;

    // Check if an inline date+priest entry sits on the same header row to the right
    const inlineVal = nextNonEmptyRight(matrix[homilyHeaderRow], colStart + 1, maxPriestCol);
    if (inlineVal && (/fr\.|padre|p\./i.test(inlineVal) || /^t\.?b\.?d\.?$/i.test(inlineVal))) {
      homilies.push({
        id: `imp-hom-${homilyHeaderRow}-inline`,
        date: startDate,
        priest: matchPriest(inlineVal, priests),
      });
    }

    let pendingMonthPrefix = '';
    for (let r = homilyHeaderRow + 1; r < Math.min(matrix.length, homilyHeaderRow + 16); r++) {
      const row = matrix[r];
      const leftVal = cleanCell(row[colStart]);
      const leftNorm = normText(leftVal);
      if (
        leftNorm.includes('cross') ||
        leftNorm.includes('eucharistic') ||
        leftNorm.includes('notes') ||
        leftNorm.includes('altar server') ||
        leftNorm === 'community' ||
        leftNorm === 'gifts' ||
        leftNorm === 'readers' ||
        leftNorm.includes('prayers') ||
        leftNorm === 'place'
      ) {
        break;
      }

      let rightVal = '';
      for (let c = colStart + 1; c <= Math.min(maxPriestCol, row.length - 1); c++) {
        const cand = cleanCell(row[c]);
        if (!cand) continue;
        if (looksLikeDateOrWeekday(cand) || /^\d{1,2}$/.test(cand)) continue;
        rightVal = cand;
        break;
      }

      if (!leftVal && !rightVal) continue;
      if (leftVal && MONTH_LOOKUP[leftNorm] !== undefined && !rightVal) {
        pendingMonthPrefix = leftVal;
        continue;
      }
      if (!leftVal) continue;

      const combinedLeft =
        pendingMonthPrefix && /^\d{1,2}(?:st|nd|rd|th)?$/i.test(leftVal)
          ? `${pendingMonthPrefix} ${leftVal}`
          : leftVal;
      pendingMonthPrefix = '';

      if (rightVal && !/^open$/i.test(rightVal) && !/^\d{1,2}:\d{2}$/.test(rightVal)) {
        homilies.push({
          id: `imp-hom-${r}`,
          date: parseHomilyDate(combinedLeft, startDate),
          priest: matchPriest(rightVal, priests),
        });
      }
    }
  }

  // 5. Parse Readers (1st section Mon..Sun + Sunday 2nd reader) and Week 2 Readers (prayersOfTheFaithful 0..6 + Sunday 2nd reader 7)
  const readers = Array(8).fill('');
  const prayersOfTheFaithful = Array(8).fill('');
  const readerBrothers: Brother[] = [];
  const readerDayLabels: Record<number, string> = {};
  const nextReaderDayLabels: Record<number, string> = {};

  const readersHeaderRow = findRowContaining(matrix, 'readers');
  const prayersHeaderRow = findRowContaining(matrix, 'prayers of the faithful');
  const secondPrayersHeaderRow =
    prayersHeaderRow >= 0
      ? findRowContaining(matrix, 'prayers of the faithful', prayersHeaderRow + 1)
      : -1;

  const DAYS_ORDER = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

  const resolveReaderDayIdx = (rawLabel: string): number => {
    const n = normText(rawLabel);
    if (!n) return -1;
    const exact = DAYS_ORDER.indexOf(n);
    if (exact >= 0) return exact;
    for (let i = 0; i < DAYS_ORDER.length; i++) {
      if (n.startsWith(DAYS_ORDER[i])) return i;
    }
    return -1;
  };

  if (readersHeaderRow >= 0) {
    const endReadersSearch =
      prayersHeaderRow > readersHeaderRow
        ? prayersHeaderRow
        : Math.min(matrix.length, readersHeaderRow + 16);
    let sundayRowIdx = -1;
    let lastMatchedDayIdx = -1;
    for (let r = readersHeaderRow + 1; r < endReadersSearch; r++) {
      const row = matrix[r];
      for (let c = 3; c < row.length; c++) {
        const cellText = cleanCell(row[c]);
        if (!cellText) continue;
        let dayIdx = resolveReaderDayIdx(cellText);
        // Handle special feast labels like "Thanksgiving Day" / "Our Lady of Guadalupe" that sit in the weekday column next to a day number
        if (dayIdx === -1 && c <= 5 && /^\d{1,2}$/.test(cleanCell(row[c + 1])) && lastMatchedDayIdx >= 0 && lastMatchedDayIdx < 6) {
          dayIdx = lastMatchedDayIdx + 1;
          readerDayLabels[dayIdx] = cellText;
        }
        if (dayIdx >= 0) {
          lastMatchedDayIdx = dayIdx;
          if (normText(cellText) !== DAYS_ORDER[dayIdx] && !DAYS_ORDER[dayIdx].includes(normText(cellText))) {
            readerDayLabels[dayIdx] = cellText;
          }
          let nameRaw = '';
          for (let k = c + 1; k < row.length; k++) {
            const val = cleanCell(row[k]);
            if (!val || /^\d{1,2}$/.test(val)) continue;
            nameRaw = val;
            break;
          }
          if (nameRaw) {
            const matched = matchBrother(nameRaw, brothers);
            if (matched.brother) readerBrothers.push(matched.brother);
            readers[dayIdx] = matched.name;
          }
          if (dayIdx === 6) sundayRowIdx = r;
          break;
        }
      }
    }
    // Check rows right after Sunday for Sunday 2nd reader (with or without *)
    if (sundayRowIdx >= 0) {
      for (let offsetRow = 1; offsetRow <= 2; offsetRow++) {
        const idxCheck = sundayRowIdx + offsetRow;
        if (idxCheck >= matrix.length) break;
        const afterSunRow = matrix[idxCheck];
        if (normText(afterSunRow.join(' ')).includes('prayers of the faithful')) break;
        const secondCell = nextNonEmptyRight(afterSunRow, 5, 8);
        if (secondCell && !normText(secondCell).includes('latin')) {
          readers[7] = matchBrother(secondCell, brothers).name;
          break;
        }
      }
    }
  }

  if (prayersHeaderRow >= 0) {
    // Check header row itself for Week 1 Sunday 2nd reader name
    const pCol = matrix[prayersHeaderRow].findIndex((c) => normText(c).includes('prayers of the faithful'));
    if (pCol >= 0) {
      const sun2Header = nextNonEmptyRight(matrix[prayersHeaderRow], pCol + 1, pCol + 4);
      if (sun2Header && !/^deacon$/i.test(sun2Header) && !readers[7]) {
        readers[7] = matchBrother(sun2Header, brothers).name;
      }
    }

    const endWeek2Search =
      secondPrayersHeaderRow > prayersHeaderRow
        ? secondPrayersHeaderRow
        : Math.min(matrix.length, prayersHeaderRow + 15);
    let week2SundayRowIdx = -1;
    let lastMatchedW2Idx = -1;

    for (let r = prayersHeaderRow + 1; r < endWeek2Search; r++) {
      const row = matrix[r];
      const rowNormJoined = normText(row.join(' '));
      if (rowNormJoined.includes('prayers of the faithful') || rowNormJoined === 'notes') break;
      for (let c = 3; c < row.length; c++) {
        const cellText = cleanCell(row[c]);
        if (!cellText) continue;
        let dayIdx = resolveReaderDayIdx(cellText);
        if (dayIdx === -1 && c <= 5 && /^\d{1,2}$/.test(cleanCell(row[c + 1])) && lastMatchedW2Idx >= 0 && lastMatchedW2Idx < 6) {
          dayIdx = lastMatchedW2Idx + 1;
          nextReaderDayLabels[dayIdx] = cellText;
        }
        if (dayIdx >= 0) {
          lastMatchedW2Idx = dayIdx;
          if (normText(cellText) !== DAYS_ORDER[dayIdx] && !DAYS_ORDER[dayIdx].includes(normText(cellText))) {
            nextReaderDayLabels[dayIdx] = cellText;
          }
          let nameRaw = '';
          for (let k = c + 1; k < row.length; k++) {
            const val = cleanCell(row[k]);
            if (!val || /^\d{1,2}$/.test(val)) continue;
            nameRaw = val;
            break;
          }
          if (nameRaw) {
            prayersOfTheFaithful[dayIdx] = matchBrother(nameRaw, brothers).name;
          }
          if (dayIdx === 6) week2SundayRowIdx = r;
          break;
        }
      }
    }

    if (week2SundayRowIdx >= 0) {
      for (let offsetRow = 1; offsetRow <= 2; offsetRow++) {
        const idxCheck = week2SundayRowIdx + offsetRow;
        if (idxCheck >= matrix.length) break;
        const afterSunRow = matrix[idxCheck];
        const rowJoined = normText(afterSunRow.join(' '));
        if (rowJoined.includes('prayers of the faithful') || rowJoined === 'notes') break;
        const secondCell = nextNonEmptyRight(afterSunRow, 5, 8);
        if (secondCell) {
          prayersOfTheFaithful[7] = matchBrother(secondCell, brothers).name;
          break;
        }
      }
    }

    if (secondPrayersHeaderRow >= 0 && !prayersOfTheFaithful[7]) {
      const p2Col = matrix[secondPrayersHeaderRow].findIndex((c) =>
        normText(c).includes('prayers of the faithful'),
      );
      if (p2Col >= 0) {
        const w2Sun2 = nextNonEmptyRight(matrix[secondPrayersHeaderRow], p2Col + 1, p2Col + 4);
        if (w2Sun2 && !/^deacon$/i.test(w2Sun2)) {
          prayersOfTheFaithful[7] = matchBrother(w2Sun2, brothers).name;
        }
      }
    }
  }

  // 6. Parse Cross-Bearer (2 Sundays + any extra feast dates) & Eucharistic Hour
  const crossBearer: [string, string] = ['', ''];
  const extraCrossBearers: { id: string; date: string; brother: string }[] = [];
  const crossRow = findRowContaining(matrix, 'cross bearer');
  if (crossRow >= 0) {
    const cbCol = matrix[crossRow].findIndex((c) => normText(c).includes('cross bearer'));
    const cStart = cbCol >= 0 ? cbCol : 1;
    let cbIdx = 0;
    for (let r = crossRow + 1; r < Math.min(matrix.length, crossRow + 8); r++) {
      const row = matrix[r];
      if (!row) continue;
      const dateRaw = cleanCell(row[cStart]);
      const dateNorm = normText(dateRaw);
      if (dateNorm.includes('eucharistic') || dateNorm === 'notes' || dateNorm.includes('through the kingdom')) {
        break;
      }
      const val = nextNonEmptyRight(row, cStart + 1, cStart + 2);
      if (!dateRaw && !val) continue;
      const matchedName = val ? matchBrother(val, brothers).name : '';
      if (cbIdx < 2) {
        crossBearer[cbIdx] = matchedName;
      } else if (dateRaw || matchedName) {
        extraCrossBearers.push({
          id: `imp-cb-${r}`,
          date: parseHomilyDate(dateRaw, startDate),
          brother: matchedName,
        });
      }
      cbIdx++;
    }
  }

  const eucharisticHour: [string, string] = ['', ''];
  const ehRow = findRowContaining(matrix, 'eucharistic hour');
  if (ehRow >= 0) {
    const ehCol = matrix[ehRow].findIndex((c) => normText(c).includes('eucharistic hour'));
    const cStart = ehCol >= 0 ? ehCol : 1;
    [0, 1].forEach((idx) => {
      const r = matrix[ehRow + 1 + idx];
      if (r) {
        const val = nextNonEmptyRight(r, cStart + 1, cStart + 2);
        if (val) eucharisticHour[idx] = matchBrother(val, brothers).name;
      }
    });
  }

  // 7. Parse Notes
  let notes = '';
  const notesRow = findRowContaining(matrix, 'notes');
  if (notesRow >= 0) {
    const noteLines: string[] = [];
    for (let r = notesRow + 1; r < matrix.length; r++) {
      const line = matrix[r].filter(Boolean).join(' ').trim();
      if (!line) continue;
      if (normText(line).includes('through the kingdom of christ')) break;
      noteLines.push(line);
    }
    notes = noteLines.join('\n');
  }

  // 8. Detect weekType ('novices' vs 'humanists') from Altar Servers, Gifts, and 1st-section Readers
  const groupVotes = [...altarAndGiftsBrothers, ...readerBrothers];
  const noviceCount = groupVotes.filter((b) => b.group === 'novice').length;
  const humanistCount = groupVotes.filter((b) => b.group === 'humanist').length;
  const weekType: WeekType = noviceCount > humanistCount ? 'novices' : 'humanists';

  const assignedCount =
    massRows.filter((m) => m.acolyte.trim()).length +
    [server1, server2, thurifer].filter(Boolean).length +
    gifts.filter(Boolean).length +
    readers.filter(Boolean).length +
    prayersOfTheFaithful.filter(Boolean).length;

  if (assignedCount === 0) return null;

  const schedule: WeeklySchedule = {
    id: startDate,
    startDate,
    endDate,
    weekType,
    liturgicalWeekEn: customLiturgicalHeading || lit.liturgicalWeekEn,
    liturgicalWeekEs: lit.liturgicalWeekEs,
    liturgicalSeasonEs: lit.liturgicalSeasonEs,
    liturgicalColor: lit.liturgicalColor,
    dateRangeLabel: lit.dateRangeLabel,
    massSchedule: massRows,
    altarServers: {
      server1,
      server2,
      thurifer,
    },
    gifts,
    homilies,
    readers,
    crossBearer,
    ...(extraCrossBearers.length > 0 ? { extraCrossBearers } : {}),
    prayersOfTheFaithful,
    eucharisticHour,
    ...(Object.keys(readerDayLabels).length > 0 ? { readerDayLabels } : {}),
    ...(Object.keys(nextReaderDayLabels).length > 0 ? { nextReaderDayLabels } : {}),
    notes,
    updatedAtIso: new Date().toISOString(),
  };

  return {
    importId: `${sourceName}::${sheetName}::${startDate}::${Math.random().toString(36).slice(2, 7)}`,
    sourceName,
    sheetName,
    dateConfidence,
    assignedCount,
    schedule,
  };
}

export function parseWorkbookArrayBuffer(
  buffer: ArrayBuffer,
  fileName: string,
  brothers: Brother[],
  chapels: ChapelSlot[],
  priests: Priest[],
): ParsedImportedWeek[] {
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  const results: ParsedImportedWeek[] = [];

  for (const sheetName of workbook.SheetNames) {
    const worksheet = workbook.Sheets[sheetName];
    if (!worksheet) continue;
    const rows = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
      header: 1,
      defval: '',
      raw: false,
    });
    const parsed = parseScheduleMatrix(rows, fileName, sheetName, brothers, chapels, priests);
    if (parsed) {
      results.push(parsed);
    }
  }

  return results;
}
