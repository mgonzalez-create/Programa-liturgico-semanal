import { strToU8, zipSync } from 'fflate';
import { WeeklySchedule } from '../types/liturgy';
import { formatHomilyDateLabel, getLiturgicalWeekInfo } from './liturgicalCalendar';
import { formatSheetName } from './schedulerEngine';

function getSortedHomilies(schedule: WeeklySchedule) {
  return [...(schedule.homilies ?? [])]
    .filter((h) => h.date.trim() || h.priest.trim())
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Generates a 9-column matrix (A..I) matching the Google Sheet template
 * (https://docs.google.com/spreadsheets/d/12IyPrqGyaf_S9EsESVM3vvXiTccQHEOngFrivboKuuo/edit)
 * Dynamically accommodates additional Mass Schedule rows and Homilies rows below Gifts.
 */
export function buildTemplateMatrix(schedule: WeeklySchedule): string[][] {
  const lit = getLiturgicalWeekInfo(schedule.startDate);
  const massRowsCount = schedule.massSchedule.length;
  const offset = Math.max(0, massRowsCount - 14);
  const homilies = getSortedHomilies(schedule);
  const homilyDataRows = Math.max(1, homilies.length);
  const homilyShift = 2 + homilyDataRows; // 1 header ('Homilies') + data rows + 1 blank separator
  const totalRows = 57 + offset + homilyShift;
  const rows: string[][] = Array.from({ length: totalRows }, () => Array(9).fill(''));

  const set = (r1Indexed: number, col0Indexed: number, value: string) => {
    rows[r1Indexed - 1][col0Indexed] = value;
  };

  set(3, 1, 'Thy Kingdom Come!');
  set(4, 1, schedule.liturgicalWeekEn);
  set(5, 1, schedule.dateRangeLabel);
  set(7, 2, 'Mass Schedule');

  // Row 9 headers
  set(9, 1, 'Place');
  set(9, 2, '  Time');
  set(9, 3, 'Priest ');
  set(9, 5, 'Acolyte');

  // Rows 10..(23+offset) Mass Schedule
  schedule.massSchedule.forEach((slot, idx) => {
    const r = 10 + idx;
    if (slot.place) set(r, 1, slot.place);
    set(
      r,
      2,
      slot.time.startsWith(' ') || (slot.time === '6:35' && slot.place === 'RCMC Chapel')
        ? slot.time
        : `  ${slot.time}`,
    );
    set(r, 3, slot.priest);
    if (slot.acolyte) set(r, 5, formatSheetName(slot.acolyte));
  });

  const s = (baseRow: number) => baseRow + offset;
  const l = (baseRow: number) => baseRow + offset + homilyShift;

  // Section headers
  set(s(25), 1, 'Altar Servers');
  set(s(25), 4, 'Readers');

  // Altar Servers & Gifts (left) + Readers (right)
  set(s(27), 1, 'Community');
  set(s(28), 1, 'Altar Server:');
  set(s(28), 2, formatSheetName(schedule.altarServers.server1));
  set(s(29), 1, 'Altar Server:');
  set(s(29), 2, formatSheetName(schedule.altarServers.server2));
  set(s(30), 1, 'Thurifer:');
  set(s(30), 2, formatSheetName(schedule.altarServers.thurifer));

  set(s(32), 1, 'Gifts');
  set(s(32), 2, formatSheetName(schedule.gifts[0] ?? ''));
  set(s(33), 2, formatSheetName(schedule.gifts[1] ?? ''));

  lit.currentWeekDays.forEach((d, idx) => {
    const r = s(27) + idx;
    set(r, 4, d.dayNameEn);
    set(r, 5, String(d.dayNumber));
    const readerName = schedule.readers?.[idx] ?? '';
    if (readerName) set(r, 6, formatSheetName(readerName));
  });
  const sundaySecondReader = schedule.readers?.[7]?.trim() ?? '';
  if (sundaySecondReader) {
    set(s(34), 6, `*${formatSheetName(sundaySecondReader)}`);
  }

  // Homilies directly below Gifts
  set(s(35), 1, 'Homilies');
  homilies.forEach((h, idx) => {
    const r = s(36) + idx;
    set(r, 1, formatHomilyDateLabel(h.date));
    set(r, 2, h.priest);
  });

  // Cross-Bearer & Eucharistic Hour (left) + Prayers of the Faithful & Next-Week Readers (right)
  set(l(36), 1, 'Cross-Bearer');
  set(l(36), 4, 'Prayers of the Faithful');
  set(l(36), 6, sundaySecondReader ? formatSheetName(sundaySecondReader) : 'Deacon');

  set(l(37), 1, lit.upcomingSundays[0] ?? '');
  if (schedule.crossBearer?.[0]) set(l(37), 2, formatSheetName(schedule.crossBearer[0]));
  set(l(38), 1, lit.upcomingSundays[1] ?? '');
  if (schedule.crossBearer?.[1]) set(l(38), 2, formatSheetName(schedule.crossBearer[1]));

  lit.nextWeekDays.forEach((d, idx) => {
    const r = l(38) + idx;
    set(r, 4, d.dayNameEn);
    set(r, 5, String(d.dayNumber));
    const prayerName = schedule.prayersOfTheFaithful?.[idx] ?? '';
    if (prayerName) set(r, 6, formatSheetName(prayerName));
  });

  set(l(41), 1, 'Eucharistic Hour ');
  set(l(42), 1, lit.upcomingThursdays[0] ?? '');
  set(l(42), 2, formatSheetName(schedule.eucharisticHour?.[0] ?? ''));
  set(l(43), 1, lit.upcomingThursdays[1] ?? '');
  set(l(43), 2, formatSheetName(schedule.eucharisticHour?.[1] ?? ''));

  // Secondary Prayers / Deacon / Language label
  set(l(47), 4, 'Prayers of the Faithful');
  set(l(47), 6, 'Deacon');
  set(l(49), 2, '*Latin - Spanish*-');

  // Notes
  set(l(52), 1, 'Notes');
  const noteLines = schedule.notes.split('\n').filter((line) => line.trim().length > 0);
  noteLines.slice(0, 3).forEach((line, idx) => {
    set(l(53) + idx, 1, line);
  });
  set(l(57), 1, 'Through the Kingdom of Christ to the Glory of God! ');

  return rows;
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

export function downloadScheduleCsv(schedule: WeeklySchedule): void {
  const matrix = buildTemplateMatrix(schedule);
  const csv = matrixToCsv(matrix);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `calendario-liturgico-${schedule.startDate}.csv`);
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

/**
 * Generates an authentic .xlsx workbook preserving the exact Sorts Mill Goudy typography,
 * column widths, merged cells, alignments, and tab name ("Calendario semanal") of the original sheet.
 */
export function downloadScheduleXlsx(schedule: WeeklySchedule): void {
  const matrix = buildTemplateMatrix(schedule);
  const massCount = schedule.massSchedule.length;
  const offset = Math.max(0, massCount - 14);
  const massEndRow = 10 + massCount - 1;
  const homilies = getSortedHomilies(schedule);
  const homilyDataRows = Math.max(1, homilies.length);
  const homilyShift = 2 + homilyDataRows;
  const homilyHeaderRow = 35 + offset;
  const homilyStartRow = 36 + offset;
  const homilyEndRow = homilyStartRow + homilyDataRows - 1;

  const getStyleIndex = (r1: number, c0: number): number => {
    const b = r1 - offset;
    const l = r1 - offset - homilyShift;
    if (r1 === 3 || l === 57) return 1;
    if (r1 === 4) return 2;
    if (r1 === 5) return 3;
    if (r1 === 7 || r1 === 9) return 4;
    if (r1 >= 10 && r1 <= massEndRow) {
      if (c0 === 1) return 5;
      if (c0 === 2 || c0 === 3) return 6;
      return 0;
    }
    if (b === 25 || l === 52) return 7;
    if ((b === 27 || b === 32) && c0 === 1) return 8;
    if ((b === 28 || b === 29 || b === 30) && c0 === 1) return 4;
    if (b >= 27 && b <= 33 && c0 === 4) return 5;
    if (b >= 27 && b <= 33 && c0 === 5) return 4;

    if (r1 === homilyHeaderRow && c0 === 1) return 8;
    if (r1 >= homilyStartRow && r1 <= homilyEndRow && c0 === 1) return 4;

    if ((l === 36 || l === 41) && c0 === 1) return 8;
    if ((l === 37 || l === 38 || l === 42 || l === 43) && c0 === 1) return 4;
    if ((l === 36 || l === 47) && c0 === 4) return 5;
    if ((l === 36 || l === 47) && c0 === 6) return 0;
    if (l >= 38 && l <= 44 && c0 === 4) return 5;
    if (l >= 38 && l <= 44 && c0 === 5) return 4;
    if (l === 49) return 6;
    if (l >= 53 && l <= 55) return 9;
    return 0;
  };

  const rowXmlParts: string[] = [];
  for (let rIdx = 0; rIdx < matrix.length; rIdx++) {
    const r1 = rIdx + 1;
    const l = r1 - offset - homilyShift;
    const rowCells = matrix[rIdx];
    const cellXml: string[] = [];
    for (let c0 = 0; c0 < rowCells.length; c0++) {
      const val = rowCells[c0];
      if (!val) continue;
      const ref = `${colLetter(c0)}${r1}`;
      const styleId = getStyleIndex(r1, c0);
      const b = r1 - offset;
      const isInt =
        /^\d+$/.test(val.trim()) &&
        c0 === 5 &&
        ((b >= 27 && b <= 33) || (l >= 38 && l <= 44));
      if (isInt) {
        cellXml.push(`<c r="${ref}" s="${styleId}"><v>${val.trim()}</v></c>`);
      } else {
        cellXml.push(
          `<c r="${ref}" s="${styleId}" t="inlineStr"><is><t xml:space="preserve">${escXml(val)}</t></is></c>`,
        );
      }
    }
    const htAttr =
      r1 === 9
        ? ' ht="37.5" customHeight="1"'
        : l === 53
        ? ' ht="48" customHeight="1"'
        : ' ht="20" customHeight="1"';
    if (cellXml.length > 0) {
      rowXmlParts.push(`<row r="${r1}"${htAttr}>${cellXml.join('')}</row>`);
    }
  }

  const s = (r: number) => r + offset;
  const l = (r: number) => r + offset + homilyShift;
  const merges: string[] = [
    'B3:I3',
    'B4:I4',
    'B5:I5',
    'C7:G7',
    'D9:E9',
    'F9:G9',
  ];
  for (let r = 10; r <= massEndRow; r++) {
    merges.push(`D${r}:E${r}`);
    merges.push(`F${r}:G${r}`);
  }
  merges.push(
    `B${s(25)}:C${s(25)}`,
    `E${s(25)}:I${s(25)}`,
    `B${s(27)}:C${s(27)}`,
    `C${s(28)}:D${s(28)}`,
    `C${s(29)}:D${s(29)}`,
    `C${s(30)}:D${s(30)}`,
    `C${s(32)}:D${s(32)}`,
    `C${s(33)}:D${s(33)}`,
    `B${homilyHeaderRow}:C${homilyHeaderRow}`,
  );
  for (let r = homilyStartRow; r <= homilyEndRow; r++) {
    merges.push(`C${r}:D${r}`);
  }
  merges.push(
    `C${l(37)}:D${l(37)}`,
    `C${l(38)}:D${l(38)}`,
    `B${l(41)}:C${l(41)}`,
    `C${l(42)}:D${l(42)}`,
    `C${l(43)}:D${l(43)}`,
    `C${l(49)}:G${l(49)}`,
    `B${l(52)}:I${l(52)}`,
    `B${l(53)}:G${l(53)}`,
    `B${l(54)}:I${l(54)}`,
    `B${l(55)}:I${l(55)}`,
    `B${l(57)}:I${l(57)}`,
  );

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
    `<col min="8" max="8" width="6.57" customWidth="1"/>` +
    `<col min="9" max="9" width="7.0" customWidth="1"/>` +
    `</cols>` +
    `<sheetData>${rowXmlParts.join('')}</sheetData>` +
    `<mergeCells count="${merges.length}">${merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` +
    `</worksheet>`;

  const stylesXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<fonts count="7">` +
    `<font><sz val="14"/><color rgb="FF000000"/><name val="Sorts Mill Goudy"/></font>` +
    `<font><b/><sz val="12"/><color rgb="FF000000"/><name val="Sorts Mill Goudy"/></font>` +
    `<font><sz val="18"/><color rgb="FF000000"/><name val="Sorts Mill Goudy"/></font>` +
    `<font><i/><sz val="16"/><color rgb="FF000000"/><name val="Sorts Mill Goudy"/></font>` +
    `<font><b/><sz val="14"/><color rgb="FF000000"/><name val="Sorts Mill Goudy"/></font>` +
    `<font><b/><sz val="16"/><color rgb="FF000000"/><name val="Sorts Mill Goudy"/></font>` +
    `<font><sz val="16"/><color rgb="FF000000"/><name val="Sorts Mill Goudy"/></font>` +
    `</fonts>` +
    `<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>` +
    `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
    `<cellXfs count="10">` +
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>` +
    `<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>` +
    `<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>` +
    `<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center"/></xf>` +
    `<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>` +
    `<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="5" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1"/></xf>` +
    `<xf numFmtId="0" fontId="6" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="top" wrapText="1"/></xf>` +
    `</cellXfs>` +
    `</styleSheet>`;

  const workbookXml =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets><sheet name="Calendario semanal" sheetId="1" r:id="rId1"/></sheets>` +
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

  const blob = new Blob([new Uint8Array(zipBytes)], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, `calendario-liturgico-${schedule.startDate}.xlsx`);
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
