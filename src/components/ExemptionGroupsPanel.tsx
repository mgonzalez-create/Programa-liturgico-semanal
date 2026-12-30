import { ChevronDown, Plus, RotateCcw, ShieldCheck, ShieldOff, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Brother, ExemptionGroup } from '../types/liturgy';
import {
  isExemptionGroupActiveForScopes,
  RuleAndExemptionScope,
} from '../utils/exemptionAndRuleUtils';
import { useI18n } from '../i18n/I18nContext';
import { EXTRA_UI_STRINGS } from '../i18n/extraStrings';
import { canBrotherRead } from '../utils/schedulerEngine';

interface ExemptionGroupsPanelProps {
  exemptionGroups: ExemptionGroup[];
  brothers: Brother[];
  scopeLabel: string;
  inheritedScopes?: RuleAndExemptionScope[];
  currentOverrides?: Record<string, boolean>;
  readOnly?: boolean;
  defaultExpandedCards?: boolean;
  onToggleScopeOverride: (groupId: string, nextValue: boolean | undefined) => void;
  onCreateGroup: (title: string, description: string | undefined, defaultActive: boolean) => void;
  onDeleteGroup: (groupId: string) => void;
  onAddMember: (groupId: string, brotherId: string) => void;
  onRemoveMember: (groupId: string, brotherId: string) => void;
  onToggleCanRead: (brotherId: string) => void;
  onToggleExcludeBrother: (brotherId: string) => void;
  onUnlockReadOnly?: () => void;
}

