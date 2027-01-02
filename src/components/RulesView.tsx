import { AlertTriangle, Plus, RotateCcw, Trash2, UserCheck, Wrench } from 'lucide-react';
import { useState } from 'react';
import { RULES_VIEW_UI, translateBuiltInRule } from '../i18n/dynamicDisplayTranslate';
import { EXTRA_UI_STRINGS } from '../i18n/extraStrings';
import { useI18n } from '../i18n/I18nContext';
import { Brother, BrotherGroup, ChapelSlot, FormationYear, LiturgicalRule, RuleCategory } from '../types/liturgy';

interface RulesViewProps {
  rules: LiturgicalRule[];
  brothers: Brother[];
  chapels: ChapelSlot[];
  freeEntryEnabled?: boolean;
  errorCount?: number;
  warningCount?: number;
  isGuestMode?: boolean;
  allowManualOverride?: boolean;
  onRepairSchedule?: () => void;
  onManualRepair?: () => void;
  onToggleInsist?: () => void;
  onToggleFreeEntry?: () => void;
  onToggleRule: (ruleId: string) => void;
  onAddRule: (rule: LiturgicalRule) => void;
  onDeleteRule: (ruleId: string) => void;
  onResetRules: () => void;
}

export function RulesView({
  rules,
  brothers,
  chapels,
  freeEntryEnabled = false,
  errorCount = 0,
  warningCount = 0,
  isGuestMode = false,
  allowManualOverride = false,
  onRepairSchedule,
  onManualRepair,
  onToggleInsist,
  onToggleFreeEntry,
  onToggleRule,
  onAddRule,
  onDeleteRule,
  onResetRules,
}: RulesViewProps) {
  const { language } = useI18n();
  const vTxt = EXTRA_UI_STRINGS[language].views;
  const rAlert = EXTRA_UI_STRINGS[language].rulesAlert;
  const m = EXTRA_UI_STRINGS[language].manualRepair;
  const ui = RULES_VIEW_UI[language];
  const [category, setCategory] = useState<RuleCategory>('default_chapel_group');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetPlace, setTargetPlace] = useState('RCMC Chapel');
  const [targetPriest, setTargetPriest] = useState('');
  const [targetBrotherName, setTargetBrotherName] = useState(brothers[0]?.name ?? '');
  const [targetGroup, setTargetGroup] = useState<BrotherGroup>('humanist');
  const [targetYear, setTargetYear] = useState<FormationYear | ''>('');
  const [targetSize, setTargetSize] = useState<string>('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const id = `custom-${Date.now()}`;
    const builtTitle =
      title.trim() ||
      (category === 'chapel_blank'
        ? `Leave blank: ${targetPlace}`
        : category === 'chapel_pin_brother'
        ? `Pin ${targetBrotherName} to ${targetPlace}`
        : category === 'acolyte_exclusion'
        ? `Exclude from Acolyte: ${targetBrotherName}`
        : category === 'default_chapel_group'
        ? `${targetPlace} → ${targetGroup === 'novice' ? 'Novices' : 'Humanists'}`
        : 'New Liturgical Rule');

    const builtDescription =
      description.trim() ||
      (category === 'default_chapel_group'
        ? `Assign ${targetGroup === 'novice' ? 'novices' : 'humanists'}${
            targetYear ? ` (${targetYear})` : ''
          }${targetSize ? ` · Size ${targetSize}` : ''} at ${targetPlace}${
            targetPriest ? ` (${targetPriest})` : ''
          }.`
        : builtTitle);

    const newRule: LiturgicalRule = {
      id,
      title: builtTitle,
      description: builtDescription,
      category,
      enabled: true,
      builtIn: false,
      targetPlace: ['chapel_blank', 'chapel_pin_brother', 'default_chapel_group'].includes(category)
        ? targetPlace
        : undefined,
      targetPriest: targetPriest.trim() || undefined,
      targetBrotherName: ['chapel_pin_brother', 'acolyte_exclusion'].includes(category)
        ? targetBrotherName
        : undefined,
      targetGroup: ['default_chapel_group', 'oratory_priest_group'].includes(category)
        ? targetGroup
        : undefined,
      targetYear: targetYear || undefined,
      targetSize: targetSize ? Number(targetSize) : undefined,
      createdAtIso: new Date().toISOString(),
    };

    onAddRule(newRule);
    setTitle('');
    setDescription('');
    setTargetPriest('');
    setTargetYear('');
    setTargetSize('');
  };

  const uniquePlaces = Array.from(
    new Set(chapels.map((c) => c.place.trim()).filter(Boolean)),
  );

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl font-bold text-slate-900">
            {vTxt.rulesTitle}
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            {vTxt.rulesSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={onResetRules}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {vTxt.restoreRules}
        </button>
      </div>

      {(errorCount > 0 || warningCount > 0) && (
        <div
          role="alert"
          className={`flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-lg border text-sm ${
            errorCount > 0
              ? 'bg-rose-50 border-rose-200 text-rose-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <AlertTriangle
              className={`w-4 h-4 shrink-0 ${errorCount > 0 ? 'text-rose-600' : 'text-amber-600'}`}
            />
            <span>
              <strong>
                {errorCount > 0
                  ? `${errorCount} ${rAlert.errorsBadge}`
                  : `${warningCount} ${rAlert.warningsBadge}`}
              </strong>{' '}
              — {errorCount > 0 ? rAlert.bannerErrors : rAlert.bannerWarnings}
            </span>
          </div>
          {!isGuestMode && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {onRepairSchedule && (
                <button
                  type="button"
                  onClick={onRepairSchedule}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md text-white transition-colors whitespace-nowrap ${
                    errorCount > 0
                      ? 'bg-rose-700 hover:bg-rose-800'
                      : 'bg-amber-700 hover:bg-amber-800'
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5" />
                  {m.btnAuto}
                </button>
              )}
              {onManualRepair && (
                <button
                  type="button"
                  onClick={onManualRepair}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md border border-slate-300 bg-white text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  {m.btnManual}
                </button>
              )}
              {onToggleInsist && (
                <button
                  type="button"
                  aria-pressed={allowManualOverride}
                  onClick={onToggleInsist}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                    allowManualOverride
                      ? 'border-amber-500 bg-amber-100 text-amber-950 font-semibold'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {allowManualOverride ? m.btnInsisting : m.btnInsist}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Active Rulebook */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              {ui.configuredRules} ({rules.filter((r) => r.enabled).length} {ui.activeOf} {rules.length})
            </h2>
            <span className="text-xs text-slate-500">{ui.priorityOrder}</span>
          </div>

          {rules.map((rule) => {
            const ruleDisplay = translateBuiltInRule(rule, language);
            return (
              <div
                key={rule.id}
                className={`px-5 py-4 flex items-start justify-between gap-4 transition-colors ${
                  rule.enabled ? 'bg-white' : 'bg-slate-50/70 opacity-70'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <span>{ruleDisplay.title}</span>
                    <span className="text-xs font-normal text-slate-500">
                      · {rule.builtIn ? ui.coreRule : ui.customRule}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{ruleDisplay.description}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleRule(rule.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                      rule.enabled
                        ? 'bg-indigo-700 text-white border-indigo-700 hover:bg-indigo-800'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {rule.enabled ? ui.active : ui.paused}
                  </button>
                  {!rule.builtIn && (
                    <button
                      type="button"
                      aria-label={`Delete rule ${ruleDisplay.title}`}
                      onClick={() => onDeleteRule(rule.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-md hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Right: Add New Rule */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <div className="border-b border-slate-100 pb-3 space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              {ui.addTitle}
            </h2>
            <p className="text-xs text-slate-500">
              {ui.addSubtitle}
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">{ui.ruleType}</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as RuleCategory)}
              className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
            >
              <option value="default_chapel_group">{ui.typeGroup}</option>
              <option value="chapel_pin_brother">{ui.typePin}</option>
              <option value="chapel_blank">{ui.typeBlank}</option>
              <option value="acolyte_exclusion">{ui.typeExclude}</option>
              <option value="custom_rule">{ui.typeCustom}</option>
            </select>
          </div>

          {['default_chapel_group', 'chapel_pin_brother', 'chapel_blank'].includes(category) && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">{ui.chapelLabel}</label>
              <select
                value={targetPlace}
                onChange={(e) => setTargetPlace(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-indigo-600"
              >
                {uniquePlaces.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
          )}

          {category === 'default_chapel_group' && (
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">{ui.groupLabel}</label>
                <select
                  value={targetGroup}
                  onChange={(e) => setTargetGroup(e.target.value as BrotherGroup)}
                  className="w-full bg-white border border-slate-200 rounded-md px-2.5 py-2 text-sm focus:outline-none focus:border-indigo-600"
                >
                  <option value="humanist">{ui.humanists}</option>
                  <option value="novice">{ui.novices}</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">{ui.yearLabel}</label>
                <select
                  value={targetYear}
                  onChange={(e) => setTargetYear(e.target.value as FormationYear | '')}
                  className="w-full bg-white border border-slate-200 rounded-md px-2.5 py-2 text-sm focus:outline-none focus:border-indigo-600"
                >
                  <option value="">{ui.anyLabel}</option>
                  <option value="H1">H1</option>
                  <option value="H2">H2</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">{ui.sizeLabel}</label>
                <select
                  value={targetSize}
                  onChange={(e) => setTargetSize(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-md px-2.5 py-2 text-sm focus:outline-none focus:border-indigo-600"
                >
                  <option value="">{ui.anyLabel}</option>
                  <option value="3">3</option>
                  <option value="2.5">2.5</option>
                  <option value="2">2</option>
                  <option value="1.5">1.5</option>
                  <option value="1">1</option>
                </select>
              </div>
            </div>
          )}

          {['chapel_pin_brother', 'acolyte_exclusion'].includes(category) && (
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-slate-700">{ui.brotherLabel}</label>
              <select
                value={targetBrotherName}
                onChange={(e) => setTargetBrotherName(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-indigo-600"
              >
                {brothers.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name} ({b.group === 'novice' ? ui.novices : ui.humanists} · {b.year})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">
              {ui.shortTitle}
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={ui.shortTitlePlaceholder}
              maxLength={100}
              className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-slate-700">
              {ui.detailsLabel}
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={ui.detailsPlaceholder}
              maxLength={240}
              className="w-full bg-white border border-slate-200 rounded-md px-3 py-2 text-sm focus:outline-none focus:border-indigo-600"
            />
          </div>

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors"
          >
            <Plus className="w-4 h-4" />
            {ui.saveEnable}
          </button>
        </form>

        {onToggleFreeEntry && (
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold text-slate-900">
                  {ui.freeEntryTitle}
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  {freeEntryEnabled ? ui.freeEntryOnDesc : ui.freeEntryOffDesc}
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleFreeEntry}
                className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  freeEntryEnabled
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {freeEntryEnabled ? ui.freeEntryOnBtn : ui.freeEntryOffBtn}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
