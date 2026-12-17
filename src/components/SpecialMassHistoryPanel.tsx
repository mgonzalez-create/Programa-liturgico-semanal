import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FolderOpen,
  History,
  Layers,
  Lock,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Brother,
  ExemptionGroup,
  LiturgicalRule,
  SpecialMassDay,
  SpecialMassFolder,
  SpecialMassSchedule,
  SpecialMassSubTab,
} from '../types/liturgy';
import {
  resolveEffectiveBrothers,
  resolveEffectiveRules,
} from '../utils/exemptionAndRuleUtils';
import { validateSpecialMassSchedule } from '../utils/specialMassEngine';

interface SpecialMassHistoryPanelProps {
  folders: SpecialMassFolder[];
  allSchedules: SpecialMassSchedule[];
  activeFolderId: string;
  activeScheduleId: string | null;
  brothers?: Brother[];
  rules?: LiturgicalRule[];
  exemptionGroups?: ExemptionGroup[];
  defaultScopeMode?: 'folder' | 'general';
  headingLabel?: string;
  onSelectProgram: (
    folderId: string,
    scheduleId: string,
    docTabId?: string,
    focusedDayIso?: string,
  ) => void;
  onDeleteProgram: (scheduleId: string) => void;
  onAddProgramDayGroup: (
    scheduleId: string,
    label: string,
    subtitle: string | undefined,
    dayIsos: string[],
  ) => void;
  onDeleteProgramDayGroup: (scheduleId: string, tabId: string) => void;
}

function formatDayShort(day: SpecialMassDay): string {
  return `${day.weekdayLabel.slice(0, 3)} ${day.dayNumber}`;
}

