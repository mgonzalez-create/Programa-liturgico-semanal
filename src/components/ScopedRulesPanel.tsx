import { ChevronDown, Plus, RotateCcw, SlidersHorizontal, Trash2, Unlink } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Brother,
  BrotherGroup,
  ChapelSlot,
  FormationYear,
  LiturgicalRule,
  RuleCategory,
} from '../types/liturgy';
import { resolveEffectiveRules, RuleAndExemptionScope } from '../utils/exemptionAndRuleUtils';

interface ScopedRulesPanelProps {
  scopeTitle: string;
  scopeDescription?: string;
  scopeKind: 'weekly' | 'special_folder' | 'special_doc';
  globalRules: LiturgicalRule[];
  inheritedScopes?: RuleAndExemptionScope[];
  inheritedScopeLabel?: string;
  currentOverrides?: Record<string, boolean>;
  currentCustomRules?: LiturgicalRule[];
  brothers: Brother[];
  chapels?: ChapelSlot[];
  readOnly?: boolean;
  defaultExpanded?: boolean;
  onSetRuleOverride: (ruleId: string, enabled: boolean | undefined) => void;
  onAddCustomRule: (rule: LiturgicalRule) => void;
  onToggleCustomRule: (ruleId: string) => void;
  onDeleteCustomRule: (ruleId: string) => void;
  onResetAllOverrides: () => void;
  onUnlockReadOnly?: () => void;
}

const SPECIAL_MASS_RELEVANT_RULE_IDS = new Set([
  'rule-acolyte-exclusions',
  'rule-altar-size-humanists',
  'rule-no-contradictory-roles',
  'rule-novices-tuesday-only',
  'rule-diverse-rotation',
  'rule-homily-priests-only',
]);

