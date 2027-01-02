import {
  BookOpen,
  Calendar,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Flame,
  Layers,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { ChangeEvent, useMemo, useRef, useState } from 'react';
import {
  isLcNotableDay,
  LC_CALENDAR_MONTHS,
  LC_CALENDAR_PDF_PATH,
  LcCalendarMonth,
} from '../data/lcCalendar2027';
import {
  CALENDAR_UI_EXTRA,
  formatCalendarMonthLabel,
  formatCalendarWeekday,
} from '../i18n/dynamicDisplayTranslate';
import { EXTRA_UI_STRINGS } from '../i18n/extraStrings';
import { useI18n } from '../i18n/I18nContext';
import { LiturgicalColor } from '../types/liturgy';
import {
  CalendarMergeMode,
  exportMergedCalendarIcs,
  exportMergedCalendarJson,
  MergedCalendarDay,
  StoredCalendarDataset,
} from '../utils/calendarMerge';
import { addDays, formatIsoDate, getMondayOfWeek, parseIsoDate } from '../utils/liturgicalCalendar';

interface CongregationCalendarViewProps {
  activeStartDate: string;
  onSelectWeek: (isoDate: string) => void;
  mergedMonths?: LcCalendarMonth[];
  primaryCustom?: StoredCalendarDataset | null;
  secondary?: StoredCalendarDataset | null;
  secondaryEnabled?: boolean;
  mergeMode?: CalendarMergeMode;
  isLoadingSecondary?: boolean;
  calendarStatusMessage?: string | null;
  onUpdatePrimaryCalendar?: (file: File) => void;
  onResetPrimaryCalendar?: () => void;
  onUpdateSecondaryCalendar?: (file: File) => void;
  onLoadFullBasicArchive?: () => void;
  onToggleSecondaryEnabled?: () => void;
  onClearSecondaryCalendar?: () => void;
  onChangeMergeMode?: (mode: CalendarMergeMode) => void;
}

type DayFilter = 'all' | 'feasts' | 'latin' | 'devotions' | 'rubrics';

const COLOR_DOT: Record<LiturgicalColor, string> = {
  violet: 'bg-purple-700',
  rose: 'bg-rose-400',
  white: 'bg-amber-100 border border-slate-300',
  green: 'bg-emerald-600',
  red: 'bg-red-600',
};

export function CongregationCalendarView({
  activeStartDate,
  onSelectWeek,
  mergedMonths = LC_CALENDAR_MONTHS,
  primaryCustom = null,
  secondary = null,
  secondaryEnabled = true,
  mergeMode = 'merge',
  isLoadingSecondary = false,
  calendarStatusMessage = null,
  onUpdatePrimaryCalendar,
  onResetPrimaryCalendar,
  onUpdateSecondaryCalendar,
  onLoadFullBasicArchive,
  onToggleSecondaryEnabled,
  onClearSecondaryCalendar,
  onChangeMergeMode,
}: CongregationCalendarViewProps) {
  const { t, language } = useI18n();
  const calSimple = EXTRA_UI_STRINGS[language].calendarSimple;
  const calX = CALENDAR_UI_EXTRA[language];
  const months = mergedMonths.length > 0 ? mergedMonths : LC_CALENDAR_MONTHS;

  const initialYm = useMemo(() => {
    const ym = activeStartDate.slice(0, 7);
    if (months.some((m) => m.yearMonth === ym)) return ym;
    if (months.some((m) => m.yearMonth === '2026-12')) return '2026-12';
    return months[0]?.yearMonth ?? '2026-12';
  }, [activeStartDate, months]);

  const [selectedYm, setSelectedYm] = useState<string>(initialYm);
  const [filter, setFilter] = useState<DayFilter>('all');
  const [search, setSearch] = useState('');
  const [mergePanelOpen, setMergePanelOpen] = useState(false);
  const [showDirectives, setShowDirectives] = useState(false);
  const [showMergeHelp, setShowMergeHelp] = useState(false);
  const [expandedDayIso, setExpandedDayIso] = useState<Record<string, boolean>>({});
  const cal1InputRef = useRef<HTMLInputElement | null>(null);
  const cal2InputRef = useRef<HTMLInputElement | null>(null);

  const monthObj =
    months.find((m) => m.yearMonth === selectedYm) ??
    months.find((m) => m.yearMonth === initialYm) ??
    months[0];

  const activeEndDate = useMemo(() => {
    const mon = getMondayOfWeek(parseIsoDate(activeStartDate));
    return formatIsoDate(addDays(mon, 6));
  }, [activeStartDate]);

  const monthDisplayLabel = (m: LcCalendarMonth) =>
    formatCalendarMonthLabel(m.yearMonth, language, false);

  const monthShortLabel = (m: LcCalendarMonth) =>
    formatCalendarMonthLabel(m.yearMonth, language, true);

  const filteredDays = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (monthObj.days as MergedCalendarDay[]).filter((d) => {
      if (filter === 'feasts') {
        const isMajor =
          d.isFeastday ||
          d.rank === 'solemnity' ||
          d.rank === 'lc_solemnity' ||
          d.rank === 'feast' ||
          d.rank === 'triduum';
        if (!isMajor) return false;
      } else if (filter === 'latin') {
        if (!d.cmLatin && !d.cmLatinOptional && !d.cmSolemnMass && !d.threeReadingsOrSequence) {
          return false;
        }
      } else if (filter === 'devotions') {
        const hasDevotion =
          d.litanyOfSacredHeart ||
          d.sacredHeartFirstFriday ||
          d.devotionalRenewalOfVows ||
          d.consecrationAndAnthem ||
          d.plenaryIndulgence ||
          Boolean(d.middayHymn) ||
          Boolean(d.flowersOrganNote) ||
          d.fastAndAbstinence ||
          d.noAbstinence;
        if (!hasDevotion) return false;
      } else if (filter === 'rubrics') {
        const hasRubrics =
          Boolean(d.secondaryDescriptions?.length) ||
          Boolean(d.candles) ||
          Boolean(d.mealAntiphon) ||
          Boolean(d.eucharisticPrayer);
        if (!hasRubrics) return false;
      }

      if (!q) return true;
      const haystack = [
        d.title,
        d.dateIso,
        d.middayHymn ?? '',
        d.flowersOrganNote ?? '',
        d.candles ?? '',
        d.mealAntiphon ?? '',
        d.complineAntiphon ?? '',
        d.eucharisticPrayer ?? '',
        d.preface ?? '',
        ...(d.notes ?? []),
        ...(d.deceasedLc ?? []),
        ...(d.secondaryTitles ?? []),
        ...(d.secondaryDescriptions?.map((x) => `${x.title} ${x.description}`) ?? []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [monthObj, filter, search]);

  const handleFileChange = (
    e: ChangeEvent<HTMLInputElement>,
    cb?: (file: File) => void,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && cb) cb(file);
  };

  const renderBadges = (d: MergedCalendarDay) => {
    const badges: Array<{ label: string; tone: string }> = [];
    if (d.sources?.includes('secondary') && !d.sources?.includes('primary')) {
      badges.push({
        label: t.calendar.sourceCal2,
        tone: 'bg-sky-50 text-sky-800 border-sky-200',
      });
    }
    if (d.isHolyDay) {
      badges.push({
        label: t.calendar.holyDayLabel,
        tone: 'bg-rose-50 text-rose-800 border-rose-200',
      });
    }
    if (d.isFeastday) {
      badges.push({
        label: d.feastScope ? `${calX.feastday} (${d.feastScope})` : calX.feastday,
        tone: 'bg-indigo-50 text-indigo-800 border-indigo-200',
      });
    } else if (d.rank === 'lc_solemnity' || d.rank === 'solemnity') {
      badges.push({
        label: d.rank === 'lc_solemnity' ? calX.lcSolemnity : calX.solemnity,
        tone: 'bg-indigo-50 text-indigo-800 border-indigo-200',
      });
    }
    if (d.candles) {
      badges.push({
        label: `${t.calendar.candlesLabel}: ${d.candles}`,
        tone: 'bg-amber-50 text-amber-800 border-amber-200',
      });
    }
    if (d.hasIncense) {
      badges.push({
        label: t.calendar.incenseLabel,
        tone: 'bg-orange-50 text-orange-800 border-orange-200',
      });
    }
    if (d.cmLatin) {
      badges.push({ label: calX.cmLatin, tone: 'bg-amber-50 text-amber-800 border-amber-200' });
    } else if (d.cmLatinOptional) {
      badges.push({ label: calX.cmLatinOpt, tone: 'bg-amber-50 text-amber-800 border-amber-200' });
    } else if (d.cmSolemnMass) {
      badges.push({ label: calX.cmSolemn, tone: 'bg-amber-50 text-amber-800 border-amber-200' });
    }
    if (d.threeReadingsOrSequence) {
      badges.push({ label: calX.threeReadings, tone: 'bg-rose-50 text-rose-800 border-rose-200' });
    }
    if (d.devotionalRenewalOfVows) {
      badges.push({ label: calX.vowRenewal, tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' });
    }
    if (d.consecrationAndAnthem) {
      badges.push({ label: calX.consecration, tone: 'bg-slate-100 text-slate-700 border-slate-200' });
    }
    if (d.litanyOfSacredHeart) {
      badges.push({ label: calX.litanies, tone: 'bg-slate-100 text-slate-700 border-slate-200' });
    }
    if (d.sacredHeartFirstFriday) {
      badges.push({ label: calX.firstFriday, tone: 'bg-slate-100 text-slate-700 border-slate-200' });
    }
    if (d.fastAndAbstinence) {
      badges.push({ label: calX.fastAbstinence, tone: 'bg-purple-50 text-purple-800 border-purple-200' });
    }
    if (d.noAbstinence) {
      badges.push({ label: calX.noAbstinence, tone: 'bg-slate-50 text-slate-600 border-slate-200' });
    }
    if (d.plenaryIndulgence) {
      badges.push({ label: calX.plenaryIndulgence, tone: 'bg-slate-50 text-slate-700 border-slate-200' });
    }
    return badges;
  };

  const primaryName = primaryCustom?.sourceName ?? t.calendar.cal1Builtin;
  const secondaryName = secondary?.sourceName ?? null;

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 sm:p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <h1 className="font-serif text-xl sm:text-2xl font-bold text-slate-900">
              {t.calendar.headerTitle}
            </h1>
            <p className="text-xs text-slate-500">{monthObj.liturgicalCycleNote}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={LC_CALENDAR_PDF_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              {t.calendar.viewOriginalPdf}
            </a>
            <a
              href={LC_CALENDAR_PDF_PATH}
              download="Calendario_Liturgico_LC_2027_NA.pdf"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              {t.calendar.downloadPdf}
            </a>
          </div>
        </div>

        {/* Months selector */}
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5 pt-2 border-t border-slate-100 max-h-48 overflow-y-auto">
          {months.map((m) => {
            const active = m.yearMonth === monthObj.yearMonth;
            const containsActiveWeek =
              activeStartDate.slice(0, 7) === m.yearMonth ||
              activeEndDate.slice(0, 7) === m.yearMonth;
            return (
              <button
                key={m.yearMonth}
                type="button"
                onClick={() => setSelectedYm(m.yearMonth)}
                className={`px-2 py-2 text-xs font-medium rounded-md border text-center transition-colors ${
                  active
                    ? 'bg-indigo-700 border-indigo-700 text-white'
                    : containsActiveWeek
                      ? 'bg-indigo-50/70 border-indigo-200 text-indigo-900 hover:bg-indigo-100/70'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {monthShortLabel(m)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dual Calendar Manager & Merge Controls (collapsed by default for simplicity) */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <button
          type="button"
          onClick={() => setMergePanelOpen((v) => !v)}
          className="w-full px-4 sm:px-5 py-3 bg-slate-50 flex items-center justify-between gap-3 text-left hover:bg-slate-100/70 transition-colors"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Layers className="w-4 h-4 text-indigo-700 shrink-0" />
            <span className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
              {t.calendar.manageMergeTitle}
            </span>
            <span className="hidden sm:inline text-xs text-slate-500 truncate">
              · {secondary && secondaryEnabled ? `${primaryName} + ${secondaryName}` : primaryName}
            </span>
          </div>
          {mergePanelOpen ? (
            <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
          )}
        </button>

        {mergePanelOpen && (
          <div className="p-4 sm:p-5 space-y-4">
            <input
              ref={cal1InputRef}
              type="file"
              accept=".ics,.txt,.json,text/calendar,text/plain,application/json"
              className="hidden"
              onChange={(e) => handleFileChange(e, onUpdatePrimaryCalendar)}
            />
            <input
              ref={cal2InputRef}
              type="file"
              accept=".ics,.txt,.json,text/calendar,text/plain,application/json"
              className="hidden"
              onChange={(e) => handleFileChange(e, onUpdateSecondaryCalendar)}
            />

            {calendarStatusMessage && (
              <div className="px-3 py-2 text-xs font-medium text-indigo-900 bg-indigo-50 border border-indigo-200 rounded-md flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{calendarStatusMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Calendar 1 Card */}
              <div className="border border-slate-200 rounded-lg p-3.5 space-y-2.5 bg-slate-50/40">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
                      {t.calendar.cal1Label}
                    </div>
                    <div className="text-xs font-semibold text-slate-900 truncate mt-0.5">
                      {primaryName}
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {primaryCustom
                        ? `${primaryCustom.eventCount} · ${primaryCustom.rangeStart} → ${primaryCustom.rangeEnd}`
                        : '2026-12-01 → 2027-11-30'}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => cal1InputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-indigo-200 bg-white text-indigo-800 hover:bg-indigo-50 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {t.calendar.updateCal1}
                  </button>
                  {primaryCustom && onResetPrimaryCalendar && (
                    <button
                      type="button"
                      onClick={onResetPrimaryCalendar}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
                    >
                      <RefreshCw className="w-3 h-3" />
                      {t.calendar.resetCal1}
                    </button>
                  )}
                </div>
              </div>

              {/* Calendar 2 Card */}
              <div className="border border-slate-200 rounded-lg p-3.5 space-y-2.5 bg-slate-50/40">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-teal-700">
                      {t.calendar.cal2Label}
                    </div>
                    <div className="text-xs font-semibold text-slate-900 truncate mt-0.5">
                      {isLoadingSecondary
                        ? calX.loadingBasic
                        : secondaryName ?? t.calendar.cal2Builtin}
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {secondary
                        ? `${secondary.eventCount} · ${secondary.rangeStart} → ${secondary.rangeEnd}`
                        : '—'}
                    </div>
                  </div>
                  {secondary && onToggleSecondaryEnabled && (
                    <button
                      type="button"
                      onClick={onToggleSecondaryEnabled}
                      className={`px-2 py-1 text-[11px] font-semibold rounded border transition-colors shrink-0 ${
                        secondaryEnabled
                          ? 'bg-teal-50 text-teal-800 border-teal-200'
                          : 'bg-white text-slate-500 border-slate-200'
                      }`}
                    >
                      {secondaryEnabled ? t.calendar.toggleCal2On : t.calendar.toggleCal2Off}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => cal2InputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-teal-200 bg-white text-teal-800 hover:bg-teal-50 transition-colors"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {t.calendar.updateCal2}
                  </button>
                  {onLoadFullBasicArchive && (
                    <button
                      type="button"
                      disabled={isLoadingSecondary}
                      onClick={onLoadFullBasicArchive}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3 h-3 ${isLoadingSecondary ? 'animate-spin' : ''}`} />
                      {t.calendar.loadFullBasic}
                    </button>
                  )}
                  {secondary && onClearSecondaryCalendar && (
                    <button
                      type="button"
                      onClick={onClearSecondaryCalendar}
                      className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-500 hover:text-rose-700 hover:border-rose-200 transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                      {t.calendar.clearCal2}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Merge mode & export row */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-slate-600 mr-1">
                  {t.calendar.mergeModeLabel}:
                </span>
                {(
                  [
                    { id: 'merge', label: t.calendar.modeMerge },
                    { id: 'prefer_secondary', label: t.calendar.modePrefer2 },
                    { id: 'primary_only', label: t.calendar.modeOnly1 },
                    { id: 'secondary_only', label: t.calendar.modeOnly2 },
                  ] as Array<{ id: CalendarMergeMode; label: string }>
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onChangeMergeMode?.(mode.id)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                      mergeMode === mode.id
                        ? 'bg-indigo-700 border-indigo-700 text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => exportMergedCalendarJson(months, primaryName, secondaryName)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t.calendar.exportJson}
                </button>
                <button
                  type="button"
                  onClick={() => exportMergedCalendarIcs(months)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  {t.calendar.exportIcs}
                </button>
              </div>
            </div>
            {/* Concise active mode explanation + optional 3-step guide */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 bg-slate-50 border border-slate-100 rounded-md px-3 py-2">
              <span>
                {mergeMode === 'merge'
                  ? calSimple.modeMergeHint
                  : mergeMode === 'prefer_secondary'
                    ? calSimple.modePrefer2Hint
                    : mergeMode === 'primary_only'
                      ? calSimple.modeOnly1Hint
                      : calSimple.modeOnly2Hint}
              </span>
              <button
                type="button"
                onClick={() => setShowMergeHelp((v) => !v)}
                className="font-semibold text-indigo-700 hover:text-indigo-900 whitespace-nowrap"
              >
                {showMergeHelp ? calSimple.hideHowItWorks : calSimple.showHowItWorks}
              </button>
            </div>
            {showMergeHelp && (
              <div className="bg-indigo-50/50 border border-indigo-100 rounded-md px-3.5 py-2.5 text-xs text-slate-700 space-y-1">
                <ul className="list-disc pl-4 space-y-1">
                  <li>{calSimple.step1}</li>
                  <li>{calSimple.step2}</li>
                  <li>{calSimple.step3}</li>
                </ul>
                <p className="text-[11px] text-slate-500 pt-1">{t.calendar.uploadTwoHint}</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Seasonal Directives (collapsible so the calendar days stay front and center) */}
      {monthObj.directives.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <button
            type="button"
            onClick={() => setShowDirectives((v) => !v)}
            className="w-full px-4 sm:px-5 py-2.5 flex items-center justify-between gap-2 text-xs font-medium text-indigo-800 hover:bg-indigo-50/50 transition-colors"
          >
            <span className="inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 shrink-0" />
              {showDirectives
                ? calX.hideDirectives
                : `${calX.showDirectives} (${monthObj.directives.length})`}
            </span>
            {showDirectives ? (
              <ChevronUp className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 shrink-0" />
            )}
          </button>
          {showDirectives && (
            <div className="px-4 sm:px-5 pb-4 pt-1 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
              {monthObj.directives.map((block) => (
                <div key={block.title} className="space-y-1.5">
                  <h2 className="text-xs font-semibold uppercase tracking-wide text-indigo-800">
                    {block.title}
                  </h2>
                  <ul className="space-y-1 text-xs text-slate-600 leading-relaxed list-disc pl-4">
                    {block.items.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: `${t.calendar.filterAll} (${monthObj.days.length})` },
              { id: 'feasts', label: t.calendar.filterFeasts },
              { id: 'latin', label: t.calendar.filterLatin },
              { id: 'devotions', label: t.calendar.filterDevotions },
              { id: 'rubrics', label: t.calendar.filterBasicDetails },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                filter === f.id
                  ? 'bg-slate-900 border-slate-900 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t.calendar.searchPlaceholder}
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600 focus:bg-white"
          />
        </div>
      </div>

      {/* Month Days List */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            {monthDisplayLabel(monthObj)}
          </h2>
          <span className="text-xs text-slate-500">
            {t.calendar.showingDays} {filteredDays.length} / {monthObj.days.length}
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredDays.map((day) => {
            const isInActiveWeek =
              day.dateIso >= activeStartDate && day.dateIso <= activeEndDate;
            const notable = isLcNotableDay(day) || Boolean(day.secondaryDescriptions?.length);
            const badges = renderBadges(day);
            const dayNum = day.dateIso.slice(8, 10);
            const colorLabel = t.sheetLabels.colors[day.color] ?? day.color;
            const isExpanded = Boolean(expandedDayIso[day.dateIso]);
            const hasFullRubrics = Boolean(day.secondaryDescriptions?.length);

            return (
              <div
                key={day.dateIso}
                className={`px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3 transition-colors ${
                  isInActiveWeek
                    ? 'bg-indigo-50/50'
                    : notable
                      ? 'bg-white hover:bg-slate-50/70'
                      : 'bg-slate-50/30 hover:bg-slate-50/70'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  {/* Date column */}
                  <div className="w-16 shrink-0 pt-0.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {dayNum}
                      </span>
                      <span className="text-xs text-slate-500 capitalize">
                        {formatCalendarWeekday(day.dateIso, language)}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center gap-1.5">
                      <span
                        title={colorLabel}
                        className={`inline-block w-2.5 h-2.5 rounded-full ${COLOR_DOT[day.color]}`}
                      />
                      <span className="text-[11px] text-slate-500">{colorLabel}</span>
                    </div>
                  </div>

                  {/* Celebration details */}
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-sm ${
                          day.isFeastday || day.rank === 'solemnity' || day.rank === 'lc_solemnity'
                            ? 'font-bold text-slate-900'
                            : day.rank === 'sunday' || day.rank === 'feast'
                              ? 'font-semibold text-slate-900'
                              : 'font-medium text-slate-800'
                        }`}
                      >
                        {day.title}
                      </span>
                      {isInActiveWeek && (
                        <span className="text-[11px] font-semibold text-indigo-700">
                          · {t.common.active}
                        </span>
                      )}
                    </div>

                    {badges.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {badges.map((b, idx) => (
                          <span
                            key={idx}
                            className={`px-2 py-0.5 text-[11px] font-medium rounded border ${b.tone}`}
                          >
                            {b.label}
                          </span>
                        ))}
                      </div>
                    )}

                    {(day.mealAntiphon ||
                      day.complineAntiphon ||
                      day.eucharisticPrayer ||
                      day.preface ||
                      day.middayHymn ||
                      day.flowersOrganNote ||
                      (day.notes && day.notes.length > 0)) && (
                      <div className="text-xs text-slate-600 space-y-0.5">
                        {day.flowersOrganNote && (
                          <div className="text-amber-800 font-medium">{day.flowersOrganNote}</div>
                        )}
                        {day.mealAntiphon && (
                          <div>
                            <span className="text-slate-500 font-medium">
                              {t.calendar.antiphonLabel}:
                            </span>{' '}
                            <span className="italic">{day.mealAntiphon}</span>
                          </div>
                        )}
                        {day.complineAntiphon && (
                          <div>
                            <span className="text-slate-500 font-medium">
                              {t.calendar.complineLabel}:
                            </span>{' '}
                            <span className="italic">{day.complineAntiphon}</span>
                          </div>
                        )}
                        {day.eucharisticPrayer && (
                          <div className="flex items-center gap-1 text-slate-700">
                            <Flame className="w-3 h-3 text-amber-600 shrink-0" />
                            <span>{day.eucharisticPrayer}</span>
                          </div>
                        )}
                        {day.middayHymn && (
                          <div>
                            <span className="text-slate-500">{calX.middayHymn}:</span>{' '}
                            <span className="italic">{day.middayHymn}</span>
                          </div>
                        )}
                        {day.notes?.map((n, nIdx) => (
                          <div key={nIdx}>{n}</div>
                        ))}
                      </div>
                    )}

                    {hasFullRubrics && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedDayIso((prev) => ({
                              ...prev,
                              [day.dateIso]: !prev[day.dateIso],
                            }))
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-800 hover:text-teal-950"
                        >
                          {isExpanded ? (
                            <>
                              <ChevronUp className="w-3.5 h-3.5" />
                              {t.calendar.hideDetails}
                            </>
                          ) : (
                            <>
                              <ChevronDown className="w-3.5 h-3.5" />
                              {t.calendar.showDetails} ({day.secondaryDescriptions!.length})
                            </>
                          )}
                        </button>
                        {isExpanded && (
                          <div className="mt-2 space-y-2.5">
                            {day.secondaryDescriptions!.map((sd, idx) => (
                              <div
                                key={idx}
                                className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-1"
                              >
                                <div className="text-xs font-semibold text-slate-900">
                                  {sd.title}
                                </div>
                                <pre className="whitespace-pre-wrap font-sans text-[11px] text-slate-700 leading-relaxed">
                                  {sd.description}
                                </pre>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {day.deceasedLc && day.deceasedLc.length > 0 && (
                      <div className="text-[11px] text-slate-500">
                        {calX.lcAnniversary}: {day.deceasedLc.join(' · ')}
                      </div>
                    )}
                  </div>
                </div>

                {/* Jump to week */}
                <button
                  type="button"
                  onClick={() => onSelectWeek(day.dateIso)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-indigo-700 bg-white border border-slate-200 rounded-md hover:bg-indigo-50 hover:border-indigo-200 transition-colors shrink-0 self-start"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  {t.calendar.goToWeek}
                </button>
              </div>
            );
          })}

          {filteredDays.length === 0 && (
            <div className="px-5 py-8 text-center text-xs text-slate-500">
              {t.calendar.noMatches}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
