import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  History,
  LayoutGrid,
  Lock,
  Palette,
  Pencil,
  Printer,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Undo2,
  Unlock,
  Wand2,
} from 'lucide-react';
import { ReactNode, useState } from 'react';
import {
  Brother,
  ChapelSlot,
  LiturgicalRule,
  Priest,
  ScheduleLeftSectionKey,
  SheetColumnRatio,
  SheetTextAlign,
  SpecialMassDesignConfig,
  SpecialMassDesignPreset,
  WeeklySchedule,
} from '../types/liturgy';
import { formatHomilyDateLabel, getLiturgicalWeekInfo } from '../utils/liturgicalCalendar';
import {
  findAssignmentConflict,
  formatSheetName,
  getEffectivePriestCohortMode,
  isBrotherOrdinaryForPriest,
  resolveSlotPolicy,
  sortHumanistsForEucharisticHour,
} from '../utils/schedulerEngine';
import {
  createDefaultDesignConfig,
  DEFAULT_SCHEDULE_LEFT_ORDER,
  generateOfflineLiturgicalDesign,
  getFontCssStack,
} from '../utils/specialMassDesign';
import {
  buildTemplateMatrix,
  downloadScheduleCsv,
  downloadScheduleXlsx,
  matrixToTsv,
} from '../utils/spreadsheetExport';
import {
  SpecialMassDesignEditor,
  SpecialMassFormatToolbar,
} from './SpecialMassDesignEditor';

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
  canEditDesign?: boolean;
  isGuestMode?: boolean;
  guestOwnedPresetIds?: string[];
  hasUnsavedChanges?: boolean;
  onUnlockEdit?: () => void;
  onCancelEdit?: () => void;
  designPresets?: SpecialMassDesignPreset[];
  onSaveDesignPreset?: (
    name: string,
    description: string | undefined,
    design: SpecialMassDesignConfig,
    source?: SpecialMassDesignPreset['source'],
  ) => string;
  onDeleteDesignPreset?: (presetId: string) => void;
  onChangeDesign?: (
    nextDesign: SpecialMassDesignConfig | undefined,
    presetId?: string,
    reason?: string,
  ) => void;
  onUndoDesign?: () => void;
  onRestoreDesignVersion?: (versionId: string) => void;
  onSaveDesignCheckpoint?: (label?: string) => void;
  onNotify?: (message: string) => void;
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
  canEditDesign,
  isGuestMode = false,
  guestOwnedPresetIds = [],
  hasUnsavedChanges = false,
  onUnlockEdit,
  onCancelEdit,
  designPresets = [],
  onSaveDesignPreset,
  onDeleteDesignPreset,
  onChangeDesign,
  onUndoDesign,
  onRestoreDesignVersion,
  onSaveDesignCheckpoint,
  onNotify,
}: ScheduleSheetProps) {
  const [copied, setCopied] = useState(false);
  const [designStudioOpen, setDesignStudioOpen] = useState(false);
  const [designStudioTab, setDesignStudioTab] = useState<
    'formats' | 'editor' | 'layout' | 'generator' | 'history'
  >('generator');
  const [formatToolbarOpen, setFormatToolbarOpen] = useState(false);
  const [offlineSeed, setOfflineSeed] = useState(0);

  const effectiveDesignReadOnly = canEditDesign !== undefined ? !canEditDesign : readOnly;
  const hasCustomDesign = Boolean(schedule.design);
  const activeDesign: SpecialMassDesignConfig =
    schedule.design ?? createDefaultDesignConfig('indigo');
  const designHistory = schedule.designHistory ?? [];

  const handleInstantOfflineDesign = () => {
    setDesignStudioTab('generator');
    setDesignStudioOpen(true);
    if (effectiveDesignReadOnly) {
      onNotify?.('Documento en solo lectura. Pulsa "Editar" para aplicar un diseño.');
      return;
    }
    if (!onChangeDesign) return;
    const nextSeed = offlineSeed + 1;
    setOfflineSeed(nextSeed);
    const res = generateOfflineLiturgicalDesign({
      prompt: schedule.liturgicalWeekEn,
      seasonMood: 'auto',
      variantIndex: nextSeed,
    });
    onChangeDesign(res.design, undefined, `Diseño Local: ${res.presetName}`);
    onNotify?.(`Diseño offline "${res.presetName}" aplicado a esta semana.`);
  };

  const handleResetToOriginal = () => {
    if (effectiveDesignReadOnly) {
      onNotify?.('Documento en solo lectura. Pulsa "Editar" para restaurar el diseño.');
      return;
    }
    onChangeDesign?.(undefined, undefined, 'Restaurar original');
    onNotify?.('Diseño original clásico Ordo restaurado.');
  };

  const selectInteractiveCls = readOnly
    ? 'border-transparent cursor-default disabled:opacity-100'
    : 'border-transparent hover:border-slate-300 focus:border-slate-500 cursor-pointer';
  const sheetTextColorCls = hasCustomDesign ? 'text-inherit' : 'text-black';
  const bodyFontCss =
    hasCustomDesign && activeDesign.bodyFontFamily
      ? getFontCssStack(activeDesign.bodyFontFamily)
      : undefined;
  const headerFontCss = hasCustomDesign
    ? getFontCssStack(activeDesign.fontFamily)
    : undefined;
  const alignCls = (align?: SheetTextAlign) =>
    align === 'left' ? 'text-left' : align === 'right' ? 'text-right' : 'text-center';
  const headerAlignCls = hasCustomDesign
    ? alignCls(activeDesign.headerAlign)
    : 'text-center';
  const notesAlignCls = hasCustomDesign
    ? alignCls(activeDesign.notesAlign)
    : 'text-center';
  const titleLetterSpacing = hasCustomDesign
    ? activeDesign.letterSpacing === 'tight'
      ? '-0.02em'
      : activeDesign.letterSpacing === 'wide'
        ? '0.09em'
        : '0.02em'
    : undefined;
  const sectionHeadingStyle = hasCustomDesign
    ? {
        fontSize: `${activeDesign.headingSizePx}px`,
        color: activeDesign.sectionHeadingColor ?? activeDesign.accentColor,
        fontFamily: headerFontCss,
      }
    : undefined;
  const getColumnSpans = (ratio?: SheetColumnRatio): [string, string] => {
    if (!hasCustomDesign) return ['col-span-6', 'col-span-6'];
    if (ratio === '42-58') return ['col-span-5', 'col-span-7'];
    if (ratio === '58-42') return ['col-span-7', 'col-span-5'];
    if (ratio === '35-65') return ['col-span-4', 'col-span-8'];
    return ['col-span-6', 'col-span-6'];
  };
  const [leftColSpan, rightColSpan] = getColumnSpans(activeDesign.columnRatio);
  const paperPaddingCls = hasCustomDesign
    ? activeDesign.paperPaddingScale === 'compact'
      ? 'px-4 py-5 md:px-6 md:py-6'
      : activeDesign.paperPaddingScale === 'wide'
        ? 'px-8 py-10 md:px-14 md:py-12'
        : activeDesign.density === 'compact'
          ? 'px-5 py-6 md:px-8 md:py-7'
          : activeDesign.density === 'airy'
            ? 'px-7 py-10 md:px-12 md:py-12'
            : 'px-6 py-8 md:px-10 md:py-10'
    : 'px-6 py-8 md:px-10 md:py-10';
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
            return { brother: b, label: `${displayName} (in another role)` };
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
          <span className="font-medium text-slate-900">Weekly Schedule</span>
          {isGuestMode ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border border-indigo-200 bg-indigo-50 text-indigo-800">
              <Palette className="w-3 h-3" />
              Invitado · Tus diseños activos
            </span>
          ) : readOnly ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border border-slate-200 bg-slate-100 text-slate-700">
              <Lock className="w-3 h-3" />
              Solo lectura
            </span>
          ) : isSavedSchedule ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border border-amber-200 bg-amber-50 text-amber-800">
              <Unlock className="w-3 h-3" />
              Editando historial
            </span>
          ) : (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {hasCustomDesign
                  ? `Diseño personalizado (${activeDesign.fontFamily})`
                  : 'Original sheet format (Sorts Mill Goudy)'}
              </span>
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
              Editar
            </button>
          )}
          {!readOnly && isSavedSchedule && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              <Lock className="w-3.5 h-3.5" />
              {hasUnsavedChanges ? 'Cancelar y bloquear' : 'Solo lectura'}
            </button>
          )}
          {!readOnly && (
            <button
              type="button"
              aria-pressed={allowManualOverride}
              onClick={onToggleManualOverride}
              title="By default hides brothers already serving in another role. Enable only if you wish to insist."
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                allowManualOverride
                  ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {allowManualOverride ? 'Override Active' : 'Override Rules'}
            </button>
          )}
          {onChangeDesign && (
            <>
              <button
                type="button"
                onClick={() => {
                  if (designStudioOpen && designStudioTab === 'generator') {
                    setDesignStudioOpen(false);
                  } else {
                    setDesignStudioTab('generator');
                    setDesignStudioOpen(true);
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  designStudioOpen && designStudioTab === 'generator'
                    ? 'bg-indigo-900 text-white ring-2 ring-indigo-300'
                    : 'bg-indigo-700 text-white hover:bg-indigo-800'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Chat IA & Diseño
              </button>

              <button
                type="button"
                onClick={handleInstantOfflineDesign}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-md border border-indigo-200 bg-indigo-50 text-indigo-900 hover:bg-indigo-100 transition-colors whitespace-nowrap shrink-0"
              >
                <Wand2 className="w-3.5 h-3.5 text-indigo-700" />
                Diseño Offline
              </button>

              <button
                type="button"
                onClick={() => {
                  if (designStudioOpen && designStudioTab !== 'generator') {
                    setDesignStudioOpen(false);
                  } else {
                    setDesignStudioTab('formats');
                    setDesignStudioOpen(true);
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  designStudioOpen && designStudioTab !== 'generator'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Palette className="w-3.5 h-3.5 text-indigo-700" />
                Formatos
              </button>

              <button
                type="button"
                onClick={() => {
                  if (designStudioOpen && designStudioTab === 'layout') {
                    setDesignStudioOpen(false);
                  } else {
                    setDesignStudioTab('layout');
                    setDesignStudioOpen(true);
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  designStudioOpen && designStudioTab === 'layout'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5 text-indigo-700" />
                Posición
              </button>

              <button
                type="button"
                onClick={() => {
                  if (designStudioOpen && designStudioTab === 'history') {
                    setDesignStudioOpen(false);
                  } else {
                    setDesignStudioTab('history');
                    setDesignStudioOpen(true);
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  designStudioOpen && designStudioTab === 'history'
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <History className="w-3.5 h-3.5 text-indigo-700" />
                Versiones ({designHistory.length})
              </button>

              <button
                type="button"
                onClick={() => setFormatToolbarOpen((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  formatToolbarOpen
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-700" />
                Barra formato
              </button>

              {onUndoDesign && designHistory.length > 0 && !effectiveDesignReadOnly && (
                <button
                  type="button"
                  onClick={onUndoDesign}
                  title="Volver a la versión inmediatamente anterior"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <Undo2 className="w-3.5 h-3.5 text-indigo-700" />
                  Deshacer
                </button>
              )}

              {hasCustomDesign && !effectiveDesignReadOnly && (
                <button
                  type="button"
                  onClick={handleResetToOriginal}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Diseño original
                </button>
              )}
            </>
          )}

          <a
            href={SHEET_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Original Sheet
          </a>
          <button
            type="button"
            onClick={handleCopyTsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied for Sheets' : 'Copy for Sheets'}
          </button>
          <button
            type="button"
            onClick={() => downloadScheduleXlsx(schedule)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Download Excel (.xlsx)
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
            Print
          </button>
        </div>
      </div>

      {formatToolbarOpen && onChangeDesign && (
        <SpecialMassFormatToolbar
          design={activeDesign}
          sheetKind="weekly"
          designHistory={designHistory}
          readOnly={effectiveDesignReadOnly}
          isGuestMode={isGuestMode}
          onUnlockReadOnly={() => onUnlockEdit?.()}
          onChangeDesign={(nextDesign, presetId, reason) =>
            onChangeDesign(nextDesign, presetId, reason)
          }
          onOpenFullStudio={() => {
            setDesignStudioTab('editor');
            setDesignStudioOpen(true);
          }}
          onOpenGeneratorTab={() => {
            setDesignStudioTab('generator');
            setDesignStudioOpen(true);
          }}
          onOpenLayoutTab={() => {
            setDesignStudioTab('layout');
            setDesignStudioOpen(true);
          }}
          onOpenHistoryTab={() => {
            setDesignStudioTab('history');
            setDesignStudioOpen(true);
          }}
          onUndoVersion={onUndoDesign}
          onResetToOriginal={handleResetToOriginal}
          hasCustomDesign={hasCustomDesign}
          onNotify={onNotify}
        />
      )}

      {designStudioOpen && onChangeDesign && onSaveDesignPreset && onDeleteDesignPreset && (
        <SpecialMassDesignEditor
          design={activeDesign}
          sheetKind="weekly"
          activePresetId={schedule.designPresetId}
          designHistory={designHistory}
          scheduleTitle={schedule.liturgicalWeekEn}
          daysCount={7}
          presets={designPresets}
          readOnly={effectiveDesignReadOnly}
          isGuestMode={isGuestMode}
          guestOwnedPresetIds={guestOwnedPresetIds}
          initialTab={designStudioTab}
          onUnlockReadOnly={() => onUnlockEdit?.()}
          onChangeDesign={(nextDesign, presetId, reason) =>
            onChangeDesign(nextDesign, presetId, reason)
          }
          onSavePreset={onSaveDesignPreset}
          onDeletePreset={onDeleteDesignPreset}
          onResetToOriginal={handleResetToOriginal}
          onRestoreVersion={onRestoreDesignVersion}
          onSaveCheckpoint={onSaveDesignCheckpoint}
          hasCustomDesign={hasCustomDesign}
          onNotify={onNotify}
        />
      )}

      {isGuestMode ? (
        <div className="no-print px-3.5 py-2 rounded-md border border-indigo-200 bg-indigo-50/70 text-xs text-indigo-900 flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <Palette className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
            Modo Invitado: los horarios, acólitos y reglas son de solo lectura, pero puedes crear y editar libremente tus propios diseños personales.
          </span>
        </div>
      ) : (
        readOnly &&
        onUnlockEdit && (
          <div className="no-print px-3.5 py-2 rounded-md border border-slate-200 bg-slate-100/80 text-xs text-slate-700 flex items-center justify-between gap-2">
            <span className="flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              Documento en modo solo lectura para mantener intacto el historial de análisis.
            </span>
            <button
              type="button"
              onClick={onUnlockEdit}
              className="font-semibold text-indigo-700 hover:text-indigo-900 underline shrink-0"
            >
              Editar
            </button>
          </div>
        )
      )}

      {!readOnly && allowManualOverride && (
        <div className="no-print px-3.5 py-2 rounded-md border border-amber-200 bg-amber-50 text-xs text-amber-900 flex items-center justify-between gap-2">
          <span>
            Override mode active: dropdowns now include brothers already assigned to another role or size if you wish to insist.
          </span>
          <button
            type="button"
            onClick={onToggleManualOverride}
            className="font-medium underline shrink-0"
          >
            Return to strict mode
          </button>
        </div>
      )}

      {/* Exact 2026 Sheet Replica by default; dynamically styled when user customizes/uses AI or Offline designer */}
      <div
        className={
          hasCustomDesign
            ? `print-sheet print-design-frame overflow-x-auto transition-colors ${paperPaddingCls}`
            : `print-sheet bg-white text-black border border-slate-200 rounded-sm overflow-x-auto ${paperPaddingCls}`
        }
        style={
          hasCustomDesign
            ? {
                fontFamily: bodyFontCss ?? headerFontCss,
                backgroundColor: activeDesign.paperBgColor,
                color: activeDesign.textColor,
                fontSize: `${activeDesign.bodySizePx}px`,
                borderRadius:
                  activeDesign.borderRadiusPx !== undefined
                    ? `${activeDesign.borderRadiusPx}px`
                    : '2px',
                borderStyle:
                  activeDesign.borderStyle === 'none'
                    ? 'none'
                    : activeDesign.borderStyle === 'double'
                      ? 'double'
                      : 'solid',
                borderWidth:
                  activeDesign.borderStyle === 'none'
                    ? '0px'
                    : activeDesign.borderStyle === 'double'
                      ? '4px'
                      : activeDesign.borderStyle === 'ornate'
                        ? '2px'
                        : '1px',
                borderColor: activeDesign.borderColor,
                boxShadow:
                  activeDesign.borderStyle === 'ornate'
                    ? `inset 0 0 0 4px ${activeDesign.paperBgColor}, inset 0 0 0 6px ${activeDesign.accentColor}40`
                    : undefined,
              }
            : { fontFamily: '"Sorts Mill Goudy", Georgia, serif' }
        }
      >
        <div
          className={`min-w-[700px] max-w-[860px] mx-auto ${
            hasCustomDesign
              ? activeDesign.density === 'compact'
                ? 'space-y-3.5'
                : activeDesign.density === 'airy'
                  ? 'space-y-7'
                  : 'space-y-5'
              : 'space-y-5'
          }`}
        >
          {/* Header Block */}
          <div
            className={`${headerAlignCls} space-y-0.5 leading-tight rounded-sm ${
              hasCustomDesign && activeDesign.headerStyle === 'framed-banner'
                ? 'px-5 py-4 border'
                : hasCustomDesign && activeDesign.headerStyle === 'top-band'
                  ? 'px-5 py-4 border-t-4 border-b'
                  : ''
            }`}
            style={
              hasCustomDesign
                ? {
                    fontFamily: headerFontCss,
                    ...(activeDesign.headerStyle !== 'minimal'
                      ? {
                          backgroundColor: activeDesign.headerBgColor,
                          borderColor: activeDesign.borderColor,
                          borderTopColor:
                            activeDesign.headerStyle === 'top-band'
                              ? activeDesign.accentColor
                              : activeDesign.borderColor,
                        }
                      : {}),
                  }
                : undefined
            }
          >
            <p
              className="text-[13px] font-bold tracking-normal"
              style={
                hasCustomDesign
                  ? {
                      fontSize: `${Math.max(11, activeDesign.bodySizePx - 2)}px`,
                      color: activeDesign.subtitleColor,
                    }
                  : undefined
              }
            >
              {hasCustomDesign ? activeDesign.mottoTop : 'Thy Kingdom Come!'}
            </p>
            {hasCustomDesign && activeDesign.badgeLabel?.trim() && (
              <div className="pt-0.5">
                <span
                  className="inline-block px-2.5 py-0.5 text-[10px] font-sans font-bold uppercase tracking-[0.16em] border rounded-sm"
                  style={{
                    color: activeDesign.accentColor,
                    borderColor: `${activeDesign.accentColor}66`,
                    backgroundColor: activeDesign.paperBgColor,
                  }}
                >
                  {activeDesign.badgeLabel}
                </span>
              </div>
            )}
            <h2
              className={
                hasCustomDesign
                  ? `pt-0.5 ${activeDesign.titleBold ? 'font-bold' : 'font-normal'} ${
                      activeDesign.titleItalic ? 'italic' : ''
                    } ${
                      (activeDesign.titleTransform ?? 'uppercase') === 'uppercase'
                        ? 'uppercase'
                        : ''
                    } ${
                      (activeDesign.titleUnderline ?? true)
                        ? 'underline underline-offset-4 decoration-[1.25px]'
                        : ''
                    }`
                  : 'text-[22px] md:text-[24px] font-normal tracking-wide uppercase pt-0.5 underline underline-offset-4 decoration-[1.25px]'
              }
              style={
                hasCustomDesign
                  ? {
                      fontSize: `${activeDesign.titleSizePx}px`,
                      color: activeDesign.titleColor,
                      fontFamily: headerFontCss,
                      letterSpacing: titleLetterSpacing,
                    }
                  : undefined
              }
            >
              {schedule.liturgicalWeekEn}
            </h2>
            {hasCustomDesign && activeDesign.flourishStyle === 'classic-cross' && (
              <div
                className={`flex pt-0.5 pb-0.5 ${
                  activeDesign.headerAlign === 'left'
                    ? 'justify-start'
                    : activeDesign.headerAlign === 'right'
                      ? 'justify-end'
                      : 'justify-center'
                }`}
                aria-hidden="true"
              >
                <svg width="320" height="16" viewBox="0 0 360 18" fill="none" className="max-w-full">
                  <path
                    d="M12 9H155M205 9H348"
                    stroke={activeDesign.accentColor}
                    strokeWidth="0.9"
                    strokeOpacity="0.7"
                  />
                  <path
                    d="M162 9C168 4 174 4 180 9C186 14 192 14 198 9M180 3V15"
                    stroke={activeDesign.textColor}
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  <circle cx="180" cy="9" r="2.2" fill={activeDesign.accentColor} />
                </svg>
              </div>
            )}
            {hasCustomDesign && activeDesign.flourishStyle === 'double-rule' && (
              <div
                className={`w-64 max-w-full pt-1 pb-1 space-y-1 ${
                  activeDesign.headerAlign === 'left'
                    ? 'mr-auto'
                    : activeDesign.headerAlign === 'right'
                      ? 'ml-auto'
                      : 'mx-auto'
                }`}
                aria-hidden="true"
              >
                <div className="h-[1.5px]" style={{ backgroundColor: activeDesign.accentColor }} />
                <div className="h-[0.5px] opacity-70" style={{ backgroundColor: activeDesign.accentColor }} />
              </div>
            )}
            {hasCustomDesign && activeDesign.flourishStyle === 'minimal-line' && (
              <div
                className={`w-56 max-w-full h-[1px] mt-1.5 mb-1 opacity-70 ${
                  activeDesign.headerAlign === 'left'
                    ? 'mr-auto'
                    : activeDesign.headerAlign === 'right'
                      ? 'ml-auto'
                      : 'mx-auto'
                }`}
                style={{ backgroundColor: activeDesign.accentColor }}
                aria-hidden="true"
              />
            )}
            <p
              className={
                hasCustomDesign
                  ? 'italic font-normal pt-0.5'
                  : 'text-[18px] italic font-normal pt-0.5'
              }
              style={
                hasCustomDesign
                  ? {
                      fontSize: `${activeDesign.subtitleSizePx + 2}px`,
                      color: activeDesign.subtitleColor,
                    }
                  : undefined
              }
            >
              {schedule.dateRangeLabel}
            </p>
          </div>

          {/* Modular Sheet Sections supporting free positioning & classic default layout */}
          {(() => {
            const massScheduleBlock = (
              <div className="pt-2">
                <div className="grid grid-cols-12 pb-2">
                  <div className="col-span-2" />
                  <div
                    className="col-span-8 text-center text-[17px] font-bold underline underline-offset-4 decoration-[1.25px]"
                    style={sectionHeadingStyle}
                  >
                    Mass Schedule
                  </div>
                  <div className="col-span-2" />
                </div>

                <table
                  className="w-full border-collapse text-[16px] leading-snug"
                  style={
                    hasCustomDesign
                      ? {
                          fontSize: `${activeDesign.bodySizePx}px`,
                          border: activeDesign.showMatrixBorder
                            ? `1px solid ${activeDesign.borderColor}`
                            : undefined,
                        }
                      : undefined
                  }
                >
                  <thead>
                    <tr
                      style={
                        hasCustomDesign && activeDesign.showMatrixBorder
                          ? { backgroundColor: activeDesign.tableTintColor }
                          : undefined
                      }
                    >
                      <th
                        className="py-2 pr-2 text-center font-bold w-[21%] underline underline-offset-4 decoration-[1.25px]"
                        style={hasCustomDesign ? { color: activeDesign.accentColor } : undefined}
                      >
                        Place
                      </th>
                      <th
                        className="py-2 px-2 text-center font-bold w-[11%] underline underline-offset-4 decoration-[1.25px]"
                        style={hasCustomDesign ? { color: activeDesign.accentColor } : undefined}
                      >
                        Time
                      </th>
                      <th
                        className="py-2 px-2 text-center font-bold w-[34%] underline underline-offset-4 decoration-[1.25px]"
                        style={hasCustomDesign ? { color: activeDesign.accentColor } : undefined}
                      >
                        Priest
                      </th>
                      <th
                        className="py-2 pl-2 text-center font-bold w-[34%] underline underline-offset-4 decoration-[1.25px]"
                        style={hasCustomDesign ? { color: activeDesign.accentColor } : undefined}
                      >
                        Acolyte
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
                            {row.place}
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
            );

            const leftSectionsMap: Record<ScheduleLeftSectionKey, ReactNode> = {
              homily: (
                <div key="homily" className="space-y-1 text-[16px]">
                  <div className="flex items-center gap-3 pb-1">
                    <span
                      className="text-[19px] font-bold text-left underline underline-offset-4 decoration-[1.25px]"
                      style={sectionHeadingStyle}
                    >
                      Homily
                    </span>
                    {!readOnly && onAddHomily && eligibleHomilyPriests.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onAddHomily(schedule.startDate, eligibleHomilyPriests[0].name)
                        }
                        className="no-print text-[11px] font-sans font-medium text-indigo-700 hover:text-indigo-900 hover:underline px-1.5 py-0.5 rounded"
                      >
                        + Add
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
                                  {formatHomilyDateLabel(h.date)}
                                </span>
                                <input
                                  type="date"
                                  aria-label={`Homily date ${formatHomilyDateLabel(h.date)}`}
                                  value={h.date}
                                  min={schedule.startDate}
                                  onChange={(e) => {
                                    if (e.target.value) onChangeHomilyDate(h.id, e.target.value);
                                  }}
                                  className="no-print absolute inset-0 opacity-0 cursor-pointer"
                                />
                              </label>
                            ) : (
                              <span>{formatHomilyDateLabel(h.date)}</span>
                            )}
                          </div>
                          <div className="col-span-7 flex items-center gap-1 min-w-0">
                            <select
                              aria-label={`Homily ${formatHomilyDateLabel(h.date)}`}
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
              ),
              altarServers: (
                <div key="altarServers" className="space-y-3 text-[16px]">
                  <div
                    className="text-left text-[19px] font-bold underline underline-offset-4 decoration-[1.25px]"
                    style={sectionHeadingStyle}
                  >
                    Altar Servers
                  </div>

                  <div className="space-y-0.5">
                    <div
                      className="text-[18px] font-bold pb-1 underline underline-offset-4 decoration-[1.25px]"
                      style={hasCustomDesign ? { color: activeDesign.subtitleColor } : undefined}
                    >
                      Community
                    </div>
                    {(
                      [
                        { key: 'server1', label: 'Altar Server', value: schedule.altarServers.server1 },
                        { key: 'server2', label: 'Altar Server', value: schedule.altarServers.server2 },
                        { key: 'thurifer', label: 'Thurifer', value: schedule.altarServers.thurifer },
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
              ),
              gifts: (
                <div key="gifts" className="space-y-0.5 text-[16px]">
                  <div className="grid grid-cols-12 items-center">
                    <span
                      className="col-span-5 text-left font-bold text-[18px]"
                      style={sectionHeadingStyle}
                    >
                      <span className="underline underline-offset-4 decoration-[1.25px]">Gifts</span>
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
              ),
              crossBearer: (
                <div key="crossBearer" className="space-y-1 text-[16px]">
                  <div className="flex items-center gap-3 pb-1">
                    <span
                      className="text-[19px] font-bold text-left underline underline-offset-4 decoration-[1.25px]"
                      style={sectionHeadingStyle}
                    >
                      Cross-Bearer
                    </span>
                    {!readOnly && onAddExtraCrossBearer && (
                      <button
                        type="button"
                        onClick={() => onAddExtraCrossBearer(schedule.startDate, '')}
                        className="no-print text-[11px] font-sans font-medium text-indigo-700 hover:text-indigo-900 hover:underline px-1.5 py-0.5 rounded"
                      >
                        + Add date
                      </button>
                    )}
                  </div>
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
                                {formatHomilyDateLabel(entry.date)}
                              </span>
                              <input
                                type="date"
                                aria-label={`Cross-Bearer feast date ${formatHomilyDateLabel(entry.date)}`}
                                value={entry.date}
                                onChange={(e) => {
                                  if (e.target.value)
                                    onChangeExtraCrossBearerDate(entry.id, e.target.value);
                                }}
                                className="no-print absolute inset-0 opacity-0 cursor-pointer"
                              />
                            </label>
                          ) : (
                            <span>{formatHomilyDateLabel(entry.date)}</span>
                          )}
                        </div>
                        <div className="col-span-7 flex items-center gap-1 min-w-0">
                          <select
                            aria-label={`Cross-Bearer ${formatHomilyDateLabel(entry.date)}`}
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
              ),
              eucharisticHour: (
                <div key="eucharisticHour" className="space-y-1 text-[16px]">
                  <div
                    className="text-[19px] font-bold text-left pb-1 underline underline-offset-4 decoration-[1.25px]"
                    style={sectionHeadingStyle}
                  >
                    Eucharistic Hour
                  </div>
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
              ),
            };

            const effectiveLeftOrder = hasCustomDesign && activeDesign.leftSectionOrder?.length
              ? [
                  ...activeDesign.leftSectionOrder,
                  ...DEFAULT_SCHEDULE_LEFT_ORDER.filter(
                    (k) => !activeDesign.leftSectionOrder?.includes(k),
                  ),
                ]
              : DEFAULT_SCHEDULE_LEFT_ORDER;

            const leftColumnElement = (
              <div key="services-col" className={`${leftColSpan} space-y-5`}>
                {effectiveLeftOrder.map((secKey) => leftSectionsMap[secKey])}
              </div>
            );

            const week1Block = (
              <div key="week1" className="space-y-4">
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
                            {customDayLabel || day.dayNameEn}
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
                                  Sunday 2nd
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
                  <span className="font-bold text-left shrink-0">Prayers of the Faithful</span>
                  <span
                    className="font-normal text-left whitespace-nowrap"
                    title="Sunday 2nd reader"
                  >
                    {week1SundaySecondVal.trim() ? formatSheetName(week1SundaySecondVal) : ''}
                  </span>
                </div>
              </div>
            );

            const week2Block = (
              <div key="week2" className="space-y-4">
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
                            {customDayLabel || day.dayNameEn}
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
                                  Sunday 2nd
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
                  <span className="font-bold text-left shrink-0">Prayers of the Faithful</span>
                  <span
                    className="font-normal text-left whitespace-nowrap"
                    title="Next week Sunday 2nd reader"
                  >
                    {week2SundaySecondVal.trim() ? formatSheetName(week2SundaySecondVal) : ''}
                  </span>
                </div>
              </div>
            );

            const effectiveRightOrder: Array<'week1' | 'week2'> =
              hasCustomDesign && activeDesign.rightSectionOrder?.length === 2
                ? activeDesign.rightSectionOrder
                : ['week1', 'week2'];

            const rightColumnElement = (
              <div key="readers-col" className={`${rightColSpan} space-y-5`}>
                <div
                  className="text-left text-[19px] font-bold pb-1 underline underline-offset-4 decoration-[1.25px]"
                  style={sectionHeadingStyle}
                >
                  Readers
                </div>
                {effectiveRightOrder.map((wk) => (wk === 'week1' ? week1Block : week2Block))}
              </div>
            );

            const twoColumnBlock = (
              <div className="pt-3 grid grid-cols-12 gap-x-6 items-start">
                {hasCustomDesign && activeDesign.swapColumns
                  ? [rightColumnElement, leftColumnElement]
                  : [leftColumnElement, rightColumnElement]}
              </div>
            );

            const notesBlock = (
              <div className={`pt-4 space-y-2 ${notesAlignCls}`}>
                <div
                  className="text-[19px] font-bold"
                  style={
                    hasCustomDesign
                      ? {
                          fontSize: `${activeDesign.headingSizePx}px`,
                          color: activeDesign.sectionHeadingColor ?? activeDesign.titleColor,
                          fontFamily: headerFontCss,
                        }
                      : undefined
                  }
                >
                  Notes
                </div>
                <textarea
                  aria-label="Notes"
                  rows={Math.max(3, schedule.notes.split('\n').length + 1)}
                  value={schedule.notes}
                  readOnly={readOnly}
                  onChange={(e) => onChangeNotes(e.target.value)}
                  className={`print:hidden w-full ${notesAlignCls} text-[17px] leading-relaxed ${sheetTextColorCls} bg-transparent border border-transparent focus:outline-none resize-none ${
                    readOnly ? 'cursor-default' : 'hover:border-slate-200 focus:border-slate-400'
                  }`}
                  style={
                    hasCustomDesign
                      ? { fontSize: `${activeDesign.bodySizePx + 1}px`, color: activeDesign.textColor }
                      : undefined
                  }
                />
                <div
                  className={`hidden print:block w-full ${notesAlignCls} text-[17px] leading-relaxed ${sheetTextColorCls} whitespace-pre-wrap`}
                  style={
                    hasCustomDesign
                      ? { fontSize: `${activeDesign.bodySizePx + 1}px`, color: activeDesign.textColor }
                      : undefined
                  }
                >
                  {schedule.notes}
                </div>
                <p
                  className={`text-[14px] font-bold pt-2 ${headerAlignCls}`}
                  style={
                    hasCustomDesign
                      ? {
                          fontSize: `${Math.max(12, activeDesign.bodySizePx - 1)}px`,
                          color: activeDesign.subtitleColor,
                          fontFamily: headerFontCss,
                        }
                      : undefined
                  }
                >
                  {hasCustomDesign
                    ? activeDesign.mottoBottom
                    : 'Through the Kingdom of Christ to the Glory of God!'}
                </p>
              </div>
            );

            const notesAtTop = hasCustomDesign && activeDesign.notesPosition === 'top';
            const massTableAtBottom =
              hasCustomDesign && activeDesign.massTablePosition === 'bottom';

            return (
              <>
                {notesAtTop && notesBlock}
                {!massTableAtBottom && massScheduleBlock}
                {twoColumnBlock}
                {massTableAtBottom && massScheduleBlock}
                {!notesAtTop && notesBlock}
              </>
            );
          })()}
        </div>
      </div>
    </div>
  );
}
