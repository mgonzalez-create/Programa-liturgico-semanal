import { Check, Copy, Download, ExternalLink, FileSpreadsheet, Printer } from 'lucide-react';
import { useState } from 'react';
import { Brother, ChapelSlot, LiturgicalRule, Priest, WeeklySchedule } from '../types/liturgy';
import { formatHomilyDateLabel, getLiturgicalWeekInfo } from '../utils/liturgicalCalendar';
import {
  findAssignmentConflict,
  formatSheetName,
  sortHumanistsForEucharisticHour,
} from '../utils/schedulerEngine';
import {
  buildTemplateMatrix,
  downloadScheduleCsv,
  downloadScheduleXlsx,
  matrixToTsv,
} from '../utils/spreadsheetExport';

interface ScheduleSheetProps {
  schedule: WeeklySchedule;
  brothers: Brother[];
  chapels: ChapelSlot[];
  priests: Priest[];
  rules: LiturgicalRule[];
  onChangeAcolyte: (slotId: string, acolyteName: string) => void;
  onChangeMassPriest: (slotId: string, priestName: string) => void;
  onChangeAltarServer: (field: 'server1' | 'server2' | 'thurifer', brotherName: string) => void;
  onChangeGift: (index: 0 | 1, brotherName: string) => void;
  onChangeHomilyPriest: (homilyId: string, priestName: string) => void;
  onChangeReader: (dayIndex: number, brotherName: string) => void;
  onChangeCrossBearer: (index: 0 | 1, brotherName: string) => void;
  onChangePrayersOfTheFaithful: (dayIndex: number, brotherName: string) => void;
  onChangeEucharisticHour: (index: 0 | 1, brotherName: string) => void;
  onChangeNotes: (notes: string) => void;
  allowManualOverride: boolean;
  onToggleManualOverride: () => void;
}

const SHEET_URL =
  'https://docs.google.com/spreadsheets/d/12IyPrqGyaf_S9EsESVM3vvXiTccQHEOngFrivboKuuo/edit?usp=sharing';