export function ScopedRulesPanel({
  scopeTitle,
  scopeDescription,
  scopeKind,
  globalRules,
  inheritedScopes = [],
  inheritedScopeLabel = 'General',
  currentOverrides,
  currentCustomRules = [],
  brothers,
  chapels = [],
  readOnly = false,
  defaultExpanded = false,
  onSetRuleOverride,
  onAddCustomRule,
  onToggleCustomRule,
  onDeleteCustomRule,
  onResetAllOverrides,
  onUnlockReadOnly,
}: ScopedRulesPanelProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [creatingRule, setCreatingRule] = useState(false);

  const [category, setCategory] = useState<RuleCategory>(
    scopeKind === 'weekly' ? 'default_chapel_group' : 'acolyte_exclusion',
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [targetPlace, setTargetPlace] = useState(
    chapels[0]?.place.trim() || 'RCMC Chapel',
  );
  const [targetPriest, setTargetPriest] = useState('');
  const [targetBrotherName, setTargetBrotherName] = useState(brothers[0]?.name ?? '');
  const [targetGroup, setTargetGroup] = useState<BrotherGroup>('humanist');
  const [targetYear, setTargetYear] = useState<FormationYear | ''>('');
  const [targetSize, setTargetSize] = useState('');

  const inheritedRules = useMemo(
    () => resolveEffectiveRules(globalRules, inheritedScopes),
    [globalRules, inheritedScopes],
  );

  const displayInheritedRules = useMemo(() => {
    if (scopeKind === 'weekly') return inheritedRules;
    return [...inheritedRules].sort((a, b) => {
      const aRel = SPECIAL_MASS_RELEVANT_RULE_IDS.has(a.id) || !a.builtIn ? 0 : 1;
      const bRel = SPECIAL_MASS_RELEVANT_RULE_IDS.has(b.id) || !b.builtIn ? 0 : 1;
      return aRel - bRel;
    });
  }, [inheritedRules, scopeKind]);

  const overrideEntries = Object.entries(currentOverrides ?? {});
  const customCount = currentCustomRules.length;
  const overrideCount = overrideEntries.length;
  const totalCustomizations = customCount + overrideCount;

  const uniquePlaces = useMemo(
    () => Array.from(new Set(chapels.map((c) => c.place.trim()).filter(Boolean))),
    [chapels],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) return;
    const id = `scoped-rule-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    const builtTitle =
      title.trim() ||
      (category === 'chapel_blank'
        ? `Dejar en blanco: ${targetPlace}`
        : category === 'chapel_pin_brother'
          ? `Fijar ${targetBrotherName} en ${targetPlace}`
          : category === 'acolyte_exclusion'
            ? `Excluir de acólito aquí: ${targetBrotherName}`
            : category === 'default_chapel_group'
              ? `${targetPlace} → ${targetGroup === 'novice' ? 'Novicios' : 'Humanistas'}`
              : 'Regla local del documento');

    const builtDescription =
      description.trim() ||
      (category === 'default_chapel_group'
        ? `Solo en este documento: ${targetGroup === 'novice' ? 'novicios' : 'humanistas'}${
            targetYear ? ` (${targetYear})` : ''
          }${targetSize ? ` · T${targetSize}` : ''} en ${targetPlace}.`
        : builtTitle);

    const newRule: LiturgicalRule = {
      id,
      title: builtTitle,
      description: builtDescription,
      category,
      enabled: true,
      builtIn: false,
      targetPlace: ['chapel_blank', 'chapel_pin_brother', 'default_chapel_group'].includes(
        category,
      )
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

    onAddCustomRule(newRule);
    setTitle('');
    setDescription('');
    setTargetPriest('');
    setTargetYear('');
    setTargetSize('');
    setCreatingRule(false);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
        className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-slate-50/70 transition-colors"
      >
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
            <SlidersHorizontal className="w-4 h-4 text-indigo-700 shrink-0" />
            <span className="truncate">{scopeTitle}</span>
          </div>
          <p className="text-[11px] text-slate-500">
            {totalCustomizations === 0
              ? scopeDescription || `Usando reglas (${inheritedScopeLabel}) sin cambios`
              : `${overrideCount} regla(s) modificada(s) · ${customCount} propia(s)`}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {totalCustomizations > 0 && (
            <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-indigo-50 text-indigo-800 border border-indigo-200 tabular-nums">
              {totalCustomizations} local
            </span>
          )}
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform ${
              expanded ? 'rotate-180' : ''
            }`}
          />
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 pt-2 border-t border-slate-100 space-y-4">
          {readOnly && onUnlockReadOnly && (
            <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 flex items-center justify-between gap-2">
              <span>Documento en solo lectura · Pulsa Editar para modificar sus reglas.</span>
              <button
                type="button"
                onClick={onUnlockReadOnly}
                className="font-semibold underline shrink-0"
              >
                Editar
              </button>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>Las reglas generales en la pestaña Rules permanecen intactas.</span>
            {overrideCount > 0 && !readOnly && (
              <button
                type="button"
                onClick={onResetAllOverrides}
                className="inline-flex items-center gap-1 font-medium text-indigo-700 hover:underline shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                Restaurar todas
              </button>
            )}
          </div>

          {/* 1. Local Custom Rules */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">
                Reglas propias ({customCount})
              </span>
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => setCreatingRule((v) => !v)}
                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 whitespace-nowrap"
                >
                  <Plus className="w-3 h-3" />
                  Crear regla aquí
                </button>
              )}
            </div>

            {creatingRule && !readOnly && (
              <form
                onSubmit={handleSubmit}
                className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2.5"
              >
                <div className="space-y-1">
                  <label className="block text-[11px] font-medium text-slate-700">
                    Tipo de regla local
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as RuleCategory)}
                    className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                  >
                    {scopeKind === 'weekly' && (
                      <>
                        <option value="default_chapel_group">
                          Asignar grupo / año / tamaño a capilla
                        </option>
                        <option value="chapel_pin_brother">
                          Fijar hermano en una capilla
                        </option>
                        <option value="chapel_blank">Dejar capilla u oratorio en blanco</option>
                      </>
                    )}
                    <option value="acolyte_exclusion">
                      Excluir hermano de acólito solo aquí
                    </option>
                    <option value="custom_rule">Nota o regla personalizada</option>
                  </select>
                </div>

                {scopeKind === 'weekly' &&
                  ['default_chapel_group', 'chapel_pin_brother', 'chapel_blank'].includes(
                    category,
                  ) && (
                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-slate-700">
                        Capilla u Oratorio
                      </label>
                      <select
                        value={targetPlace}
                        onChange={(e) => setTargetPlace(e.target.value)}
                        className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                      >
                        {uniquePlaces.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                {scopeKind === 'weekly' && category === 'default_chapel_group' && (
                  <div className="grid grid-cols-3 gap-1.5">
                    <select
                      aria-label="Grupo"
                      value={targetGroup}
                      onChange={(e) => setTargetGroup(e.target.value as BrotherGroup)}
                      className="bg-white border border-slate-200 rounded px-2 py-1 text-xs"
                    >
                      <option value="humanist">Humanistas</option>
                      <option value="novice">Novicios</option>
                    </select>
                    <select
                      aria-label="Año"
                      value={targetYear}
                      onChange={(e) =>
                        setTargetYear(e.target.value as FormationYear | '')
                      }
                      className="bg-white border border-slate-200 rounded px-2 py-1 text-xs"
                    >
                      <option value="">Cualquier año</option>
                      <option value="H1">H1</option>
                      <option value="H2">H2</option>
                    </select>
                    <select
                      aria-label="Tamaño"
                      value={targetSize}
                      onChange={(e) => setTargetSize(e.target.value)}
                      className="bg-white border border-slate-200 rounded px-2 py-1 text-xs"
                    >
                      <option value="">Cualquier T</option>
                      <option value="3">T3</option>
                      <option value="2.5">T2.5</option>
                      <option value="2">T2</option>
                      <option value="1.5">T1.5</option>
                      <option value="1">T1</option>
                    </select>
                  </div>
                )}

                {['chapel_pin_brother', 'acolyte_exclusion'].includes(category) && (
                  <select
                    aria-label="Hermano"
                    value={targetBrotherName}
                    onChange={(e) => setTargetBrotherName(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                  >
                    {[...brothers]
                      .filter((b) => b.active)
                      .sort((a, b) => a.name.localeCompare(b.name, 'es'))
                      .map((b) => (
                        <option key={b.id} value={b.name}>
                          {b.name} ({b.group === 'novice' ? 'Novice' : 'Humanist'} · {b.year})
                        </option>
                      ))}
                  </select>
                )}

                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Título breve (opcional)"
                  maxLength={90}
                  className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                />
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detalle o condición (opcional)"
                  maxLength={180}
                  className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setCreatingRule(false)}
                    className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 text-xs font-medium text-white bg-indigo-700 rounded hover:bg-indigo-800"
                  >
                    Guardar aquí
                  </button>
                </div>
              </form>
            )}

            {currentCustomRules.length > 0 && (
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                {currentCustomRules.map((cr) => (
                  <div
                    key={cr.id}
                    className="px-2.5 py-2 flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-slate-900 truncate">{cr.title}</div>
                      <div className="text-[11px] text-slate-500 line-clamp-2">
                        {cr.description}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={readOnly}
                        onClick={() => onToggleCustomRule(cr.id)}
                        className={`px-2 py-0.5 text-[11px] font-medium rounded border disabled:opacity-50 ${
                          cr.enabled
                            ? 'bg-indigo-700 text-white border-indigo-700'
                            : 'bg-white text-slate-600 border-slate-200'
                        }`}
                      >
                        {cr.enabled ? 'Activa' : 'Pausada'}
                      </button>
                      {!readOnly && (
                        <button
                          type="button"
                          aria-label={`Eliminar regla ${cr.title}`}
                          onClick={() => onDeleteCustomRule(cr.id)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 2. Inherited General/Folder Rules (Unlink or Override Locally) */}
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-800">
              Desligar o anular reglas ({inheritedScopeLabel})
            </div>
            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-md">
              {displayInheritedRules.map((r) => {
                const localOv = currentOverrides?.[r.id];
                const effectiveEnabled = localOv !== undefined ? localOv : r.enabled;
                const isOverridden = localOv !== undefined;

                return (
                  <div
                    key={r.id}
                    className={`px-2.5 py-2 flex items-start justify-between gap-2 text-xs ${
                      isOverridden ? 'bg-amber-50/50' : ''
                    }`}
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="font-medium text-slate-900 leading-snug">
                        {r.title}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {r.builtIn ? inheritedScopeLabel : 'Regla superior'}:{' '}
                        <strong>{r.enabled ? 'Activa' : 'Pausada'}</strong>
                        {isOverridden && (
                          <span className="ml-1.5 text-amber-800 font-semibold">
                            → {effectiveEnabled ? 'Activada solo aquí' : 'Desligada aquí'}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={readOnly}
                        onClick={() => onSetRuleOverride(r.id, !effectiveEnabled)}
                        className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded border whitespace-nowrap disabled:opacity-50 ${
                          effectiveEnabled
                            ? 'bg-white border-slate-200 text-slate-700 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200'
                            : 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                        }`}
                      >
                        <Unlink className="w-3 h-3" />
                        {effectiveEnabled ? 'Desligar' : 'Activar'}
                      </button>
                      {isOverridden && !readOnly && (
                        <button
                          type="button"
                          aria-label={`Restaurar regla ${r.title}`}
                          title={`Volver a estado de ${inheritedScopeLabel}`}
                          onClick={() => onSetRuleOverride(r.id, undefined)}
                          className="p-1 text-slate-400 hover:text-indigo-700"
                        >
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