export function SpecialMassHistoryPanel({
  folders,
  allSchedules,
  activeFolderId,
  activeScheduleId,
  brothers,
  rules,
  exemptionGroups,
  defaultScopeMode = 'folder',
  headingLabel = 'History',
  onSelectProgram,
  onDeleteProgram,
  onAddProgramDayGroup,
  onDeleteProgramDayGroup,
}: SpecialMassHistoryPanelProps) {
  const [scopeMode, setScopeMode] = useState<'folder' | 'general'>(defaultScopeMode);
  const [searchQuery, setSearchQuery] = useState('');
  const [generalFolderFilter, setGeneralFolderFilter] = useState<string>('all');
  const [expandedProgramIds, setExpandedProgramIds] = useState<Set<string>>(
    () => new Set(activeScheduleId ? [activeScheduleId] : []),
  );

  // Inline day-group creator inside a unified program entry
  const [groupingProgramId, setGroupingProgramId] = useState<string | null>(null);
  const [groupLabel, setGroupLabel] = useState('');
  const [groupSubtitle, setGroupSubtitle] = useState('');
  const [groupDayIsos, setGroupDayIsos] = useState<string[]>([]);

  const folderNameById = useMemo(
    () => new Map(folders.map((f) => [f.id, f.name])),
    [folders],
  );

  const folderCount = useMemo(
    () => allSchedules.filter((s) => s.folderId === activeFolderId).length,
    [allSchedules, activeFolderId],
  );

  const filteredPrograms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...allSchedules]
      .filter((s) => {
        if (scopeMode === 'folder') {
          if (s.folderId !== activeFolderId) return false;
        } else if (generalFolderFilter !== 'all' && s.folderId !== generalFolderFilter) {
          return false;
        }
        if (!q) return true;
        const folderName = (folderNameById.get(s.folderId) ?? '').toLowerCase();
        return (
          s.title.toLowerCase().includes(q) ||
          s.subtitle.toLowerCase().includes(q) ||
          folderName.includes(q) ||
          s.startDate.includes(q)
        );
      })
      .sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso));
  }, [
    allSchedules,
    scopeMode,
    activeFolderId,
    generalFolderFilter,
    searchQuery,
    folderNameById,
  ]);

  const toggleExpand = (id: string) => {
    setExpandedProgramIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const openGroupFormForProgram = (sched: SpecialMassSchedule) => {
    if (groupingProgramId === sched.id) {
      setGroupingProgramId(null);
      return;
    }
    setGroupingProgramId(sched.id);
    setGroupLabel('');
    setGroupSubtitle('');
    setGroupDayIsos(sched.days.slice(0, Math.min(4, sched.days.length)).map((d) => d.isoDate));
    setExpandedProgramIds((prev) => new Set(prev).add(sched.id));
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <History className="w-4 h-4 text-indigo-700 shrink-0" />
            <h2 className="text-sm font-semibold text-slate-900 truncate">
              {headingLabel}
            </h2>
          </div>
          <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
            {allSchedules.length} en total
          </span>
        </div>

        {/* Toggle: Folder History vs General History */}
        <div className="grid grid-cols-2 gap-1 p-1 bg-slate-200/70 rounded-md">
          <button
            type="button"
            onClick={() => setScopeMode('folder')}
            className={`px-2 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              scopeMode === 'folder'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Esta carpeta ({folderCount})
          </button>
          <button
            type="button"
            onClick={() => setScopeMode('general')}
            className={`px-2 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
              scopeMode === 'general'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            General ({allSchedules.length})
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-1.5">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar programa o fecha..."
              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded focus:outline-none focus:border-indigo-600"
            />
          </div>
          {scopeMode === 'general' && folders.length > 1 && (
            <select
              aria-label="Filtrar historial general por carpeta"
              value={generalFolderFilter}
              onChange={(e) => setGeneralFolderFilter(e.target.value)}
              className="bg-white border border-slate-200 rounded px-2 py-1.5 text-xs text-slate-700"
            >
              <option value="all">Todas las carpetas</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {filteredPrograms.length === 0 ? (
        <div className="px-5 py-5 text-xs text-slate-500 text-center">
          No hay programas en esta vista de historial.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 max-h-[420px] overflow-y-auto">
          {filteredPrograms.map((sched) => {
            const isActive = sched.id === activeScheduleId;
            const isExpanded = expandedProgramIds.has(sched.id);
            const folderName = folderNameById.get(sched.folderId) ?? 'Carpeta';
            const subGroups: SpecialMassSubTab[] = sched.customTabs ?? [];
            const assignedToGroupSet = new Set(
              subGroups.flatMap((g) => g.dayIsos),
            );
            const ungroupedDays = sched.days.filter(
              (d) => !assignedToGroupSet.has(d.isoDate),
            );
            const canDelete =
              allSchedules.filter((x) => x.folderId === sched.folderId).length > 1 ||
              scopeMode === 'general';

            const folderObj = folders.find((f) => f.id === sched.folderId);
            const docViolations =
              brothers && rules
                ? validateSpecialMassSchedule(
                    sched,
                    resolveEffectiveBrothers(
                      brothers,
                      exemptionGroups ?? [],
                      [...(folderObj ? [folderObj] : []), sched],
                    ),
                    resolveEffectiveRules(rules, [
                      ...(folderObj ? [folderObj] : []),
                      sched,
                    ]),
                  )
                : null;
            const docErrors =
              docViolations?.filter((v) => v.severity === 'error').length ?? 0;

            return (
              <div
                key={sched.id}
                className={isActive ? 'bg-indigo-50/40' : 'bg-white'}
              >
                {/* Single unified entry for all days in this multi-day program */}
                <div className="px-4 py-2.5 flex items-start justify-between gap-2">
                  <button
                    type="button"
                    aria-label={`Desplegar días y grupos de ${sched.title}`}
                    onClick={() => toggleExpand(sched.id)}
                    className="p-0.5 mt-0.5 text-slate-400 hover:text-slate-700 shrink-0"
                  >
                    {isExpanded ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onSelectProgram(
                        sched.folderId,
                        sched.id,
                        'general',
                        sched.days[0]?.isoDate,
                      )
                    }
                    className="flex-1 min-w-0 text-left space-y-0.5"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-xs font-semibold text-slate-900 truncate">
                        {sched.title}
                      </span>
                      {sched.isLocked !== false && (
                        <Lock
                          className="w-3 h-3 text-slate-400 shrink-0"
                          aria-label="Protegido en historial"
                        />
                      )}
                      {isActive && (
                        <span className="text-[10px] font-semibold text-indigo-700 shrink-0">
                          · Activo
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums truncate">
                      {scopeMode === 'general' ? `${folderName} · ` : ''}
                      {sched.startDate} → {sched.endDate} · {sched.days.length}{' '}
                      {sched.days.length === 1 ? 'día' : 'días'}
                      {subGroups.length > 0
                        ? ` · ${subGroups.length} ${subGroups.length === 1 ? 'grupo' : 'grupos'}`
                        : ''}
                    </div>
                    {docViolations && (
                      <div
                        className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                          docViolations.length === 0
                            ? 'text-emerald-700'
                            : docErrors > 0
                              ? 'text-rose-700'
                              : 'text-amber-700'
                        }`}
                        title={
                          docViolations[0]?.message ?? 'Todas las reglas litúrgicas en orden'
                        }
                      >
                        {docViolations.length === 0 ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 shrink-0" />
                            <span>Reglas OK</span>
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>
                              {docViolations.length}{' '}
                              {docViolations.length === 1
                                ? 'fallo de regla'
                                : 'fallos de regla'}
                            </span>
                          </>
                        )}
                      </div>
                    )}
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    {sched.days.length > 1 && (
                      <button
                        type="button"
                        title="Agrupar días dentro de este programa"
                        onClick={() => openGroupFormForProgram(sched)}
                        className="p-1 text-slate-400 hover:text-indigo-700"
                      >
                        <Layers className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canDelete && (
                      <button
                        type="button"
                        aria-label={`Eliminar programa ${sched.title}`}
                        onClick={() => onDeleteProgram(sched.id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Expanded view: all sub-groups and days kept neatly inside this single program */}
                {isExpanded && (
                  <div className="px-4 pb-3 pl-9 space-y-2">
                    <div className="text-[11px] text-slate-500">
                      Todos los días de este diseño permanecen unidos aquí dentro:
                    </div>

                    {subGroups.length > 0 && (
                      <div className="space-y-1">
                        {subGroups.map((sg) => {
                          const sgDays = sched.days.filter((d) =>
                            sg.dayIsos.includes(d.isoDate),
                          );
                          return (
                            <div
                              key={sg.id}
                              className="px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2 text-[11px]"
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  onSelectProgram(
                                    sched.folderId,
                                    sched.id,
                                    `custom:${sg.id}`,
                                    sgDays[0]?.isoDate ?? sched.days[0]?.isoDate,
                                  )
                                }
                                className="flex-1 min-w-0 text-left hover:text-indigo-800"
                              >
                                <div className="font-semibold text-slate-800 truncate flex items-center gap-1">
                                  <FolderOpen className="w-3 h-3 text-indigo-600 shrink-0" />
                                  {sg.label}
                                </div>
                                <div className="text-[10px] text-slate-500 truncate tabular-nums">
                                  {sgDays.map(formatDayShort).join(', ') || 'Sin días'}
                                </div>
                              </button>
                              <button
                                type="button"
                                aria-label={`Eliminar grupo ${sg.label}`}
                                onClick={() =>
                                  onDeleteProgramDayGroup(sched.id, sg.id)
                                }
                                className="text-slate-400 hover:text-rose-600 p-0.5 shrink-0"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Quick access to ungrouped / individual days inside this same program */}
                    <div className="flex flex-wrap gap-1">
                      {(subGroups.length > 0 ? ungroupedDays : sched.days).map((d) => (
                        <button
                          key={d.isoDate}
                          type="button"
                          onClick={() =>
                            onSelectProgram(
                              sched.folderId,
                              sched.id,
                              `day:${d.isoDate}`,
                              d.isoDate,
                            )
                          }
                          className="px-1.5 py-0.5 text-[10px] font-medium rounded border border-slate-200 bg-white text-slate-700 hover:border-indigo-400 hover:text-indigo-800 tabular-nums"
                        >
                          {formatDayShort(d)}
                        </button>
                      ))}
                      {sched.days.length > 1 && (
                        <button
                          type="button"
                          onClick={() => openGroupFormForProgram(sched)}
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-medium rounded border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100"
                        >
                          <Plus className="w-2.5 h-2.5" />
                          Grupo
                        </button>
                      )}
                    </div>

                    {groupingProgramId === sched.id && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (!groupLabel.trim() || groupDayIsos.length === 0) return;
                          onAddProgramDayGroup(
                            sched.id,
                            groupLabel.trim(),
                            groupSubtitle.trim() || undefined,
                            groupDayIsos,
                          );
                          setGroupingProgramId(null);
                          setGroupLabel('');
                          setGroupSubtitle('');
                        }}
                        className="p-2.5 bg-slate-50 border border-slate-200 rounded space-y-2"
                      >
                        <div className="text-[11px] font-semibold text-slate-800">
                          Crear sub-grupo dentro de {sched.title}
                        </div>
                        <input
                          type="text"
                          required
                          value={groupLabel}
                          onChange={(e) => setGroupLabel(e.target.value)}
                          placeholder="Ej. Octava de Navidad, Pre-Navidad..."
                          maxLength={45}
                          className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs"
                        />
                        <input
                          type="text"
                          value={groupSubtitle}
                          onChange={(e) => setGroupSubtitle(e.target.value)}
                          placeholder="Subtítulo opcional"
                          maxLength={80}
                          className="w-full bg-white border border-slate-200 rounded px-2 py-1 text-xs"
                        />
                        <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                          {sched.days.map((d) => {
                            const checked = groupDayIsos.includes(d.isoDate);
                            return (
                              <label
                                key={d.isoDate}
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 text-[10px] rounded border cursor-pointer tabular-nums ${
                                  checked
                                    ? 'bg-indigo-50 border-indigo-400 text-indigo-900'
                                    : 'bg-white border-slate-200 text-slate-700'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setGroupDayIsos((prev) =>
                                      prev.includes(d.isoDate)
                                        ? prev.filter((x) => x !== d.isoDate)
                                        : [...prev, d.isoDate],
                                    )
                                  }
                                />
                                {formatDayShort(d)}
                              </label>
                            );
                          })}
                        </div>
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setGroupingProgramId(null)}
                            className="px-2 py-1 text-[11px] text-slate-600"
                          >
                            Cancelar
                          </button>
                          <button
                            type="submit"
                            className="px-2.5 py-1 text-[11px] font-medium text-white bg-indigo-700 rounded hover:bg-indigo-800"
                          >
                            Crear grupo
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
