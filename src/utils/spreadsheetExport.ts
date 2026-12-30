import { strToU8, zipSync } from 'fflate';
import { SHEET_EXPORT_STRINGS } from '../i18n/extraStrings';
import { AppLanguage } from '../i18n/types';
import {
  Brother,
  SpecialMassDay,
  SpecialMassSchedule,
  WeeklySchedule,
} from '../types/liturgy';
import {
  formatDateRangeLabel,
  formatHomilyDateLabel,
  formatLiturgicalWeekHeadingLocalized,
  formatShortDateLocalized,
  getLiturgicalWeekInfo,
  getWeekdayNameLocalized,
  parseIsoDate,
  translateWeekdayLabel,
} from './liturgicalCalendar';
import { formatSheetName } from './schedulerEngine';
import { resolveCanonicalBrotherName } from './serviceStats';

function isStrayWeekday(text: string): boolean {
  return /^(monday|tuesday|wednesday|thursday|friday|saturday|sunday|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/i.test(
    text.trim(),
  );
}

function getSortedHomilies(schedule: WeeklySchedule) {
  return [...(schedule.homilies ?? [])]
    .filter(
      (h) =>
        (h.date.trim() || h.priest.trim()) &&
        !isStrayWeekday(h.date) &&
        !isStrayWeekday(h.priest) &&
        !/^(open|\d{1,2}:\d{2})$/i.test(h.priest.trim()),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
}

function getSortedExtraCrossBearers(schedule: WeeklySchedule) {
  return [...(schedule.extraCrossBearers ?? [])]
    .filter((c) => c.date.trim() || c.brother.trim())
    .sort((a, b) => a.date.localeCompare(b.date));
}

function isStrayNonMassPlace(place: string): boolean {
  const n = place.trim().toLowerCase();
  if (!n) return false;
  if (/^(homil|altar\s*server|community$|gifts$|readers$|cross[\s-]*bearer|eucharistic|prayers|notes$|latin|through the kingdom)/.test(n)) {
    return true;
  }
  if (isStrayWeekday(n)) return true;
  if (/^(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sep|sept|oct|nov|dec)\b.*\d/.test(n)) {
    return true;
  }
  if (/^(t\.?b\.?d\.?|open|deacon|\d{1,2}:\d{2})$/.test(n)) return true;
  if (/^(fr\.|br\.)\s*/.test(n)) return true;
  return false;
}

function getCleanMassSchedule(schedule: WeeklySchedule) {
  return schedule.massSchedule.filter((row) => {
    if (isStrayNonMassPlace(row.place)) return false;
    if (row.slotId.startsWith('imported-') && !row.place.trim()) return false;
    return true;
  });
}

function getNoteLines(notes: string): string[] {
  return notes.split('\n').filter((line) => line.trim().length > 0);
}

const CUSTOM_FEAST_LABEL_REGEX =
  /^(christmas|thanksgiving|the immaculate conception|our lady of guadalupe|t\.?b\.?d\.?|adoration.*)$/i;

function formatReaderExportName(rawName: string, dayIndex: number): string {
  const clean = formatSheetName(rawName).trim();
  if (!clean) return '';
  if (CUSTOM_FEAST_LABEL_REGEX.test(clean) || clean.includes('*') || clean.includes('/')) {
    return clean;
  }
  if (dayIndex === 0 || dayIndex === 4) {
    return clean.endsWith('*') ? clean : `${clean}*`;
  }
  if (dayIndex === 1) {
    return clean.startsWith('*') ? clean : `*${clean}`;
  }
  return clean;
}

function formatSpecialOrName(raw: string): string {
  const clean = raw.trim();
  if (!clean) return '';
  if (clean === 'T.B.D.' || !/^br\.\s*/i.test(clean)) {
    return clean === 'T.B.D.' ? clean : formatSheetName(clean);
  }
  return formatSheetName(clean);
}

// Style IDs in stylesXml:
// 0: Normal 14pt left
// 1: Bold 12pt center (Thy Kingdom Come! / Closing)
// 2: Normal 18pt center underlined (Liturgical Week Heading)
// 3: Italic 16pt center (Date Range)
// 4: Bold 14pt center
// 5: Bold 14pt left
// 6: Normal 14pt center
// 7: Bold 16pt center (Notes heading)
// 8: Bold 16pt left underlined (Section headings: Homily, Altar Servers, Community, Gifts, Cross-Bearer, Eucharistic Hour, Readers)
// 9: Normal 15pt center wrap (Notes body)
// 10: Bold 15pt center underlined (Mass Schedule, Place, Time, Priest, Acolyte)

interface SheetBuildResult {
  matrix: string[][];
  styles: Map<string, number>;
  intCells: Set<string>;
  merges: string[];
  headerRowIdx: number;
  notesBodyRows: Set<number>;
}

function buildSheetLayout(schedule: WeeklySchedule, lang: AppLanguage = 'en'): SheetBuildResult {
  const s = SHEET_EXPORT_STRINGS[lang] ?? SHEET_EXPORT_STRINGS.en;
  const lit = getLiturgicalWeekInfo(schedule.startDate);
  const cleanMass = getCleanMassSchedule(schedule);
  const homilies = getSortedHomilies(schedule);
  const extraCross = getSortedExtraCrossBearers(schedule);
  const noteLines = getNoteLines(schedule.notes);
  const headingText = formatLiturgicalWeekHeadingLocalized(schedule.liturgicalWeekEn, lang);
  const dateRangeText =
    lang === 'en' ? schedule.dateRangeLabel : formatDateRangeLabel(schedule.startDate, lang);
  const sundayDates = [
    lit.currentWeekDays[6]?.isoDate
      ? formatShortDateLocalized(parseIsoDate(lit.currentWeekDays[6].isoDate), lang)
      : lit.upcomingSundays[0] ?? '',
    lit.nextWeekDays[6]?.isoDate
      ? formatShortDateLocalized(parseIsoDate(lit.nextWeekDays[6].isoDate), lang)
      : lit.upcomingSundays[1] ?? '',
  ];
  const thursdayDates = [
    lit.currentWeekDays[3]?.isoDate
      ? formatShortDateLocalized(parseIsoDate(lit.currentWeekDays[3].isoDate), lang)
      : lit.upcomingThursdays[0] ?? '',
    lit.nextWeekDays[3]?.isoDate
      ? formatShortDateLocalized(parseIsoDate(lit.nextWeekDays[3].isoDate), lang)
      : lit.upcomingThursdays[1] ?? '',
  ];

  const cells = new Map<string, string>();
  const styles = new Map<string, number>();
  const intCells = new Set<string>();
  const merges: string[] = [];
  const notesBodyRows = new Set<number>();

  let maxRow = 1;

  const setCell = (r1: number, c0: number, val: string, styleId = 0, isInt = false) => {
    const key = `${r1}:${c0}`;
    if (val !== '') {
      cells.set(key, val);
    }
    styles.set(key, styleId);
    if (isInt) intCells.add(key);
    if (r1 > maxRow) maxRow = r1;
  };

  // R3-R5: Header block
  setCell(3, 1, s.mottoTop, 1);
  merges.push('B3:I3');

  setCell(4, 1, headingText, 2);
  merges.push('B4:I4');

  setCell(5, 1, dateRangeText, 3);
  merges.push('B5:I5');

  // R7: Mass Schedule
  setCell(7, 2, s.massSchedule, 10);
  merges.push('C7:G7');

  // R9: Column headers
  setCell(9, 1, s.place, 10);
  setCell(9, 2, `  ${s.time}`, 10);
  setCell(9, 3, `${s.priest} `, 10);
  merges.push('D9:E9');
  setCell(9, 5, s.acolyte, 10);
  merges.push('F9:G9');

  // R10.. Mass Schedule rows
  cleanMass.forEach((slot, idx) => {
    const r = 10 + idx;
    if (slot.place) setCell(r, 1, slot.place, 5);
    setCell(
      r,
      2,
      slot.time.startsWith(' ') || (slot.time === '6:35' && slot.place === 'RCMC Chapel')
        ? slot.time
        : `  ${slot.time}`,
      6,
    );
    if (slot.priest) setCell(r, 3, slot.priest, 6);
    merges.push(`D${r}:E${r}`, `F${r}:G${r}`);
    if (slot.acolyte) setCell(r, 5, formatSheetName(slot.acolyte), 0);
  });

  const bodyStartRow = 10 + cleanMass.length + 1;

  // Left Column: Homily -> Altar Servers -> Community -> Gifts -> Cross-Bearer -> Eucharistic Hour
  let rLeft = bodyStartRow;
  setCell(rLeft, 1, s.homily, 8);
  merges.push(`B${rLeft}:C${rLeft}`);
  rLeft += 1;

  if (homilies.length === 0) {
    rLeft += 1;
  } else {
    homilies.forEach((h) => {
      setCell(rLeft, 1, formatHomilyDateLabel(h.date, lang), 5);
      setCell(rLeft, 2, h.priest, 0);
      merges.push(`C${rLeft}:D${rLeft}`);
      rLeft += 1;
    });
  }
  rLeft += 1; // blank separator

  setCell(rLeft, 1, s.altarServers, 8);
  merges.push(`B${rLeft}:C${rLeft}`);
  rLeft += 2; // blank row before Community

  setCell(rLeft, 1, s.community, 8);
  merges.push(`B${rLeft}:C${rLeft}`);
  rLeft += 1;

  setCell(rLeft, 1, s.altarServer, 5);
  setCell(rLeft, 2, formatSheetName(schedule.altarServers.server1), 0);
  merges.push(`C${rLeft}:D${rLeft}`);
  rLeft += 1;

  setCell(rLeft, 1, s.altarServer, 5);
  setCell(rLeft, 2, formatSheetName(schedule.altarServers.server2), 0);
  merges.push(`C${rLeft}:D${rLeft}`);
  rLeft += 1;

  setCell(rLeft, 1, s.thurifer, 5);
  setCell(rLeft, 2, formatSheetName(schedule.altarServers.thurifer), 0);
  merges.push(`C${rLeft}:D${rLeft}`);
  rLeft += 2; // blank row before Gifts

  setCell(rLeft, 1, s.gifts, 8);
  setCell(rLeft, 2, formatSheetName(schedule.gifts[0] ?? ''), 0);
  merges.push(`C${rLeft}:D${rLeft}`);
  rLeft += 1;
  setCell(rLeft, 2, formatSheetName(schedule.gifts[1] ?? ''), 0);
  merges.push(`C${rLeft}:D${rLeft}`);
  rLeft += 2; // blank row before Cross-Bearer

  setCell(rLeft, 1, s.crossBearer, 8);
  merges.push(`B${rLeft}:C${rLeft}`);
  rLeft += 1;

  setCell(rLeft, 1, sundayDates[0] ?? '', 5);
  setCell(rLeft, 2, formatSheetName(schedule.crossBearer?.[0] ?? ''), 0);
  merges.push(`C${rLeft}:D${rLeft}`);
  rLeft += 1;

  setCell(rLeft, 1, sundayDates[1] ?? '', 5);
  setCell(rLeft, 2, formatSheetName(schedule.crossBearer?.[1] ?? ''), 0);
  merges.push(`C${rLeft}:D${rLeft}`);
  rLeft += 1;

  extraCross.forEach((entry) => {
    setCell(rLeft, 1, formatHomilyDateLabel(entry.date, lang), 5);
    setCell(rLeft, 2, formatSheetName(entry.brother), 0);
    merges.push(`C${rLeft}:D${rLeft}`);
    rLeft += 1;
  });
  rLeft += 1; // blank row before Eucharistic Hour

  setCell(rLeft, 1, s.eucharisticHour, 8);
  merges.push(`B${rLeft}:C${rLeft}`);
  rLeft += 1;

  setCell(rLeft, 1, thursdayDates[0] ?? '', 5);
  setCell(rLeft, 2, formatSpecialOrName(schedule.eucharisticHour?.[0] ?? ''), 0);
  merges.push(`C${rLeft}:D${rLeft}`);
  rLeft += 1;

  setCell(rLeft, 1, thursdayDates[1] ?? '', 5);
  setCell(rLeft, 2, formatSpecialOrName(schedule.eucharisticHour?.[1] ?? ''), 0);
  merges.push(`C${rLeft}:D${rLeft}`);
  rLeft += 1;

  // Right Column: Readers (Week 1 -> Prayers -> Week 2 -> Prayers)
  let rRight = bodyStartRow;
  setCell(rRight, 4, s.readers, 8);
  merges.push(`E${rRight}:F${rRight}`);
  rRight += 2; // 1 blank line after Readers

  lit.currentWeekDays.forEach((d, idx) => {
    const customLabel = schedule.readerDayLabels?.[idx]?.trim();
    const label = customLabel ? translateWeekdayLabel(customLabel, lang) : getWeekdayNameLocalized(idx, lang);
    setCell(rRight, 4, label, 5);
    setCell(rRight, 5, String(d.dayNumber), 4, true);
    const rName = schedule.readers?.[idx] ?? '';
    if (rName) setCell(rRight, 6, formatReaderExportName(rName, idx), 0);
    rRight += 1;
  });

  const week1Sun2 = schedule.readers?.[7]?.trim() ?? '';
  if (week1Sun2) {
    setCell(rRight, 6, formatSheetName(week1Sun2), 0);
  }
  rRight += 2; // blank row before Prayers of the Faithful

  setCell(rRight, 4, s.prayersOfFaithful, 5);
  if (week1Sun2) setCell(rRight, 6, formatSheetName(week1Sun2), 0);
  rRight += 2; // blank row before Week 2

  lit.nextWeekDays.forEach((d, idx) => {
    const customLabel = schedule.nextReaderDayLabels?.[idx]?.trim();
    const label = customLabel ? translateWeekdayLabel(customLabel, lang) : getWeekdayNameLocalized(idx, lang);
    setCell(rRight, 4, label, 5);
    setCell(rRight, 5, String(d.dayNumber), 4, true);
    const pName = schedule.prayersOfTheFaithful?.[idx] ?? '';
    if (pName) setCell(rRight, 6, formatReaderExportName(pName, idx), 0);
    rRight += 1;
  });

  const week2Sun2 = schedule.prayersOfTheFaithful?.[7]?.trim() ?? '';
  if (week2Sun2) {
    setCell(rRight, 6, formatSheetName(week2Sun2), 0);
  }
  rRight += 2; // blank row before Week 2 Prayers of the Faithful

  setCell(rRight, 4, s.prayersOfFaithful, 5);
  if (week2Sun2) setCell(rRight, 6, formatSheetName(week2Sun2), 0);
  rRight += 1;

  // Footer: Notes + Closing (no *Latin - Spanish*-)
  let rFooter = Math.max(rLeft, rRight) + 1;
  setCell(rFooter, 1, s.notes, 7);
  merges.push(`B${rFooter}:I${rFooter}`);
  rFooter += 1;

  noteLines.forEach((line) => {
    setCell(rFooter, 1, line, 9);
    merges.push(`B${rFooter}:I${rFooter}`);
    notesBodyRows.add(rFooter);
    rFooter += 1;
  });

  rFooter += 1;
  setCell(rFooter, 1, s.mottoBottom, 1);
  merges.push(`B${rFooter}:I${rFooter}`);

  const matrix: string[][] = Array.from({ length: maxRow }, () => Array(9).fill(''));
  for (const [key, val] of cells.entries()) {
    const [rStr, cStr] = key.split(':');
    matrix[Number(rStr) - 1][Number(cStr)] = val;
  }

  return {
    matrix,
    styles,
    intCells,
    merges,
    headerRowIdx: 9,
    notesBodyRows,
  };
}

/**
 * Generates a 9-column matrix (A..I) matching the updated 2026 weekly schedule format.
 */
export function buildTemplateMatrix(schedule: WeeklySchedule, lang: AppLanguage = 'en'): string[][] {
  return buildSheetLayout(schedule, lang).matrix;
}

export function matrixToCsv(matrix: string[][]): string {
  return matrix
    .map((row) =>
      row
        .map((cell) => {
          if (cell.includes(',') || cell.includes('"') || cell.includes('\n')) {
            return `"${cell.replace(/"/g, '""')}"`;
          }
          return cell;
        })
        .join(','),
    )
    .join('\r\n');
}

export function matrixToTsv(matrix: string[][]): string {
  return matrix
    .map((row) => row.map((cell) => cell.replace(/\t|\r?\n/g, ' ')).join('\t'))
    .join('\n');
}

export function downloadScheduleCsv(schedule: WeeklySchedule, lang: AppLanguage = 'en'): void {
  const s = SHEET_EXPORT_STRINGS[lang] ?? SHEET_EXPORT_STRINGS.en;
  const matrix = buildTemplateMatrix(schedule, lang);
  const csv = matrixToCsv(matrix);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `${s.filePrefix}-${schedule.startDate}-${lang}.csv`);
}

function escXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function colLetter(col0: number): string {
  return String.fromCharCode(65 + col0);
}

function buildXlsxBlobFromLayout(
  layout: SheetBuildResult,
  sheetTitle: string,
  fontName = 'Sorts Mill Goudy',
): Blob {
  const { matrix, styles, intCells, merges, headerRowIdx, notesBodyRows } = layout;

  const rowXmlParts: string[] = [];
  for (let rIdx = 0; rIdx < matrix.length; rIdx++) {
    const r1 = rIdx + 1;
    const rowCells = matrix[rIdx];
    const cellXml: string[] = [];
    for (let c0 = 0; c0 < rowCells.length; c0++) {
      const val = rowCells[c0];
      if (!val) continue;
      const key = `${r1}:${c0}`;
      const ref = `${colLetter(c0)}${r1}`;
      const styleId = styles.get(key) ?? 0;
      if (intCells.has(key) && /^\d+$/.test(val.trim())) {
        cellXml.push(`<c r="${ref}" s="${styleId}"><v>${val.trim()}</v></c>`);
      } else {
        cellXml.push(
          `<c r="${ref}" s="${styleId}" t="inlineStr"><is><t xml:space="preserve">${escXml(val)}</t></is></c>`,
        );
      }
    }
    const htAttr =
      r1 === headerRowIdx
        ? ' ht="34" customHeight="1"'
        : notesBodyRows.has(r1)
          ? ' ht="24" customHeight="1"'
          : ' ht="20" customHeight="1"';
    if (cellXml.length > 0) {
      rowXmlParts.push(`<row r="${r1}"${htAttr}>${cellXml.join('')}</row>`);
    }
  }

  const sheetXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<sheetViews><sheetView workbookViewId="0"/></sheetViews>` +
    `<cols>` +
    `<col min="1" max="1" width="6.86" customWidth="1"/>` +
    `<col min="2" max="2" width="18.0" customWidth="1"/>` +
    `<col min="3" max="3" width="28.5" customWidth="1"/>` +
    `<col min="4" max="4" width="14.0" customWidth="1"/>` +
    `<col min="5" max="5" width="26.57" customWidth="1"/>` +
    `<col min="6" max="6" width="8.14" customWidth="1"/>` +
    `<col min="7" max="7" width="28.5" customWidth="1"/>` +
    `<col min="8" max="8" width="18.0" customWidth="1"/>` +
    `<col min="9" max="9" width="18.0" customWidth="1"/>` +
    `</cols>` +
    `<sheetData>${rowXmlParts.join('')}</sheetData>` +
    (merges.length > 0
      ? `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>`
      : '') +
    `</worksheet>`;

  const safeFont = escXml(fontName || 'Sorts Mill Goudy');
  const stylesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<fonts count="10">` +
    `<font><sz val="14"/><color rgb="FF000000"/><name val="${safeFont}"/></font>` +
    `<font><b/><sz val="12"/><color rgb="FF000000"/><name val="${safeFont}"/></font>` +
    `<font><u/><sz val="18"/><color rgb="FF000000"/><name val="${safeFont}"/></font>` +
    `<font><i/><sz val="16"/><color rgb="FF000000"/><name val="${safeFont}"/></font>` +
    `<font><b/><sz val="14"/><color rgb="FF000000"/><name val="${safeFont}"/></font>` +
    `<font><b/><sz val="16"/><color rgb="FF000000"/><name val="${safeFont}"/></font>` +
    `<font><sz val="15"/><color rgb="FF000000"/><name val="${safeFont}"/></font>` +
    `<font><b/><u/><sz val="16"/><color rgb="FF000000"/><name val="${safeFont}"/></font>` +
    `<font><b/><u/><sz val="15"/><color rgb="FF000000"/><name val="${safeFont}"/></font>` +
    `<font><sz val="14"/><color rgb="FF000000"/><name val="${safeFont}"/></font>` +
    `</fonts>` +
    `<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>` +
    `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
    `<cellXfs count="11">` +
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>` +
    `<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>` +
    `<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>` +
    `<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>` +
    `<xf numFmtId="0" fontId="9" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>` +
    `<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="7" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="6" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="8" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>` +
    `</cellXfs>` +
    `</styleSheet>`;

  const safeSheetName = escXml(sheetTitle.replace(/[:\\/?*[\]]/g, '').slice(0, 31) || 'Ordo');
  const workbookXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets><sheet name="${safeSheetName}" sheetId="1" r:id="rId1"/></sheets>` +
    `</workbook>`;

  const workbookRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
    `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    `</Relationships>`;

  const rootRelsXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
    `</Relationships>`;

  const contentTypesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
    `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
    `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
    `</Types>`;

  const zipBytes = zipSync({
    '[Content_Types].xml': strToU8(contentTypesXml),
    '_rels/.rels': strToU8(rootRelsXml),
    'xl/workbook.xml': strToU8(workbookXml),
    'xl/_rels/workbook.xml.rels': strToU8(workbookRelsXml),
    'xl/styles.xml': strToU8(stylesXml),
    'xl/worksheets/sheet1.xml': strToU8(sheetXml),
  });

  return new Blob([new Uint8Array(zipBytes)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

/**
 * Generates an authentic .xlsx workbook preserving the Sorts Mill Goudy typography,
 * underlines, column widths, merged cells, alignments, and tab name ("Calendario semanal").
 */
export function downloadScheduleXlsx(schedule: WeeklySchedule, lang: AppLanguage = 'en'): void {
  const s = SHEET_EXPORT_STRINGS[lang] ?? SHEET_EXPORT_STRINGS.en;
  const layout = buildSheetLayout(schedule, lang);
  const blob = buildXlsxBlobFromLayout(layout, s.xlsxTabName);
  triggerDownload(blob, `${s.filePrefix}-${schedule.startDate}-${lang}.xlsx`);
}

function getSpecialDayIndex(weekdayLabel: string): number {
  const lower = weekdayLabel.trim().toLowerCase();
  if (lower.startsWith('mon')) return 0;
  if (lower.startsWith('tue')) return 1;
  if (lower.startsWith('wed')) return 2;
  if (lower.startsWith('thu')) return 3;
  if (lower.startsWith('fri')) return 4;
  if (lower.startsWith('sat')) return 5;
  return 6;
}

export interface SpecialMassExportOptions {
  subtitleOverride?: string;
  includeDailyMatrix?: boolean;
  fileSuffix?: string;
}

function buildSpecialMassLayout(
  schedule: SpecialMassSchedule,
  brothers: Brother[],
  daysSubset?: SpecialMassDay[],
  focusedDay?: SpecialMassDay | null,
  options?: SpecialMassExportOptions,
  lang: AppLanguage = 'en',
): SheetBuildResult {
  const s = SHEET_EXPORT_STRINGS[lang] ?? SHEET_EXPORT_STRINGS.en;
  const days = daysSubset && daysSubset.length > 0 ? daysSubset : schedule.days;
  const isSingleDay = days.length === 1;
  const activeDay = focusedDay ?? days[0] ?? null;
  const groupById = new Map(schedule.groups.map((g) => [g.id, g]));
  const activeGroup = activeDay ? groupById.get(activeDay.groupId) : undefined;
  const noteLines = getNoteLines(schedule.notes);
  const subtitleText = options?.subtitleOverride ?? schedule.subtitle;
  const relevantHomilies = isSingleDay
    ? schedule.homilies.filter((h) => h.date === days[0].isoDate)
    : schedule.homilies.filter((h) => days.some((d) => d.isoDate === h.date) || days.length === schedule.days.length);

  const fmtBro = (raw: string) => {
    if (!raw.trim()) return '';
    return formatSheetName(resolveCanonicalBrotherName(raw, brothers) ?? raw);
  };

  const cells = new Map<string, string>();
  const styles = new Map<string, number>();
  const intCells = new Set<string>();
  const merges: string[] = [];
  const notesBodyRows = new Set<number>();
  let maxRow = 1;

  const setCell = (r1: number, c0: number, val: string, styleId = 0, isInt = false) => {
    const key = `${r1}:${c0}`;
    if (val !== '') cells.set(key, val);
    styles.set(key, styleId);
    if (isInt) intCells.add(key);
    if (r1 > maxRow) maxRow = r1;
  };

  // Header
  const defaultMottoTop = schedule.design?.mottoTop?.trim();
  const topMotto =
    !defaultMottoTop || defaultMottoTop === 'Thy Kingdom Come!' || defaultMottoTop === '¡Venga tu Reino!'
      ? s.mottoTop
      : defaultMottoTop;
  setCell(2, 1, topMotto, 1);
  merges.push('B2:I2');
  setCell(3, 1, schedule.title, 2);
  merges.push('B3:I3');
  setCell(4, 1, subtitleText, 3);
  merges.push('B4:I4');

  const bodyStartRow = 6;

  // Left Column: Homily, Altar Servers (Community), Gifts
  let rLeft = bodyStartRow;
  if (!isSingleDay || relevantHomilies.length > 0) {
    setCell(rLeft, 1, s.homily, 8);
    merges.push(`B${rLeft}:C${rLeft}`);
    rLeft += 1;
    if (relevantHomilies.length === 0) {
      rLeft += 1;
    } else {
      for (const h of relevantHomilies) {
        setCell(rLeft, 1, formatHomilyDateLabel(h.date, lang), 5);
        setCell(rLeft, 2, h.priest, 0);
        merges.push(`C${rLeft}:D${rLeft}`);
        rLeft += 1;
      }
    }
    rLeft += 1;
  }

  setCell(rLeft, 1, s.altarServers, 8);
  merges.push(`B${rLeft}:C${rLeft}`);
  rLeft += 2;
  setCell(rLeft, 1, s.community, 8);
  merges.push(`B${rLeft}:C${rLeft}`);
  rLeft += 1;

  setCell(rLeft, 1, s.crossBearer, 5);
  setCell(rLeft, 2, activeDay ? fmtBro(activeDay.crossBearer) : '', 0);
  merges.push(`C${rLeft}:D${rLeft}`);
  rLeft += 1;

  setCell(rLeft, 1, s.altarServer, 5);
  setCell(rLeft, 2, fmtBro(activeGroup?.acolytes[0] ?? ''), 0);
  merges.push(`C${rLeft}:D${rLeft}`);
  rLeft += 1;

  setCell(rLeft, 1, s.altarServer, 5);
  setCell(rLeft, 2, fmtBro(activeGroup?.acolytes[1] ?? ''), 0);
  merges.push(`C${rLeft}:D${rLeft}`);
  rLeft += 1;

  setCell(rLeft, 1, s.thurifer, 5);
  setCell(rLeft, 2, activeDay ? fmtBro(activeDay.thurifer) : '', 0);
  merges.push(`C${rLeft}:D${rLeft}`);
  rLeft += 2;

  setCell(rLeft, 1, s.gifts, 8);
  setCell(rLeft, 2, activeDay ? fmtBro(activeDay.gifts[0]) : '', 0);
  merges.push(`C${rLeft}:D${rLeft}`);
  rLeft += 1;
  setCell(rLeft, 2, activeDay ? fmtBro(activeDay.gifts[1]) : '', 0);
  merges.push(`C${rLeft}:D${rLeft}`);
  rLeft += 1;

  // Right Column: Readers
  let rRight = bodyStartRow;
  setCell(rRight, 4, s.readers, 8);
  merges.push(`E${rRight}:F${rRight}`);
  rRight += 2;

  for (const d of days) {
    if (d.feastLabel) {
      setCell(rRight, 6, d.feastLabel, 3);
      rRight += 1;
    }
    if (d.feastSubLabel) {
      setCell(rRight, 6, d.feastSubLabel, 3);
      rRight += 1;
    }
    setCell(rRight, 4, translateWeekdayLabel(d.weekdayLabel, lang), 5);
    setCell(rRight, 5, String(d.dayNumber), 4, true);
    const idx = getSpecialDayIndex(d.weekdayLabel);
    if (d.reader1.trim()) {
      setCell(rRight, 6, formatReaderExportName(fmtBro(d.reader1), idx), 0);
    }
    rRight += 1;
    if (d.reader2 !== undefined && d.reader2.trim()) {
      setCell(rRight, 6, fmtBro(d.reader2), 0);
      rRight += 1;
    }
  }

  // Daily Assignments by Group (included for multi-day views unless explicitly disabled)
  const includeMatrix =
    options?.includeDailyMatrix !== undefined ? options.includeDailyMatrix : !isSingleDay;

  let rCursor = Math.max(rLeft, rRight) + 1;
  let headerRowIdx = 6;

  if (includeMatrix && days.length > 1) {
    let rTable = rCursor + 1;
    setCell(rTable, 1, s.dailyAssignmentsTitle, 10);
    merges.push(`B${rTable}:I${rTable}`);
    rTable += 1;

    headerRowIdx = rTable;
    setCell(rTable, 1, s.day, 4);
    setCell(rTable, 2, s.group, 4);
    setCell(rTable, 3, s.acolyte1, 4);
    setCell(rTable, 4, s.acolyte2, 4);
    setCell(rTable, 5, s.gifts1, 4);
    setCell(rTable, 6, s.gifts2, 4);
    setCell(rTable, 7, s.crossBearer, 4);
    setCell(rTable, 8, s.thurifer, 4);
    rTable += 1;

    for (const d of days) {
      const g = groupById.get(d.groupId);
      setCell(rTable, 1, `${translateWeekdayLabel(d.weekdayLabel, lang).slice(0, 3)} ${d.dayNumber}`, 5);
      setCell(rTable, 2, g?.label ?? '', 0);
      setCell(rTable, 3, fmtBro(g?.acolytes[0] ?? ''), 0);
      setCell(rTable, 4, fmtBro(g?.acolytes[1] ?? ''), 0);
      setCell(rTable, 5, fmtBro(d.gifts[0]), 0);
      setCell(rTable, 6, fmtBro(d.gifts[1]), 0);
      setCell(rTable, 7, fmtBro(d.crossBearer), 0);
      setCell(rTable, 8, fmtBro(d.thurifer), 0);
      rTable += 1;
    }
    rCursor = rTable;
  }

  // Footer: Notes + Closing
  let rFooter = rCursor + 1;
  setCell(rFooter, 1, s.notes, 7);
  merges.push(`B${rFooter}:I${rFooter}`);
  rFooter += 1;

  for (const line of noteLines) {
    setCell(rFooter, 1, line, 9);
    merges.push(`B${rFooter}:I${rFooter}`);
    notesBodyRows.add(rFooter);
    rFooter += 1;
  }

  rFooter += 1;
  const defaultMottoBottom = schedule.design?.mottoBottom?.trim();
  const bottomMotto =
    !defaultMottoBottom ||
    defaultMottoBottom === 'Through the Kingdom of Christ to the Glory of God!' ||
    defaultMottoBottom === '¡Por el Reino de Cristo a la Gloria de Dios!'
      ? s.mottoBottom
      : defaultMottoBottom;
  setCell(rFooter, 1, bottomMotto, 1);
  merges.push(`B${rFooter}:I${rFooter}`);

  const matrix: string[][] = Array.from({ length: maxRow }, () => Array(9).fill(''));
  for (const [key, val] of cells.entries()) {
    const [rStr, cStr] = key.split(':');
    matrix[Number(rStr) - 1][Number(cStr)] = val;
  }

  return {
    matrix,
    styles,
    intCells,
    merges,
    headerRowIdx,
    notesBodyRows,
  };
}

export function buildSpecialMassMatrix(
  schedule: SpecialMassSchedule,
  brothers: Brother[],
  daysSubset?: SpecialMassDay[],
  focusedDay?: SpecialMassDay | null,
  options?: SpecialMassExportOptions,
  lang: AppLanguage = 'en',
): string[][] {
  return buildSpecialMassLayout(schedule, brothers, daysSubset, focusedDay, options, lang).matrix;
}

export function downloadSpecialMassCsv(
  schedule: SpecialMassSchedule,
  brothers: Brother[],
  daysSubset?: SpecialMassDay[],
  focusedDay?: SpecialMassDay | null,
  options?: SpecialMassExportOptions,
  lang: AppLanguage = 'en',
): void {
  const s = SHEET_EXPORT_STRINGS[lang] ?? SHEET_EXPORT_STRINGS.en;
  const matrix = buildSpecialMassMatrix(schedule, brothers, daysSubset, focusedDay, options, lang);
  const csv = matrixToCsv(matrix);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const suffix =
    options?.fileSuffix ||
    (daysSubset?.length === 1 ? daysSubset[0].isoDate : schedule.startDate);
  triggerDownload(blob, `${s.specialFilePrefix}-${suffix}-${lang}.csv`);
}

export function downloadSpecialMassXlsx(
  schedule: SpecialMassSchedule,
  brothers: Brother[],
  daysSubset?: SpecialMassDay[],
  focusedDay?: SpecialMassDay | null,
  options?: SpecialMassExportOptions,
  lang: AppLanguage = 'en',
): void {
  const s = SHEET_EXPORT_STRINGS[lang] ?? SHEET_EXPORT_STRINGS.en;
  const layout = buildSpecialMassLayout(schedule, brothers, daysSubset, focusedDay, options, lang);
  const sheetTabName =
    daysSubset?.length === 1
      ? `${translateWeekdayLabel(daysSubset[0].weekdayLabel, lang).slice(0, 3)} ${daysSubset[0].dayNumber}`
      : schedule.title || s.xlsxTabName;
  const blob = buildXlsxBlobFromLayout(
    layout,
    sheetTabName,
    schedule.design?.fontFamily || 'Sorts Mill Goudy',
  );
  const suffix =
    options?.fileSuffix ||
    (daysSubset?.length === 1 ? daysSubset[0].isoDate : schedule.startDate);
  triggerDownload(blob, `${s.specialFilePrefix}-${suffix}-${lang}.xlsx`);
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