export function ExemptionGroupsPanel({
  exemptionGroups,
  brothers,
  scopeLabel,
  inheritedScopes = [],
  currentOverrides,
  readOnly = false,
  defaultExpandedCards = true,
  onToggleScopeOverride,
  onCreateGroup,
  onDeleteGroup,
  onAddMember,
  onRemoveMember,
  onToggleCanRead,
  onToggleExcludeBrother,
  onUnlockReadOnly,
}: ExemptionGroupsPanelProps) {
  const { language } = useI18n();
  const vTxt = EXTRA_UI_STRINGS[language].views;
  const [creatingGroup, setCreatingGroup] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newDefaultActive, setNewDefaultActive] = useState(true);
  const [addingGroupId, setAddingGroupId] = useState<string | null>(null);
  const [expandedByGroup, setExpandedByGroup] = useState<Record<string, boolean>>({});

  const isExpanded = (groupId: string, isActive: boolean): boolean => {
    if (expandedByGroup[groupId] !== undefined) return expandedByGroup[groupId];
    return defaultExpandedCards ? true : isActive;
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTitle.trim();
    if (!clean) return;
    onCreateGroup(clean, newDesc.trim() || undefined, newDefaultActive);
    setNewTitle('');
    setNewDesc('');
    setNewDefaultActive(true);
    setCreatingGroup(false);
  };

  return (
    <div className="space-y-3">
      {/* Header + Create Custom Exemption Group */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="space-y-0.5 min-w-0">
            <h2 className="text-sm font-semibold text-slate-900">{vTxt.exemptTitle}</h2>
            <p className="text-[11px] text-slate-500">
              Activa o desactiva cada grupo para {scopeLabel} sin alterar los demás documentos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreatingGroup((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            Nuevo grupo
          </button>
        </div>

        {creatingGroup && (
          <form
            onSubmit={handleCreateSubmit}
            className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2"
          >
            <div className="text-xs font-semibold text-slate-800">
              Generar grupo de exentos
            </div>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Ej. Schola, Maestros de Ceremonias, Enfermería..."
              maxLength={48}
              className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
            />
            <input
              type="text"
              value={newDesc}
              onChange={(e) => setNewDesc(e.target.value)}
              placeholder="Descripción breve (opcional)"
              maxLength={90}
              className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
            />
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={newDefaultActive}
                onChange={(e) => setNewDefaultActive(e.target.checked)}
                className="rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
              />
              Activar exención por defecto al crearlo
            </label>
            <div className="flex items-center justify-end gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => setCreatingGroup(false)}
                className="px-2.5 py-1 text-xs text-slate-600 hover:text-slate-900"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-3 py-1 text-xs font-medium text-white bg-indigo-700 rounded hover:bg-indigo-800"
              >
                Crear grupo
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Individual Exemption Group Cards */}
      {exemptionGroups.map((group) => {
        const members = brothers.filter((b) => group.memberIds.includes(b.id));
        const availableToAdd = [...brothers]
          .filter((b) => b.active && !group.memberIds.includes(b.id))
          .sort((a, b) => a.name.localeCompare(b.name));
        const isAdding = addingGroupId === group.id;

        const inheritedActive = isExemptionGroupActiveForScopes(group, inheritedScopes);
        const localOverride = currentOverrides?.[group.id];
        const effectiveActive = localOverride !== undefined ? localOverride : inheritedActive;
        const hasLocalOverride = localOverride !== undefined;
        const expanded = isExpanded(group.id, effectiveActive);

        return (
          <div
            key={group.id}
            className={`bg-white border rounded-lg p-4 space-y-2.5 transition-colors ${
              effectiveActive ? 'border-amber-300/90' : 'border-slate-200'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  setExpandedByGroup((prev) => ({ ...prev, [group.id]: !expanded }))
                }
                className="text-left min-w-0 flex-1 space-y-0.5"
              >
                <div className="flex items-center gap-1.5 flex-wrap">
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-slate-400 transition-transform shrink-0 ${
                      expanded ? 'rotate-180' : ''
                    }`}
                  />
                  <h3 className="text-sm font-semibold text-slate-900 truncate">
                    {group.title}
                  </h3>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    ({members.length})
                  </span>
                  {!group.builtIn && (
                    <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                      Personalizado
                    </span>
                  )}
                </div>
                {group.description && (
                  <p className="text-[11px] text-slate-500 pl-5 line-clamp-2">
                    {group.description}
                  </p>
                )}
              </button>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={readOnly}
                  title={
                    readOnly
                      ? 'Pulsa Editar en el calendario para cambiar exenciones de esta semana'
                      : `Activar o desactivar exención de ${group.title} solo para ${scopeLabel}`
                  }
                  onClick={() => onToggleScopeOverride(group.id, !effectiveActive)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded border text-[11px] font-medium transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed ${
                    effectiveActive
                      ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {effectiveActive ? (
                    <>
                      <ShieldCheck className="w-3 h-3 text-amber-700" />
                      Exento activo
                    </>
                  ) : (
                    <>
                      <ShieldOff className="w-3 h-3 text-slate-400" />
                      Inactivo
                    </>
                  )}
                </button>

                <button
                  type="button"
                  aria-label={`Add member to ${group.title}`}
                  onClick={() => {
                    setAddingGroupId((cur) => (cur === group.id ? null : group.id));
                    if (!expanded) {
                      setExpandedByGroup((prev) => ({ ...prev, [group.id]: true }));
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 bg-white text-[11px] font-medium text-indigo-700 hover:bg-indigo-50 hover:border-indigo-200 transition-colors shrink-0 whitespace-nowrap"
                >
                  <Plus className="w-3 h-3" />
                  Add
                </button>

                {!group.builtIn && (
                  <button
                    type="button"
                    aria-label={`Eliminar grupo ${group.title}`}
                    onClick={() => onDeleteGroup(group.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 transition-colors shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {hasLocalOverride && (
              <div className="flex items-center justify-between gap-2 pl-5 text-[11px] text-indigo-800 bg-indigo-50/70 border border-indigo-100 rounded px-2.5 py-1">
                <span>
                  Modificado solo para {scopeLabel} ({effectiveActive ? 'exento aquí' : 'disponible aquí'})
                </span>
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() => onToggleScopeOverride(group.id, undefined)}
                  className="inline-flex items-center gap-1 font-medium hover:underline disabled:opacity-50"
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  Restaurar
                </button>
              </div>
            )}

            {readOnly && onUnlockReadOnly && (
              <div className="pl-5 text-[11px] text-slate-500">
                Semana en solo lectura ·{' '}
                <button
                  type="button"
                  onClick={onUnlockReadOnly}
                  className="text-indigo-700 font-medium hover:underline"
                >
                  Editar
                </button>{' '}
                para activar/desactivar exentos en esta semana.
              </div>
            )}

            {isAdding && (
              <div className="flex items-center gap-2 pt-0.5">
                <select
                  aria-label={`Select brother to add to ${group.title}`}
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) {
                      onAddMember(group.id, e.target.value);
                      setAddingGroupId(null);
                    }
                  }}
                  className="w-full bg-white border border-slate-300 rounded-md px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
                >
                  <option value="">Seleccionar hermano para añadir...</option>
                  {availableToAdd.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.group === 'novice' ? 'Novice' : 'Humanist'} · {b.year})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label={`Cancel adding to ${group.title}`}
                  onClick={() => setAddingGroupId(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {expanded && (
              <>
                {members.length === 0 ? (
                  <div className="py-2 text-xs text-slate-400">
                    No hay miembros en este grupo todavía.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {members.map((b) => {
                      const readable = canBrotherRead(b);
                      return (
                        <div
                          key={b.id}
                          className="py-1.5 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-slate-800 truncate">{b.name}</div>
                            <div className="text-[11px] text-slate-400">
                              {b.group === 'novice' ? 'Novice' : 'Humanist'} · {b.year}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onToggleCanRead(b.id)}
                              className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors whitespace-nowrap ${
                                readable
                                  ? 'bg-indigo-50 border-indigo-200 text-indigo-800 hover:bg-indigo-100'
                                  : 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-slate-100'
                              }`}
                            >
                              {readable ? 'Read' : 'No Read'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleExcludeBrother(b.id)}
                              title="Estado global del hermano en el roster"
                              className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors whitespace-nowrap ${
                                b.excludeFromAcolyte || effectiveActive
                                  ? 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                                  : 'bg-indigo-700 border-indigo-700 text-white hover:bg-indigo-800'
                              }`}
                            >
                              {effectiveActive
                                ? 'Exempt'
                                : b.excludeFromAcolyte
                                  ? 'Excluded'
                                  : 'Allowed'}
                            </button>
                            <button
                              type="button"
                              aria-label={`Remove ${b.name} from ${group.title}`}
                              title={`Remove ${b.name} from ${group.title}`}
                              onClick={() => onRemoveMember(group.id, b.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 transition-colors shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
