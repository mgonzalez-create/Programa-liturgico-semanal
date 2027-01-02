import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Globe,
  Lock,
  Pencil,
  Printer,
  Unlock,
} from 'lucide-react';
import { useState } from 'react';
import { EXTRA_UI_STRINGS, SHEET_EXPORT_STRINGS } from '../i18n/extraStrings';
import { translateChapelPlace, translateScheduleNotes } from '../i18n/dynamicDisplayTranslate';
import { useI18n } from '../i18n/I18nContext';
import { LANGUAGE_DISPLAY_NAMES } from '../i18n/translations';
import { AppLanguage } from '../i18n/types';
import {
  Brother,
  ChapelSlot,
  LiturgicalRule,
  Priest,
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
} from '../utils/liturgicalCalendar';
import {
  findAssignmentConflict,
  formatSheetName,
  getEffectivePriestCohortMode,
  isBrotherOrdinaryForPriest,
  resolveSlotPolicy,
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
  onChangeHomilyDate?: (homilyId: string, date: string) => void;
  onAddHomily?: (date: string, priestName: string) => void;
  onRemoveHomily?: (homilyId: string) => void;
  onChangeReader: (dayIndex: number, brotherName: string) => void;
  onChangeCrossBearer: (index: 0 | 1, brotherName: string) => void;
  onAddExtraCrossBearer?: (date: string, brotherName: string) => void;
  onChangeExtraCrossBearerDate?: (entryId: string, date: string) => void;
  onChangeExtraCrossBearerBrother?: (entryId: string, brotherName: string) => void;
  onRemoveExtraCrossBearer?: (entryId: string) => void;
  onChangePrayersOfTheFaithful: (dayIndex: number, brotherName: string) => void;
  onChangeEucharisticHour: (index: 0 | 1, brotherName: string) => void;
  onChangeNotes: (notes: string) => void;
  allowManualOverride: boolean;
  onToggleManualOverride: () => void;
  isSavedSchedule?: boolean;
  readOnly?: boolean;
  isGuestMode?: boolean;
  hasUnsavedChanges?: boolean;
  onUnlockEdit?: () => void;
  onCancelEdit?: () => void;
}

const SHEET_URL =
  'https://docs.google.com/spreadsheets/d/12IyPrqGyaf_S9EsESVM3vvXiTccQHEOngFrivboKuuo/edit?usp=sharing';