export function ScheduleSheet({
  schedule,
  brothers,
  chapels,
  priests,
  rules,
  onChangeAcolyte,
  onChangeMassPriest,
  onChangeAltarServer,
  onChangeGift,
  onChangeHomilyPriest,
  onChangeReader,
  onChangeCrossBearer,
  onChangePrayersOfTheFaithful,
  onChangeEucharisticHour,
  onChangeNotes,
  allowManualOverride,
  onToggleManualOverride,
}: ScheduleSheetProps) {
  const [copied, setCopied] = useState(false);
  const lit = getLiturgicalWeekInfo(schedule.startDate);
  const chapelMap = new Map(chapels.map((c) => [c.id, c]));
  const noAcolytePriestSet = new Set(
    priests
      .filter((p) => p.active && p.needsAcolyte === false)
      .map((p) => p.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase()),
  );

  const exclusionRuleActive = rules.find((r) => r.id === 'rule-acolyte-exclusions')?.enabled ?? true;
  const customExcluded = new Set(
    rules
      .filter((r) => r.enabled && r.category === 'acolyte_exclusion' && r.targetBrotherName)
      .map((r) => r.targetBrotherName as string),
  );

  const isEligibleForDropdown = (b: Brother, currentVal: string) => {
    if (b.name === currentVal) return true;
    if (exclusionRuleActive && b.excludeFromAcolyte) return false;
    if (customExcluded.has(b.name)) return false;
    return true;
  };

  const activeBrothers = [...brothers.filter((b) => b.active)].sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  const getDropdownOptions = (
    pool: Brother[],
    currentVal: string,
    target: Parameters<typeof findAssignmentConflict>[1],
  ) =>
    pool
      .map((b) => {
        const displayName = formatSheetName(b.name);
        if (b.name === currentVal) {
          return { brother: b, label: displayName };
        }
        const conflict = findAssignmentConflict(
          schedule,
          target,
          b.name,
          rules,
          brothers,
          chapels,
          allowManualOverride,
        );
        if (conflict) return null;
        if (allowManualOverride) {
          const strictConflict = findAssignmentConflict(
            schedule,
            target,
            b.name,
            rules,
            brothers,
            chapels,
            false,
          );
          if (strictConflict) {
            return { brother: b, label: `${displayName} (en otro servicio)` };
          }
        }
        return { brother: b, label: displayName };
      })
      .filter((x): x is { brother: Brother; label: string } => Boolean(x));
  const eucharisticCandidates = sortHumanistsForEucharisticHour(
    brothers.filter((b) => b.active),
  );
  const activePriests = [...priests.filter((p) => p.active)].sort((a, b) =>
    a.name.localeCompare(b.name, 'es'),
  );
  const eligibleHomilyPriests = [...priests.filter((p) => p.active && p.homilyEligible !== false)].sort(
    (a, b) => a.name.localeCompare(b.name, 'es'),
  );
  const sortedHomilies = [...(schedule.homilies ?? [])].sort((a, b) =>
    a.date.localeCompare(b.date),
  );

  const handleCopyTsv = async () => {
    const matrix = buildTemplateMatrix(schedule);
    const tsv = matrixToTsv(matrix);
    await navigator.clipboard.writeText(tsv);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar above the sheet */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span className="font-medium text-slate-900">Calendario semanal</span>
          <span aria-hidden="true">·</span>
          <span>Formato idéntico al archivo original (Sorts Mill Goudy)</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={allowManualOverride}
            onClick={onToggleManualOverride}
            title="Por defecto oculta de las listas a quienes ya realizan otro servicio. Actívalo solo si quieres insistir."
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              allowManualOverride
                ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {allowManualOverride ? 'Excepción activa (insistir)' : 'Insistir en excepción'}
          </button>
          <a
            href={SHEET_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Hoja original
          </a>
          <button
            type="button"
            onClick={handleCopyTsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copiado para Sheets' : 'Copiar para Sheets'}
          </button>
          <button
            type="button"
            onClick={() => downloadScheduleXlsx(schedule)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Descargar Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => downloadScheduleCsv(schedule)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimir
          </button>
        </div>
      </div>

      {allowManualOverride && (
        <div className="no-print px-3.5 py-2 rounded-md border border-amber-200 bg-amber-50 text-xs text-amber-900 flex items-center justify-between gap-2">
          <span>
            Modo excepción activo: las listas ahora muestran también hermanos que ya tienen otro servicio o distinto size por si deseas insistir.
          </span>
          <button
            type="button"
            onClick={onToggleManualOverride}
            className="font-medium underline shrink-0"
          >
            Volver a modo estricto
          </button>
        </div>
      )}

      {/* Exact Original Spreadsheet Replica (Sorts Mill Goudy, pure white, borderless editorial layout) */}
      <div
        className="print-sheet bg-white text-black border border-slate-200 rounded-sm px-6 py-8 md:px-10 md:py-10 overflow-x-auto"
        style={{ fontFamily: '"Sorts Mill Goudy", Georgia, serif' }}
      >
        <div className="min-w-[700px] max-w-[860px] mx-auto space-y-5">
          {/* R3-R5: Header Block */}
          <div className="text-center space-y-0.5 leading-tight">
            <p className="text-[13px] font-bold tracking-normal">Thy Kingdom Come!</p>
            <h2 className="text-[22px] md:text-[24px] font-normal tracking-wide uppercase pt-0.5">
              {schedule.liturgicalWeekEn}
            </h2>
            <p className="text-[18px] italic font-normal pt-0.5">{schedule.dateRangeLabel}</p>
          </div>

          {/* R7-R23: Mass Schedule (Borderless grid matching columns B..H) */}
          <div className="pt-2">
            <div className="grid grid-cols-12 pb-2">
              <div className="col-span-2" />
              <div className="col-span-8 text-center text-[17px] font-bold">Mass Schedule</div>
              <div className="col-span-2" />
            </div>

            <table className="w-full border-collapse text-[16px] leading-snug">
              <thead>
                <tr>
                  <th className="py-2 pr-2 text-center font-bold w-[21%]">Place</th>
                  <th className="py-2 px-2 text-center font-bold w-[11%]">Time</th>
                  <th className="py-2 px-2 text-center font-bold w-[34%]">Priest</th>
                  <th className="py-2 pl-2 text-center font-bold w-[34%]">Acolyte</th>
                </tr>
              </thead>
              <tbody>
                {schedule.massSchedule.map((row) => {
                  const slot = chapelMap.get(row.slotId);
                  const isRcmc = !!slot?.isRcmcChapel;
                  const isMain = !!slot?.isMainChapel;
                  const isOpen = row.priest.trim().toLowerCase() === 'open';
                  const isNoAcolytePriest = noAcolytePriestSet.has(
                    row.priest.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase(),
                  );
                  const priestNames = activePriests.map((p) => p.name);
                  const priestOptions =
                    row.priest.trim() && !isOpen && !priestNames.includes(row.priest)
                      ? [...priestNames, row.priest]
                      : priestNames;

                  return (
                    <tr key={row.slotId} className="align-middle">
                      <td className="py-[3px] pr-2 text-left font-bold whitespace-pre">
                        {row.place}
                      </td>
                      <td className="py-[3px] px-2 text-center whitespace-nowrap">
                        {row.time.trim()}
                      </td>
                      <td className="py-[1px] px-2 text-center">
                        <select
                          aria-label={`Priest for ${row.place.trim() || 'Oratory'} ${row.time.trim()}`}
                          value={row.priest}
                          onChange={(e) => onChangeMassPriest(row.slotId, e.target.value)}
                          className="w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 rounded-none px-1 py-0.5 text-[16px] text-black text-center [text-align-last:center] focus:outline-none appearance-none cursor-pointer"
                        >
                          {!isMain && <option value="Open">Open</option>}
                          {priestOptions.map((pName) => (
                            <option key={pName} value={pName}>
                              {pName}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-[1px] pl-2 text-left">
                        {isRcmc || (!isMain && (isOpen || isNoAcolytePriest)) ? (
                          <div
                            title={
                              isRcmc
                                ? 'Celda en blanco según regla pendiente para RCMC Chapel'
                                : undefined
                            }
                            className="h-7 w-full"
                          />
                        ) : (
                          <select
                            aria-label={`Acolyte for ${row.place.trim() || 'Oratory'} ${row.priest}`}
                            value={row.acolyte}
                            onChange={(e) => onChangeAcolyte(row.slotId, e.target.value)}
                            className="w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 rounded-none px-1 py-0.5 text-[16px] text-black focus:outline-none appearance-none cursor-pointer"
                          >
                            <option value=""> </option>
                            {getDropdownOptions(activeBrothers, row.acolyte, {
                              section: 'acolyte',
                              slotId: row.slotId,
                            }).map((opt) => (
                              <option key={opt.brother.id} value={opt.brother.name}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* R25-R34: Altar Servers & Gifts (Left B..D) + Readers (Right E..G) */}
          <div className="pt-3 grid grid-cols-12 gap-x-4 items-start">
            {/* Left Columns B..D */}
            <div className="col-span-6 space-y-3">
              <div className="text-center text-[19px] font-bold pr-8">Altar Servers</div>

              <div className="space-y-0.5 text-[16px]">
                <div className="text-[18px] font-bold pb-1">Community</div>
                {(
                  [
                    { key: 'server1', label: 'Altar Server:', value: schedule.altarServers.server1 },
                    { key: 'server2', label: 'Altar Server:', value: schedule.altarServers.server2 },
                    { key: 'thurifer', label: 'Thurifer:', value: schedule.altarServers.thurifer },
                  ] as const
                ).map((item) => (
                  <div key={item.key} className="grid grid-cols-12 items-center">
                    <span className="col-span-5 text-center font-bold">{item.label}</span>
                    <div className="col-span-7">
                      <select
                        aria-label={item.label}
                        value={item.value}
                        onChange={(e) => onChangeAltarServer(item.key, e.target.value)}
                        className="w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-1 py-0.5 text-[16px] text-black focus:outline-none appearance-none cursor-pointer"
                      >
                        <option value=""> </option>
                        {getDropdownOptions(activeBrothers, item.value, {
                          section: 'altarServer',
                          field: item.key,
                        }).map((opt) => (
                          <option key={opt.brother.id} value={opt.brother.name}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2 space-y-0.5 text-[16px]">
                <div className="grid grid-cols-12 items-center">
                  <span className="col-span-5 text-left font-bold text-[18px]">Gifts</span>
                  <div className="col-span-7">
                    <select
                      aria-label="Gifts 1"
                      value={schedule.gifts[0]}
                      onChange={(e) => onChangeGift(0, e.target.value)}
                      className="w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-1 py-0.5 text-[16px] text-black focus:outline-none appearance-none cursor-pointer"
                    >
                      <option value=""> </option>
                      {getDropdownOptions(activeBrothers, schedule.gifts[0], {
                        section: 'gifts',
                        index: 0,
                      }).map((opt) => (
                        <option key={opt.brother.id} value={opt.brother.name}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-12 items-center">
                  <span className="col-span-5" />
                  <div className="col-span-7">
                    <select
                      aria-label="Gifts 2"
                      value={schedule.gifts[1]}
                      onChange={(e) => onChangeGift(1, e.target.value)}
                      className="w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-1 py-0.5 text-[16px] text-black focus:outline-none appearance-none cursor-pointer"
                    >
                      <option value=""> </option>
                      {getDropdownOptions(activeBrothers, schedule.gifts[1], {
                        section: 'gifts',
                        index: 1,
                      }).map((opt) => (
                        <option key={opt.brother.id} value={opt.brother.name}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Homilies directly below Gifts */}
              <div className="pt-3 space-y-1 text-[16px]">
                <div className="text-[19px] font-bold text-left">Homilies</div>
                {sortedHomilies.length === 0 ? (
                  <div className="grid grid-cols-12 items-center py-[1px]">
                    <span className="col-span-5">&nbsp;</span>
                    <span className="col-span-7">&nbsp;</span>
                  </div>
                ) : (
                  sortedHomilies.map((h) => {
                    const opts = eligibleHomilyPriests.some((p) => p.name === h.priest)
                      ? eligibleHomilyPriests
                      : h.priest
                        ? [
                            ...eligibleHomilyPriests,
                            { id: `cur-${h.id}`, name: h.priest, active: true, needsAcolyte: true },
                          ]
                        : eligibleHomilyPriests;
                    return (
                      <div key={h.id} className="grid grid-cols-12 items-center py-[1px]">
                        <span className="col-span-5 font-bold text-center">
                          {formatHomilyDateLabel(h.date)}
                        </span>
                        <div className="col-span-7">
                          <select
                            aria-label={`Homily ${formatHomilyDateLabel(h.date)}`}
                            value={h.priest}
                            onChange={(e) => onChangeHomilyPriest(h.id, e.target.value)}
                            className="w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-1 py-0.5 text-[16px] text-black focus:outline-none appearance-none cursor-pointer"
                          >
                            <option value=""> </option>
                            {opts.map((p) => (
                              <option key={p.id} value={p.name}>
                                {p.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Columns E..G: Readers */}
            <div className="col-span-6 space-y-3">
              <div className="text-center text-[19px] font-bold">Readers</div>
              <div className="space-y-0.5 text-[16px]">
                {lit.currentWeekDays.map((day, idx) => {
                  const val = schedule.readers?.[idx] ?? '';
                  const opts = getDropdownOptions(activeBrothers, val, {
                    section: 'reader',
                    dayIndex: idx,
                  });
                  const val2 = idx === 6 ? (schedule.readers?.[7] ?? '') : '';
                  const opts2 =
                    idx === 6
                      ? getDropdownOptions(activeBrothers, val2, {
                          section: 'reader',
                          dayIndex: 7,
                        })
                      : [];
                  return (
                    <div key={day.isoDate}>
                      <div className="flex items-center gap-2 py-[1px]">
                        <span className="w-[88px] shrink-0 font-bold text-left">{day.dayNameEn}</span>
                        <span className="w-[26px] shrink-0 font-bold text-center">{day.dayNumber}</span>
                        <div className="flex-1 min-w-0">
                          <select
                            aria-label={`Reader ${day.dayNameEn} ${day.dayNumber}`}
                            value={val}
                            onChange={(e) => onChangeReader(idx, e.target.value)}
                            className="w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-1 py-0.5 text-[16px] text-black focus:outline-none appearance-none cursor-pointer"
                          >
                            <option value=""> </option>
                            {opts.map((opt) => (
                              <option key={opt.brother.id} value={opt.brother.name}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                      {idx === 6 && (
                        <div className="flex items-center gap-2 py-[1px]">
                          <span className="w-[88px] shrink-0" />
                          <span className="w-[26px] shrink-0" />
                          <div className="flex-1 min-w-0 flex items-center gap-0.5">
                            {val2 && <span className="font-bold text-[16px] shrink-0">*</span>}
                            <select
                              aria-label="Reader Sunday 2nd *"
                              title="Segundo lector del domingo (*) — Lee Prayers of the Faithful"
                              value={val2}
                              onChange={(e) => onChangeReader(7, e.target.value)}
                              className="w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-0.5 py-0.5 text-[16px] text-black focus:outline-none appearance-none cursor-pointer"
                            >
                              <option value=""> </option>
                              {opts2.map((opt) => (
                                <option key={opt.brother.id} value={opt.brother.name}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* R36-R49: Cross-Bearer & Eucharistic Hour (Left) + Prayers of the Faithful & Deacon (Right) */}
          <div className="pt-3 grid grid-cols-12 gap-x-4 items-start">
            {/* Left Columns B..D */}
            <div className="col-span-6 space-y-5">
              <div className="space-y-1 text-[16px]">
                <div className="text-[19px] font-bold text-left">Cross-Bearer</div>
                {lit.upcomingSundays.map((sunLabel, idx) => {
                  const val = schedule.crossBearer?.[idx] ?? '';
                  const opts = activeBrothers.filter(
                    (b) =>
                      b.name === val ||
                      (isEligibleForDropdown(b, val) &&
                        !findAssignmentConflict(
                          schedule,
                          { section: 'crossBearer', index: idx as 0 | 1 },
                          b.name,
                          rules,
                          brothers,
                          chapels,
                        )),
                  );
                  return (
                    <div key={sunLabel} className="grid grid-cols-12 items-center py-[1px]">
                      <span className="col-span-5 font-bold text-center">{sunLabel}</span>
                      <div className="col-span-7">
                        <select
                          aria-label={`Cross-Bearer ${sunLabel}`}
                          value={val}
                          onChange={(e) => onChangeCrossBearer(idx as 0 | 1, e.target.value)}
                          className="w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-1 py-0.5 text-[16px] text-black focus:outline-none appearance-none cursor-pointer"
                        >
                          <option value=""> </option>
                          {opts.map((b) => (
                            <option key={b.id} value={b.name}>
                              {formatSheetName(b.name)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="space-y-1 text-[16px] pt-2">
                <div className="text-[19px] font-bold text-left">Eucharistic Hour</div>
                {lit.upcomingThursdays.map((thuLabel, idx) => {
                  const val = schedule.eucharisticHour?.[idx] ?? '';
                  const opts = eucharisticCandidates.filter(
                    (b) =>
                      b.name === val ||
                      (!b.preachedEucharisticHour &&
                        isEligibleForDropdown(b, val) &&
                        !findAssignmentConflict(
                          schedule,
                          { section: 'eucharisticHour', index: idx as 0 | 1 },
                          b.name,
                          rules,
                          brothers,
                          chapels,
                          allowManualOverride,
                        )),
                  );
                  return (
                    <div key={thuLabel} className="grid grid-cols-12 items-center py-[1px]">
                      <span className="col-span-5 font-bold text-center">{thuLabel}</span>
                      <div className="col-span-7">
                        <select
                          aria-label={`Eucharistic Hour ${thuLabel}`}
                          value={val}
                          onChange={(e) =>
                            onChangeEucharisticHour(idx as 0 | 1, e.target.value)
                          }
                          className="w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-1 py-0.5 text-[16px] text-black focus:outline-none appearance-none cursor-pointer"
                        >
                          <option value=""> </option>
                          {opts.map((b) => (
                            <option key={b.id} value={b.name}>
                              {formatSheetName(b.name)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Columns E..G */}
            <div className="col-span-6 space-y-4">
              <div className="space-y-1 text-[16px]">
                <div className="flex items-center gap-3 pb-1">
                  <span className="font-bold text-left shrink-0">Prayers of the Faithful</span>
                  <span
                    className="font-normal text-left whitespace-nowrap"
                    title="Segundo lector del domingo (*)"
                  >
                    {schedule.readers?.[7]?.trim()
                      ? formatSheetName(schedule.readers[7])
                      : 'Deacon'}
                  </span>
                </div>
                {lit.nextWeekDays.map((day, idx) => {
                  const val = schedule.prayersOfTheFaithful?.[idx] ?? '';
                  const opts = getDropdownOptions(activeBrothers, val, {
                    section: 'prayersOfTheFaithful',
                    dayIndex: idx,
                  });
                  return (
                    <div key={day.isoDate} className="flex items-center gap-2 py-[1px]">
                      <span className="w-[88px] shrink-0 font-bold text-left">{day.dayNameEn}</span>
                      <span className="w-[26px] shrink-0 font-bold text-center">{day.dayNumber}</span>
                      <div className="flex-1 min-w-0">
                        <select
                          aria-label={`Prayers of the Faithful ${day.dayNameEn} ${day.dayNumber}`}
                          value={val}
                          onChange={(e) => onChangePrayersOfTheFaithful(idx, e.target.value)}
                          className="w-full bg-transparent border border-transparent hover:border-slate-300 focus:border-slate-500 px-1 py-0.5 text-[16px] text-black focus:outline-none appearance-none cursor-pointer"
                        >
                          <option value=""> </option>
                          {opts.map((opt) => (
                            <option key={opt.brother.id} value={opt.brother.name}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 pt-1 text-[16px]">
                <span className="font-bold text-left shrink-0">Prayers of the Faithful</span>
                <span className="font-normal text-left">Deacon</span>
              </div>
            </div>
          </div>

          {/* R49: *Latin - Spanish*- */}
          <div className="text-center text-[16px] pt-1">*Latin - Spanish*-</div>

          {/* R52-R57: Notes & Footer */}
          <div className="pt-4 space-y-2 text-center">
            <div className="text-[19px] font-bold">Notes</div>
            <textarea
              aria-label="Notes"
              rows={3}
              value={schedule.notes}
              onChange={(e) => onChangeNotes(e.target.value)}
              className="w-full text-center text-[17px] leading-relaxed text-black bg-transparent border border-transparent hover:border-slate-200 focus:border-slate-400 focus:outline-none resize-none"
            />
            <p className="text-[14px] font-bold pt-2">
              Through the Kingdom of Christ to the Glory of God!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
