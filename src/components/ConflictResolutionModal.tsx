import { AlertTriangle, Sparkles, UserCheck, X } from 'lucide-react';
import { useState } from 'react';
import { EXTRA_UI_STRINGS } from '../i18n/extraStrings';
import { useI18n } from '../i18n/I18nContext';
import { Brother } from '../types/liturgy';
import { formatSheetName } from '../utils/schedulerEngine';

export interface ConflictSlotView {
  key: string;
  label: string;
  isSharedGroup?: boolean;
  replacementOptions: Brother[];
}

interface ConflictResolutionModalProps {
  brotherName: string;
  desiredLabel: string;
  conflictingSlots: ConflictSlotView[];
  /** Optional: allow keeping the existing slot(s) instead of the new desired slot */
  canKeepExisting?: boolean;
  desiredReplacementOptions?: Brother[];
  /** Optional: allow insisting and keeping both roles with a rule warning */
  allowKeepBoth?: boolean;
  onAutoResolve: (keepChoice: 'new' | 'existing') => void;
  onManualResolve: (
    keepChoice: 'new' | 'existing',
    manualReplacements: Record<string, string>,
  ) => void;
  onKeepBoth?: () => void;
  onCancel: () => void;
}

export function ConflictResolutionModal({
  brotherName,
  desiredLabel,
  conflictingSlots,
  canKeepExisting = true,
  desiredReplacementOptions = [],
  allowKeepBoth = true,
  onAutoResolve,
  onManualResolve,
  onKeepBoth,
  onCancel,
}: ConflictResolutionModalProps) {
  const { language } = useI18n();
  const c = EXTRA_UI_STRINGS[language].conflictModal;

  const [keepChoice, setKeepChoice] = useState<'new' | 'existing'>('new');
  const [manualOpen, setManualOpen] = useState(false);
  const [manualMap, setManualMap] = useState<Record<string, string>>({});

  const slotsNeedingReplacement: ConflictSlotView[] =
    keepChoice === 'new'
      ? conflictingSlots
      : [
          {
            key: '__desired__',
            label: desiredLabel,
            replacementOptions: desiredReplacementOptions,
          },
        ];

  const hasSharedGroup =
    keepChoice === 'new' && conflictingSlots.some((s) => s.isSharedGroup);

  return (
    <div
      className="no-print fixed inset-0 z-[70] bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-labelledby="conflict-modal-title"
    >
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-amber-50 border-b border-amber-200 flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <h2
                id="conflict-modal-title"
                className="text-sm font-bold text-slate-900"
              >
                {c.title}
              </h2>
              <p className="text-xs text-slate-700 mt-0.5">
                <strong>{formatSheetName(brotherName)}</strong> {c.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={c.cancel}
            className="p-1 rounded text-slate-500 hover:text-slate-800 hover:bg-amber-100 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto">
          {/* Summary of conflicting roles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg border border-indigo-200 bg-indigo-50/70">
              <div className="text-[10px] uppercase tracking-wide font-semibold text-indigo-700">
                {c.desiredRole}
              </div>
              <div className="font-semibold text-slate-900 mt-0.5">{desiredLabel}</div>
            </div>
            <div className="p-2.5 rounded-lg border border-rose-200 bg-rose-50/70">
              <div className="text-[10px] uppercase tracking-wide font-semibold text-rose-700">
                {c.conflictingRoles}
              </div>
              <div className="font-semibold text-slate-900 mt-0.5 space-y-0.5">
                {conflictingSlots.map((slot) => (
                  <div key={slot.key}>{slot.label}</div>
                ))}
              </div>
            </div>
          </div>

          {hasSharedGroup && (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
              {c.sharedGroupNote}
            </p>
          )}

          {/* Choose which role to keep */}
          {canKeepExisting && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-800">
                {c.keepChoiceLabel}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setKeepChoice('new')}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors ${
                    keepChoice === 'new'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {c.keepNewRole}
                </button>
                <button
                  type="button"
                  onClick={() => setKeepChoice('existing')}
                  className={`px-3 py-2 text-xs font-medium rounded-lg border text-left transition-colors ${
                    keepChoice === 'existing'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {c.keepExistingRole}
                </button>
              </div>
            </div>
          )}

          {/* Resolution modes */}
          <div className="space-y-2">
            {/* 1. Automatic resolution */}
            <button
              type="button"
              onClick={() => onAutoResolve(keepChoice)}
              className="w-full p-3 rounded-lg border border-indigo-200 bg-indigo-700 text-white hover:bg-indigo-800 transition-colors text-left flex items-start gap-2.5"
            >
              <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-semibold">{c.autoFixTitle}</div>
                <div className="text-[11px] text-indigo-100 mt-0.5">{c.autoFixDesc}</div>
              </div>
            </button>

            {/* 2. Manual resolution */}
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 overflow-hidden">
              <button
                type="button"
                onClick={() => setManualOpen((v) => !v)}
                className="w-full p-3 text-left flex items-start gap-2.5 hover:bg-slate-100/80 transition-colors"
              >
                <UserCheck className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-slate-900">
                    {c.manualFixTitle}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    {c.manualFixDesc}
                  </div>
                </div>
              </button>

              {manualOpen && (
                <div className="px-3 pb-3 pt-1 border-t border-slate-200 space-y-2.5 bg-white">
                  {slotsNeedingReplacement.map((slot) => (
                    <div key={slot.key} className="space-y-1">
                      <label className="block text-[11px] font-medium text-slate-700">
                        {c.replacementFor}: <strong>{slot.label}</strong>
                      </label>
                      <select
                        value={manualMap[slot.key] ?? ''}
                        onChange={(e) =>
                          setManualMap((prev) => ({
                            ...prev,
                            [slot.key]: e.target.value,
                          }))
                        }
                        className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                      >
                        <option value="">{c.leaveBlank}</option>
                        {slot.replacementOptions.map((b) => (
                          <option key={b.id} value={b.name}>
                            {formatSheetName(b.name)}
                            {b.group === 'novice' ? ' (Nov.)' : ' (Hum.)'}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => onManualResolve(keepChoice, manualMap)}
                    className="w-full px-3 py-2 text-xs font-semibold rounded-md bg-slate-900 text-white hover:bg-slate-800 transition-colors"
                  >
                    {c.applyManual}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
          {allowKeepBoth && onKeepBoth ? (
            <button
              type="button"
              onClick={onKeepBoth}
              className="text-xs font-medium text-amber-800 hover:text-amber-950 underline"
            >
              {c.insistKeepBoth}
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onCancel}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {c.cancel}
          </button>
        </div>
      </div>
    </div>
  );
}