function isStrayWeekday(text: string): boolean {
  return /^(monday|tuesday|wednesday|thursday|friday|saturday|sunday|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/i.test(
    text.trim(),
  );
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

const CUSTOM_READER_REGEX = /^(christmas|thanksgiving|the immaculate conception|our lady of guadalupe|t\.?b\.?d\.?|adoration.*)$/i;

export function formatReaderDisplayLabel(sheetName: string, dayIndex: number): string {
  const clean = sheetName.trim();
  if (!clean) return '';
  if (CUSTOM_READER_REGEX.test(clean) || clean.includes('*') || clean.includes('/')) {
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
  onChangeHomilyDate,
  onAddHomily,
  onRemoveHomily,
  onChangeReader,
  onChangeCrossBearer,
  onAddExtraCrossBearer,
  onChangeExtraCrossBearerDate,
  onChangeExtraCrossBearerBrother,
  onRemoveExtraCrossBearer,
  onChangePrayersOfTheFaithful,
  onChangeEucharisticHour,
  onChangeNotes,
  allowManualOverride,
  onToggleManualOverride,
  isSavedSchedule = false,
  readOnly = false,
  isGuestMode = false,
  hasUnsavedChanges = false,
  onUnlockEdit,
  onCancelEdit,
}: ScheduleSheetProps) {
  const { language, t, viewSchedulesInOwnLanguage, setViewSchedulesInOwnLanguage } = useI18n();
  const [copied, setCopied] = useState(false);

  const originalLang = schedule.sourceLanguage ?? 'en';
  const showTranslatedView = viewSchedulesInOwnLanguage;
  const activeSheetLang: AppLanguage = showTranslatedView ? language : originalLang;
  const tb = EXTRA_UI_STRINGS[language].sheetToolbar;
  const sExp = SHEET_EXPORT_STRINGS[activeSheetLang];
  const lbl = {
    massSchedule: sExp.massSchedule,
    place: sExp.place,
    time: sExp.time,
    priest: sExp.priest,
    acolyte: sExp.acolyte,
    homily: sExp.homily,
    altarServers: sExp.altarServers,
    community: sExp.community,
    gifts: sExp.gifts,
    crossBearer: sExp.crossBearer,
    eucharisticHour: sExp.eucharisticHour,
    readers: sExp.readers,
    prayersOfFaithful: sExp.prayersOfFaithful,
    notes: sExp.notes,
    server1: sExp.altarServer,
    server2: sExp.altarServer,
    thurifer: sExp.thurifer,
  };

  const selectInteractiveCls = readOnly
    ? 'border-transparent cursor-default disabled:opacity-100'
    : 'border-transparent hover:border-slate-300 focus:border-slate-500 cursor-pointer';
  const sheetTextColorCls = 'text-black';
  const paperPaddingCls = 'px-6 py-8 md:px-10 md:py-10';
  const lit = getLiturgicalWeekInfo(schedule.startDate);
  const cleanMassSchedule = schedule.massSchedule.filter((row) => {
    if (isStrayNonMassPlace(row.place)) return false;
    if (row.slotId.startsWith('imported-') && !row.place.trim()) return false;
    return true;
  });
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

  const priestMapByNorm = new Map(
    priests.map((p) => [
      p.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase(),
      p,
    ]),
  );

  const getDropdownOptions = (
    pool: Brother[],
    currentVal: string,
    target: Parameters<typeof findAssignmentConflict>[1],
    readerDayIdxForMarker?: number,
  ) =>
    pool
      .map((b) => {
        const baseName = formatSheetName(b.name);
        const displayName =
          readerDayIdxForMarker !== undefined
            ? formatReaderDisplayLabel(baseName, readerDayIdxForMarker)
            : baseName;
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
          priests,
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
            priests,
          );
          if (strictConflict) {
            return { brother: b, label: `${displayName} ${tb.inAnotherRole}` };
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
  const sortedHomilies = [...(schedule.homilies ?? [])]
    .filter(
      (h) =>
        !isStrayWeekday(h.date) &&
        !isStrayWeekday(h.priest) &&
        !/^(open|\d{1,2}:\d{2})$/i.test(h.priest.trim()),
    )
    .sort((a, b) => a.date.localeCompare(b.date));
  const extraCrossBearers = [...(schedule.extraCrossBearers ?? [])].sort((a, b) =>
    a.date.localeCompare(b.date),
  );

  const week1SundaySecondVal = schedule.readers?.[7] ?? '';
  const week2SundaySecondVal = schedule.prayersOfTheFaithful?.[7] ?? '';
  const week2SundaySecondOpts = getDropdownOptions(activeBrothers, week2SundaySecondVal, {
    section: 'prayersOfTheFaithful',
    dayIndex: 7,
  });

  const displayNotes = showTranslatedView
    ? translateScheduleNotes(schedule.notes, activeSheetLang)
    : schedule.notes;
  const exportScheduleView: WeeklySchedule = showTranslatedView
    ? {
        ...schedule,
        notes: displayNotes,
        massSchedule: schedule.massSchedule.map((r) => ({
          ...r,
          place: translateChapelPlace(r.place, activeSheetLang),
        })),
      }
    : schedule;

  const handleCopyTsv = async () => {
    const matrix = buildTemplateMatrix(exportScheduleView, activeSheetLang);
    const tsv = matrixToTsv(matrix);
    await navigator.clipboard.writeText(tsv);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const localizedSundays = [
    lit.currentWeekDays[6]?.isoDate
      ? formatShortDateLocalized(parseIsoDate(lit.currentWeekDays[6].isoDate), activeSheetLang)
      : lit.upcomingSundays[0] ?? '',
    lit.nextWeekDays[6]?.isoDate
      ? formatShortDateLocalized(parseIsoDate(lit.nextWeekDays[6].isoDate), activeSheetLang)
      : lit.upcomingSundays[1] ?? '',
  ];
  const localizedThursdays = [
    lit.currentWeekDays[3]?.isoDate
      ? formatShortDateLocalized(parseIsoDate(lit.currentWeekDays[3].isoDate), activeSheetLang)
      : lit.upcomingThursdays[0] ?? '',
    lit.nextWeekDays[3]?.isoDate
      ? formatShortDateLocalized(parseIsoDate(lit.nextWeekDays[3].isoDate), activeSheetLang)
      : lit.upcomingThursdays[1] ?? '',
  ];
  const displayWeekHeading = formatLiturgicalWeekHeadingLocalized(
    schedule.liturgicalWeekEn,
    activeSheetLang,
  );
  const displayDateRange =
    activeSheetLang === 'en'
      ? schedule.dateRangeLabel
      : formatDateRangeLabel(schedule.startDate, activeSheetLang);

  return (
    <div className="space-y-4">
      {/* Toolbar above the sheet */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-600">
          <span className="font-medium text-slate-900">{tb.weeklySchedule}</span>
          {isGuestMode ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border border-slate-200 bg-slate-100 text-slate-700">
              <Lock className="w-3 h-3" />
              {tb.guestReadOnly}
            </span>
          ) : readOnly ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border border-slate-200 bg-slate-100 text-slate-700">
              <Lock className="w-3 h-3" />
              {tb.readOnly}
            </span>
          ) : isSavedSchedule ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border border-amber-200 bg-amber-50 text-amber-800">
              <Unlock className="w-3 h-3" />
              {tb.editingHistory}
            </span>
          ) : (
            <>
              <span aria-hidden="true">·</span>
              <span>{tb.fixedFormat}</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isGuestMode && readOnly && onUnlockEdit && (
            <button
              type="button"
              onClick={onUnlockEdit}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0"
            >
              <Pencil className="w-3.5 h-3.5" />
              {tb.edit}
            </button>
          )}
          {!readOnly && isSavedSchedule && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Lock className="w-3.5 h-3.5" />
              {hasUnsavedChanges ? tb.cancelAndLock : tb.readOnly}
            </button>
          )}
          {!readOnly && (
            <button
              type="button"
              aria-pressed={allowManualOverride}
              onClick={onToggleManualOverride}
              title={tb.overrideBanner}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                allowManualOverride
                  ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {allowManualOverride ? tb.overrideActive : tb.overrideRules}
            </button>
          )}

          <a
            href={SHEET_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            {tb.originalSheet}
          </a>
          <button
            type="button"
            onClick={handleCopyTsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? tb.copiedForSheets : tb.copyForSheets}
          </button>
          <button
            type="button"
            onClick={() => downloadScheduleXlsx(exportScheduleView, activeSheetLang)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            {tb.downloadExcel}
          </button>
          <button
            type="button"
            onClick={() => downloadScheduleCsv(exportScheduleView, activeSheetLang)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            {tb.csv}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            {tb.print}
          </button>
        </div>
      </div>

      {isGuestMode ? (
        <div className="no-print px-3.5 py-2 rounded-md border border-slate-200 bg-slate-100/80 text-xs text-slate-700 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            {tb.guestBanner}
          </span>
        </div>
      ) : (
        readOnly &&
        onUnlockEdit && (
          <div className="no-print px-3.5 py-2 rounded-md border border-slate-200 bg-slate-100/80 text-xs text-slate-700 flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              {tb.readOnlyBanner}
            </span>
            <button
              type="button"
              onClick={onUnlockEdit}
              className="font-semibold text-indigo-700 hover:text-indigo-900 underline shrink-0"
            >
              {tb.edit}
            </button>
          </div>
        )
      )}

      {!readOnly && allowManualOverride && (
        <div className="no-print px-3.5 py-2 rounded-md border border-amber-200 bg-amber-50 text-xs text-amber-900 flex items-center justify-between gap-2">
          <span>{tb.overrideBanner}</span>
          <button
            type="button"
            onClick={onToggleManualOverride}
            className="font-medium underline shrink-0"
          >
            {tb.returnStrict}
          </button>
        </div>
      )}

      {language !== originalLang && (
        <div className="no-print px-3.5 py-2 rounded-md border border-indigo-200 bg-indigo-50/70 text-xs text-indigo-900 flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2 min-w-0">
            <Globe className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
            <span>
              {tb.viewingInLangNote}{' '}
              <strong>{LANGUAGE_DISPLAY_NAMES[activeSheetLang]}</strong> ·{' '}
              {t.common.originalLangNote}: <strong>{LANGUAGE_DISPLAY_NAMES[originalLang]}</strong>.
            </span>
          </span>
          <button
            type="button"
            onClick={() => setViewSchedulesInOwnLanguage(!viewSchedulesInOwnLanguage)}
            className="px-2.5 py-1 text-[11px] font-semibold rounded border border-indigo-300 bg-white text-indigo-800 hover:bg-indigo-100 transition-colors shrink-0"
          >
            {showTranslatedView ? t.common.viewOriginalLang : t.common.viewInMyLang}
          </button>
        </div>
      )}

      {/* Fixed Classic 2026 Sheet Format */}
      <div
        className={`print-sheet bg-white text-black border border-slate-200 rounded-sm overflow-x-auto ${paperPaddingCls}`}
        style={{ fontFamily: '"Sorts Mill Goudy", Georgia, serif' }}
      >
        <div className="min-w-[700px] max-w-[860px] mx-auto space-y-5">
          {/* Header Block */}
          <div className="text-center space-y-0.5 leading-tight rounded-sm">
            <p className="text-[13px] font-bold tracking-normal">
              {sExp.mottoTop}
            </p>
            <h2 className="text-[22px] md:text-[24px] font-normal tracking-wide uppercase pt-0.5 underline underline-offset-4 decoration-[1.25px]">
              {displayWeekHeading}
            </h2>
            <p className="text-[18px] italic font-normal pt-0.5">
              {displayDateRange}
            </p>
          </div>

          <div className="pt-2">
            <div className="grid grid-cols-12 pb-2">
              <div className="col-span-2" />
              <div className="col-span-8 text-center text-[17px] font-bold underline underline-offset-4 decoration-[1.25px]">
                {lbl.massSchedule}
              </div>
              <div className="col-span-2" />
            </div>

            <table className="w-full border-collapse text-[16px] leading-snug">
              <thead>
                <tr>
                  <th className="py-2 pr-2 text-center font-bold w-[21%] underline underline-offset-4 decoration-[1.25px]">
                    {lbl.place}
                  </th>
                  <th className="py-2 px-2 text-center font-bold w-[11%] underline underline-offset-4 decoration-[1.25px]">
                    {lbl.time}
                  </th>
                  <th className="py-2 px-2 text-center font-bold w-[34%] underline underline-offset-4 decoration-[1.25px]">
                    {lbl.priest}
                  </th>
                  <th className="py-2 pl-2 text-center font-bold w-[34%] underline underline-offset-4 decoration-[1.25px]">
                    {lbl.acolyte}
                  </th>
                </tr>
              </thead>
                  <tbody>
                    {cleanMassSchedule.map((row) => {
                      const slot = chapelMap.get(row.slotId);
                      const isMain = !!slot?.isMainChapel;
                      const isOpen = row.priest.trim().toLowerCase() === 'open';
                      const priestNorm = row.priest
                        .normalize('NFD')
                        .replace(/[\u0300-\u036f]/g, '')
                        .trim()
                        .toLowerCase();
                      const isNoAcolytePriest = noAcolytePriestSet.has(priestNorm);
                      const priestObj = priestMapByNorm.get(priestNorm);
                      const effectiveNeedsAcolyte = isMain
                        ? true
                        : !isOpen &&
                          (slot && slot.priest.trim().toLowerCase() === 'open'
                            ? true
                            : (slot?.needsAcolyte ?? true));
                      const slotPolicy = slot
                        ? resolveSlotPolicy(
                            { ...slot, priest: row.priest, needsAcolyte: effectiveNeedsAcolyte },
                            rules,
                          )
                        : { leaveBlank: false, requiredGroup: null };
                      const shouldLeaveBlank =
                        slotPolicy.leaveBlank || isNoAcolytePriest || (!isMain && isOpen);

                      const priestNames = activePriests.map((p) => p.name);
                      const priestOptions =
                        row.priest.trim() && !isOpen && !priestNames.includes(row.priest)
                          ? [...priestNames, row.priest]
                          : priestNames;

                      const cohortMode = getEffectivePriestCohortMode(priestObj);
                      const massAcolytePool = allowManualOverride
                        ? activeBrothers
                        : cohortMode === 'currents' && priestObj
                          ? activeBrothers.filter(
                              (b) =>
                                b.name === row.acolyte || isBrotherOrdinaryForPriest(b.name, priestObj),
                            )
                          : cohortMode === 'novice'
                            ? activeBrothers.filter(
                                (b) => b.name === row.acolyte || b.group === 'novice',
                              )
                            : cohortMode === 'humanist'
                              ? activeBrothers.filter(
                                  (b) => b.name === row.acolyte || b.group === 'humanist',
                                )
                              : activeBrothers;
                      const massAcolyteOptions = getDropdownOptions(massAcolytePool, row.acolyte, {
                        section: 'acolyte',
                        slotId: row.slotId,
                      });
                      const hasCurrentInOptions =
                        !row.acolyte.trim() ||
                        massAcolyteOptions.some((opt) => opt.brother.name === row.acolyte);

                      return (
                        <tr key={row.slotId} className="align-middle">
                          <td className="py-[3px] pr-2 text-left font-bold whitespace-pre">
                            {showTranslatedView
                              ? translateChapelPlace(row.place, activeSheetLang)
                              : row.place}
                          </td>
                          <td className="py-[3px] px-2 text-center whitespace-nowrap tabular-nums">
                            {row.time.trim()}
                          </td>
                          <td className="py-[1px] px-2 text-center">
                            <select
                              aria-label={`Priest for ${row.place.trim() || 'Oratory'} ${row.time.trim()}`}
                              value={row.priest}
                              disabled={readOnly}
                              onChange={(e) => onChangeMassPriest(row.slotId, e.target.value)}
                              className={`print:hidden w-full bg-transparent border rounded-none px-1 py-0.5 text-[16px] ${sheetTextColorCls} text-center [text-align-last:center] focus:outline-none appearance-none ${selectInteractiveCls}`}
                            >
                              {!isMain && <option value="Open">Open</option>}
                              {priestOptions.map((pName) => (
                                <option key={pName} value={pName}>
                                  {pName}
                                </option>
                              ))}
                            </select>
                            {isMain && !readOnly && (
                              <span
                                className="print:hidden block text-[10px] italic text-slate-500 text-center leading-none pb-0.5"
                                style={{ fontFamily: 'ui-sans-serif, system-ui, sans-serif' }}
                              >
                                ({EXTRA_UI_STRINGS[language].tentativePriest})
                              </span>
                            )}
                            <span
                              className={`hidden print:inline-block w-full px-1 py-0.5 text-[16px] ${sheetTextColorCls} text-center`}
                            >
                              {row.priest}
                            </span>
                          </td>
                          <td className="py-[1px] pl-2 text-left">
                            {shouldLeaveBlank ? (
                              <div className="h-7 w-full" />
                            ) : (
                              <>
                                <select
                                  aria-label={`Acolyte for ${row.place.trim() || 'Oratory'} ${row.priest}`}
                                  value={row.acolyte}
                                  disabled={readOnly}
                                  onChange={(e) => onChangeAcolyte(row.slotId, e.target.value)}
                                  className={`print:hidden w-full bg-transparent border rounded-none px-1 py-0.5 text-[16px] ${sheetTextColorCls} focus:outline-none appearance-none ${selectInteractiveCls}`}
                                >
                                  <option value=""> </option>
                                  {!hasCurrentInOptions && (
                                    <option value={row.acolyte}>
                                      {formatSheetName(row.acolyte)}
                                    </option>
                                  )}
                                  {massAcolyteOptions.map((opt) => (
                                    <option key={opt.brother.id} value={opt.brother.name}>
                                      {opt.label}
                                    </option>
                                  ))}
                                </select>
                                <span
                                  className={`hidden print:inline-block w-full px-1 py-0.5 text-[16px] ${sheetTextColorCls}`}
                                >
                                  {row.acolyte.trim() ? formatSheetName(row.acolyte) : ''}
                                </span>
                              </>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

          {/* 2-Column Body: Services (left) + Readers (right) */}
          <div className="pt-3 grid grid-cols-12 gap-x-6 items-start">
            <div className="col-span-6 space-y-5">
              {/* Homily */}
              <div className="space-y-1 text-[16px]">
                <div className="flex items-center gap-3 pb-1">
                  <span className="text-[19px] font-bold text-left underline underline-offset-4 decoration-[1.25px]">
                    {lbl.homily}
                  </span>
                  {!readOnly && onAddHomily && eligibleHomilyPriests.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onAddHomily(schedule.startDate, eligibleHomilyPriests[0].name)
                      }
                      className="no-print text-[11px] font-sans font-medium text-indigo-700 hover:text-indigo-900 hover:underline px-1.5 py-0.5 rounded"
                    >
                      {tb.add}
                    </button>
                  )}
                </div>
                  {sortedHomilies.length === 0 ? (
                    <div className="grid grid-cols-12 items-center py-[1px]">
                      <span className="col-span-5">&nbsp;</span>
                      <span className="col-span-7">&nbsp;</span>
                    </div>
                  ) : (
                    sortedHomilies.map((h) => {
                      const isKnown = eligibleHomilyPriests.some((p) => p.name === h.priest);
                      const hasTbd = h.priest.trim() === 'T.B.D.';
                      const opts =
                        isKnown || hasTbd || !h.priest
                          ? eligibleHomilyPriests
                          : [
                              ...eligibleHomilyPriests,
                              { id: `cur-${h.id}`, name: h.priest, active: true, needsAcolyte: true },
                            ];
                      const isIsoDate = /^\d{4}-\d{2}-\d{2}$/.test(h.date.trim());
                      return (
                        <div key={h.id} className="group grid grid-cols-12 items-center py-[1px]">
                          <div className="col-span-5 font-bold text-left tabular-nums">
                            {!readOnly && onChangeHomilyDate && isIsoDate ? (
                              <label className="relative inline-flex items-center cursor-pointer">
                                <span className="hover:underline">
                                  {formatHomilyDateLabel(h.date, activeSheetLang)}
                                </span>
                                <input
                                  type="date"
                                  aria-label={`Homily date ${formatHomilyDateLabel(h.date, activeSheetLang)}`}
                                  value={h.date}
                                  min={schedule.startDate}
                                  onChange={(e) => {
                                    if (e.target.value) onChangeHomilyDate(h.id, e.target.value);
                                  }}
                                  className="no-print absolute inset-0 opacity-0 cursor-pointer"
                                />
                              </label>
                            ) : (
                              <span>{formatHomilyDateLabel(h.date, activeSheetLang)}</span>
                            )}
                          </div>
                          <div className="col-span-7 flex items-center gap-1 min-w-0">
                            <select
                              aria-label={`Homily ${formatHomilyDateLabel(h.date, activeSheetLang)}`}
                              value={h.priest}
                              disabled={readOnly}
                              onChange={(e) => onChangeHomilyPriest(h.id, e.target.value)}
                              className={`print:hidden w-full bg-transparent border px-1 py-0.5 text-[16px] ${sheetTextColorCls} focus:outline-none appearance-none ${selectInteractiveCls}`}
                            >
                              <option value=""> </option>
                              {opts.map((p) => (
                                <option key={p.id} value={p.name}>
                                  {p.name}
                                </option>
                              ))}
                              <option value="T.B.D.">T.B.D.</option>
                            </select>
                            <span
                              className={`hidden print:inline-block w-full px-1 py-0.5 text-[16px] ${sheetTextColorCls}`}
                            >
                              {h.priest}
                            </span>
                            {!readOnly && onRemoveHomily && (
                              <button
                                type="button"
                                aria-label={`Remove homily ${formatHomilyDateLabel(h.date)}`}
                                onClick={() => onRemoveHomily(h.id)}
                                className="no-print opacity-0 group-hover:opacity-100 focus:opacity-100 text-slate-400 hover:text-rose-600 text-xs font-sans px-1 transition-opacity shrink-0"
                              >
                                ×
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Altar Servers */}
                <div className="space-y-3 text-[16px]">
                  <div className="text-left text-[19px] font-bold underline underline-offset-4 decoration-[1.25px]">
                    {lbl.altarServers}
                  </div>

                  <div className="space-y-0.5">
                    <div className="text-[18px] font-bold pb-1 underline underline-offset-4 decoration-[1.25px]">
                      {lbl.community}
                    </div>
                    {(
                      [
                        { key: 'server1', label: lbl.server1, value: schedule.altarServers.server1 },
                        { key: 'server2', label: lbl.server2, value: schedule.altarServers.server2 },
                        { key: 'thurifer', label: lbl.thurifer, value: schedule.altarServers.thurifer },
                      ] as const
                    ).map((item) => (
                      <div key={item.key} className="grid grid-cols-12 items-center">
                        <span className="col-span-5 text-left font-bold">{item.label}</span>
                        <div className="col-span-7">
                          <select
                            aria-label={item.label}
                            value={item.value}
                            disabled={readOnly}
                            onChange={(e) => onChangeAltarServer(item.key, e.target.value)}
                            className={`print:hidden w-full bg-transparent border px-1 py-0.5 text-[16px] ${sheetTextColorCls} focus:outline-none appearance-none ${selectInteractiveCls}`}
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
                          <span
                            className={`hidden print:inline-block w-full px-1 py-0.5 text-[16px] ${sheetTextColorCls}`}
                          >
                            {item.value.trim() ? formatSheetName(item.value) : ''}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Gifts */}
                <div className="space-y-0.5 text-[16px]">
                  <div className="grid grid-cols-12 items-center">
                    <span className="col-span-5 text-left font-bold text-[18px]">
                      <span className="underline underline-offset-4 decoration-[1.25px]">{lbl.gifts}</span>
                    </span>
                    <div className="col-span-7">
                      <select
                        aria-label="Gifts 1"
                        value={schedule.gifts[0]}
                        disabled={readOnly}
                        onChange={(e) => onChangeGift(0, e.target.value)}
                        className={`print:hidden w-full bg-transparent border px-1 py-0.5 text-[16px] ${sheetTextColorCls} focus:outline-none appearance-none ${selectInteractiveCls}`}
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
                      <span
                        className={`hidden print:inline-block w-full px-1 py-0.5 text-[16px] ${sheetTextColorCls}`}
                      >
                        {schedule.gifts[0]?.trim() ? formatSheetName(schedule.gifts[0]) : ''}
                      </span>
                    </div>
                  </div>
                  <div className="grid grid-cols-12 items-center">
                    <span className="col-span-5" />
                    <div className="col-span-7">
                      <select
                        aria-label="Gifts 2"
                        value={schedule.gifts[1]}
                        disabled={readOnly}
                        onChange={(e) => onChangeGift(1, e.target.value)}
                        className={`print:hidden w-full bg-transparent border px-1 py-0.5 text-[16px] ${sheetTextColorCls} focus:outline-none appearance-none ${selectInteractiveCls}`}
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
                      <span
                        className={`hidden print:inline-block w-full px-1 py-0.5 text-[16px] ${sheetTextColorCls}`}
                      >
                        {schedule.gifts[1]?.trim() ? formatSheetName(schedule.gifts[1]) : ''}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Cross-Bearer */}
                <div className="space-y-1 text-[16px]">
                  <div className="flex items-center gap-3 pb-1">
                    <span className="text-[19px] font-bold text-left underline underline-offset-4 decoration-[1.25px]">
                      {lbl.crossBearer}
                    </span>
                    {!readOnly && onAddExtraCrossBearer && (
                      <button
                        type="button"
                        onClick={() => onAddExtraCrossBearer(schedule.startDate, '')}
                        className="no-print text-[11px] font-sans font-medium text-indigo-700 hover:text-indigo-900 hover:underline px-1.5 py-0.5 rounded"
                      >
                        {tb.addDate}
                      </button>
                    )}
                  </div>
                  {localizedSundays.map((sunLabel, idx) => {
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
                        <span className="col-span-5 font-bold text-left tabular-nums">{sunLabel}</span>
                        <div className="col-span-7">
                          <select
                            aria-label={`Cross-Bearer ${sunLabel}`}
                            value={val}
                            disabled={readOnly}
                            onChange={(e) => onChangeCrossBearer(idx as 0 | 1, e.target.value)}
                            className={`print:hidden w-full bg-transparent border px-1 py-0.5 text-[16px] ${sheetTextColorCls} focus:outline-none appearance-none ${selectInteractiveCls}`}
                          >
                            <option value=""> </option>
                            {opts.map((b) => (
                              <option key={b.id} value={b.name}>
                                {formatSheetName(b.name)}
                              </option>
                            ))}
                          </select>
                          <span
                            className={`hidden print:inline-block w-full px-1 py-0.5 text-[16px] ${sheetTextColorCls}`}
                          >
                            {val.trim() ? formatSheetName(val) : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                  {extraCrossBearers.map((entry) => {
                    const isIsoDate = /^\d{4}-\d{2}-\d{2}$/.test(entry.date.trim());
                    const opts = activeBrothers.filter(
                      (b) =>
                        b.name === entry.brother ||
                        (isEligibleForDropdown(b, entry.brother) &&
                          !findAssignmentConflict(
                            schedule,
                            { section: 'crossBearer', index: 0 },
                            b.name,
                            rules,
                            brothers,
                            chapels,
                          )),
                    );
                    return (
                      <div key={entry.id} className="group grid grid-cols-12 items-center py-[1px]">
                        <div className="col-span-5 font-bold text-left tabular-nums">
                          {!readOnly && onChangeExtraCrossBearerDate && isIsoDate ? (
                            <label className="relative inline-flex items-center cursor-pointer">
                              <span className="hover:underline">
                                {formatHomilyDateLabel(entry.date, activeSheetLang)}
                              </span>
                              <input
                                type="date"
                                aria-label={`Cross-Bearer feast date ${formatHomilyDateLabel(entry.date, activeSheetLang)}`}
                                value={entry.date}
                                onChange={(e) => {
                                  if (e.target.value)
                                    onChangeExtraCrossBearerDate(entry.id, e.target.value);
                                }}
                                className="no-print absolute inset-0 opacity-0 cursor-pointer"
                              />
                            </label>
                          ) : (
                            <span>{formatHomilyDateLabel(entry.date, activeSheetLang)}</span>
                          )}
                        </div>
                        <div className="col-span-7 flex items-center gap-1 min-w-0">
                          <select
                            aria-label={`Cross-Bearer ${formatHomilyDateLabel(entry.date, activeSheetLang)}`}
                            value={entry.brother}
                            disabled={readOnly}
                            onChange={(e) =>
                              onChangeExtraCrossBearerBrother?.(entry.id, e.target.value)
                            }
                            className={`print:hidden w-full bg-transparent border px-1 py-0.5 text-[16px] ${sheetTextColorCls} focus:outline-none appearance-none ${selectInteractiveCls}`}
                          >
                            <option value=""> </option>
                            {opts.map((b) => (
                              <option key={b.id} value={b.name}>
                                {formatSheetName(b.name)}
                              </option>
                            ))}
                          </select>
                          <span
                            className={`hidden print:inline-block w-full px-1 py-0.5 text-[16px] ${sheetTextColorCls}`}
                          >
                            {entry.brother.trim() ? formatSheetName(entry.brother) : ''}
                          </span>
                          {!readOnly && onRemoveExtraCrossBearer && (
                            <button
                              type="button"
                              aria-label={`Remove Cross-Bearer ${formatHomilyDateLabel(entry.date)}`}
                              onClick={() => onRemoveExtraCrossBearer(entry.id)}
                              className="no-print opacity-0 group-hover:opacity-100 focus:opacity-100 text-slate-400 hover:text-rose-600 text-xs font-sans px-1 transition-opacity shrink-0"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Eucharistic Hour */}
                <div className="space-y-1 text-[16px]">
                  <div className="text-[19px] font-bold text-left pb-1 underline underline-offset-4 decoration-[1.25px]">
                    {lbl.eucharisticHour}
                  </div>
                  {localizedThursdays.map((thuLabel, idx) => {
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
                    const isCustomLabel =
                      Boolean(val.trim()) &&
                      val !== 'T.B.D.' &&
                      !eucharisticCandidates.some((b) => b.name === val);
                    return (
                      <div key={thuLabel} className="grid grid-cols-12 items-center py-[1px]">
                        <span className="col-span-5 font-bold text-left tabular-nums">{thuLabel}</span>
                        <div className="col-span-7">
                          <select
                            aria-label={`Eucharistic Hour ${thuLabel}`}
                            value={val}
                            disabled={readOnly}
                            onChange={(e) =>
                              onChangeEucharisticHour(idx as 0 | 1, e.target.value)
                            }
                            className={`print:hidden w-full bg-transparent border px-1 py-0.5 text-[16px] ${sheetTextColorCls} focus:outline-none appearance-none ${selectInteractiveCls} ${
                              isCustomLabel ? 'font-bold italic' : ''
                            }`}
                          >
                            <option value=""> </option>
                            {isCustomLabel && <option value={val}>{val}</option>}
                            {opts.map((b) => (
                              <option key={b.id} value={b.name}>
                                {formatSheetName(b.name)}
                              </option>
                            ))}
                            <option value="T.B.D.">T.B.D.</option>
                          </select>
                          <span
                            className={`hidden print:inline-block w-full px-1 py-0.5 text-[16px] ${sheetTextColorCls} ${
                              isCustomLabel ? 'font-bold italic' : ''
                            }`}
                          >
                            {val.trim()
                              ? isCustomLabel || val === 'T.B.D.'
                                ? val
                                : formatSheetName(val)
                              : ''}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
            </div>

            <div className="col-span-6 space-y-5">
              <div className="text-left text-[19px] font-bold pb-1 underline underline-offset-4 decoration-[1.25px]">
                {lbl.readers}
              </div>

              <div className="space-y-4">
                <div className="space-y-0.5 text-[16px] pt-4">
                  {lit.currentWeekDays.map((day, idx) => {
                    const val = schedule.readers?.[idx] ?? '';
                    const customDayLabel = schedule.readerDayLabels?.[idx]?.trim();
                    const opts = getDropdownOptions(
                      activeBrothers,
                      val,
                      { section: 'reader', dayIndex: idx },
                      idx,
                    );
                    const val2 = idx === 6 ? week1SundaySecondVal : '';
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
                          <span className="w-[106px] shrink-0 font-bold text-left leading-tight">
                            {customDayLabel
                              ? translateWeekdayLabel(customDayLabel, activeSheetLang)
                              : getWeekdayNameLocalized(idx, activeSheetLang)}
                          </span>
                          <span className="w-[26px] shrink-0 font-bold text-center tabular-nums">
                            {day.dayNumber}
                          </span>
                          <div className="flex-1 min-w-0">
                            <select
                              aria-label={`Reader ${customDayLabel || day.dayNameEn} ${day.dayNumber}`}
                              value={val}
                              disabled={readOnly}
                              onChange={(e) => onChangeReader(idx, e.target.value)}
                              className={`print:hidden w-full bg-transparent border px-1 py-0.5 text-[16px] ${sheetTextColorCls} focus:outline-none appearance-none ${selectInteractiveCls} ${
                                val.trim() && !opts.some((opt) => opt.brother.name === val) ? 'italic' : ''
                              }`}
                            >
                              <option value=""> </option>
                              {val.trim() && !opts.some((opt) => opt.brother.name === val) && (
                                <option value={val}>{formatReaderDisplayLabel(val, idx)}</option>
                              )}
                              {opts.map((opt) => (
                                <option key={opt.brother.id} value={opt.brother.name}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                            <span
                              className={`hidden print:inline-block w-full px-1 py-0.5 text-[16px] ${sheetTextColorCls} ${
                                val.trim() && !opts.some((opt) => opt.brother.name === val) ? 'italic' : ''
                              }`}
                            >
                              {val.trim() ? formatReaderDisplayLabel(formatSheetName(val), idx) : ''}
                            </span>
                          </div>
                        </div>
                        {idx === 6 && (
                          <div className="flex items-center gap-2 py-[1px]">
                            <span className="w-[106px] shrink-0" />
                            <span className="w-[26px] shrink-0" />
                            <div className="flex-1 min-w-0 flex items-center gap-1">
                              <select
                                aria-label="Reader Sunday 2nd"
                                title="Sunday 2nd reader — Reads Prayers of the Faithful"
                                value={val2}
                                disabled={readOnly}
                                onChange={(e) => onChangeReader(7, e.target.value)}
                                className={`print:hidden w-full bg-transparent border px-1 py-0.5 text-[16px] ${sheetTextColorCls} focus:outline-none appearance-none ${selectInteractiveCls}`}
                              >
                                <option value=""> </option>
                                {val2.trim() && !opts2.some((opt) => opt.brother.name === val2) && (
                                  <option value={val2}>{formatSheetName(val2)}</option>
                                )}
                                {opts2.map((opt) => (
                                  <option key={opt.brother.id} value={opt.brother.name}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <span
                                className={`hidden print:inline-block w-full px-1 py-0.5 text-[16px] ${sheetTextColorCls}`}
                              >
                                {val2.trim() ? formatSheetName(val2) : ''}
                              </span>
                              {!readOnly && !val2 && (
                                <span className="no-print text-[11px] font-sans text-slate-400 pointer-events-none select-none shrink-0 pr-1">
                                  {tb.sunday2nd}
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Week 1 Prayers of the Faithful */}
                <div className="flex items-center gap-4 text-[16px]">
                  <span className="font-bold text-left shrink-0">{lbl.prayersOfFaithful}</span>
                  <span
                    className="font-normal text-left whitespace-nowrap"
                    title="Sunday 2nd reader"
                  >
                    {week1SundaySecondVal.trim() ? formatSheetName(week1SundaySecondVal) : ''}
                  </span>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-0.5 text-[16px] pt-1">
                  {lit.nextWeekDays.map((day, idx) => {
                    const val = schedule.prayersOfTheFaithful?.[idx] ?? '';
                    const customDayLabel = schedule.nextReaderDayLabels?.[idx]?.trim();
                    const opts = getDropdownOptions(
                      activeBrothers,
                      val,
                      { section: 'prayersOfTheFaithful', dayIndex: idx },
                      idx,
                    );
                    return (
                      <div key={day.isoDate}>
                        <div className="flex items-center gap-2 py-[1px]">
                          <span className="w-[106px] shrink-0 font-bold text-left leading-tight">
                            {customDayLabel
                              ? translateWeekdayLabel(customDayLabel, activeSheetLang)
                              : getWeekdayNameLocalized(idx, activeSheetLang)}
                          </span>
                          <span className="w-[26px] shrink-0 font-bold text-center tabular-nums">
                            {day.dayNumber}
                          </span>
                          <div className="flex-1 min-w-0">
                            <select
                              aria-label={`Next week reader ${customDayLabel || day.dayNameEn} ${day.dayNumber}`}
                              value={val}
                              disabled={readOnly}
                              onChange={(e) => onChangePrayersOfTheFaithful(idx, e.target.value)}
                              className={`print:hidden w-full bg-transparent border px-1 py-0.5 text-[16px] ${sheetTextColorCls} focus:outline-none appearance-none ${selectInteractiveCls} ${
                                val.trim() && !opts.some((opt) => opt.brother.name === val) ? 'italic' : ''
                              }`}
                            >
                              <option value=""> </option>
                              {val.trim() && !opts.some((opt) => opt.brother.name === val) && (
                                <option value={val}>{formatReaderDisplayLabel(val, idx)}</option>
                              )}
                              {opts.map((opt) => (
                                <option key={opt.brother.id} value={opt.brother.name}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                            <span
                              className={`hidden print:inline-block w-full px-1 py-0.5 text-[16px] ${sheetTextColorCls} ${
                                val.trim() && !opts.some((opt) => opt.brother.name === val) ? 'italic' : ''
                              }`}
                            >
                              {val.trim() ? formatReaderDisplayLabel(formatSheetName(val), idx) : ''}
                            </span>
                          </div>
                        </div>
                        {idx === 6 && (
                          <div className="flex items-center gap-2 py-[1px]">
                            <span className="w-[106px] shrink-0" />
                            <span className="w-[26px] shrink-0" />
                            <div className="flex-1 min-w-0 flex items-center gap-1">
                              <select
                                aria-label="Next week Sunday 2nd reader"
                                title="Next week Sunday 2nd reader — Prayers of the Faithful"
                                value={week2SundaySecondVal}
                                disabled={readOnly}
                                onChange={(e) => onChangePrayersOfTheFaithful(7, e.target.value)}
                                className={`print:hidden w-full bg-transparent border px-1 py-0.5 text-[16px] ${sheetTextColorCls} focus:outline-none appearance-none ${selectInteractiveCls}`}
                              >
                                <option value=""> </option>
                                {week2SundaySecondVal.trim() &&
                                  !week2SundaySecondOpts.some(
                                    (opt) => opt.brother.name === week2SundaySecondVal,
                                  ) && (
                                    <option value={week2SundaySecondVal}>
                                      {formatSheetName(week2SundaySecondVal)}
                                    </option>
                                  )}
                                {week2SundaySecondOpts.map((opt) => (
                                  <option key={opt.brother.id} value={opt.brother.name}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                              <span
                                className={`hidden print:inline-block w-full px-1 py-0.5 text-[16px] ${sheetTextColorCls}`}
                              >
                                {week2SundaySecondVal.trim()
                                  ? formatSheetName(week2SundaySecondVal)
                                  : ''}
                              </span>
                              {!readOnly && !week2SundaySecondVal && (
                                <span className="no-print text-[11px] font-sans text-slate-400 pointer-events-none select-none shrink-0 pr-1">
                                  {tb.sunday2nd}
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Week 2 Prayers of the Faithful */}
                <div className="flex items-center gap-4 text-[16px]">
                  <span className="font-bold text-left shrink-0">{lbl.prayersOfFaithful}</span>
                  <span
                    className="font-normal text-left whitespace-nowrap"
                    title="Next week Sunday 2nd reader"
                  >
                    {week2SundaySecondVal.trim() ? formatSheetName(week2SundaySecondVal) : ''}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Notes + Bottom Motto */}
          <div className="pt-4 space-y-2 text-center">
            <div className="text-[19px] font-bold">
              {lbl.notes}
            </div>
            <textarea
              aria-label="Notes"
              rows={Math.max(3, displayNotes.split('\n').length + 1)}
              value={showTranslatedView && language !== originalLang ? displayNotes : schedule.notes}
              readOnly={readOnly || (showTranslatedView && language !== originalLang)}
              onChange={(e) => {
                if (showTranslatedView && language !== originalLang) return;
                onChangeNotes(e.target.value);
              }}
              className={`print:hidden w-full text-center text-[17px] leading-relaxed ${sheetTextColorCls} bg-transparent border border-transparent focus:outline-none resize-none ${
                readOnly || (showTranslatedView && language !== originalLang)
                  ? 'cursor-default'
                  : 'hover:border-slate-200 focus:border-slate-400'
              }`}
            />
            <div
              className={`hidden print:block w-full text-center text-[17px] leading-relaxed ${sheetTextColorCls} whitespace-pre-wrap`}
            >
              {displayNotes}
            </div>
            <p className="text-[14px] font-bold pt-2 text-center">
              {sExp.mottoBottom}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
