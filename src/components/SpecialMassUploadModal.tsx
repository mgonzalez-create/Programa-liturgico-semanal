import {
  FileText,
  Palette,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useState } from 'react';
import {
  Brother,
  LiturgicalRule,
  SpecialMassDay,
  SpecialMassDesignConfig,
  SpecialMassDesignPreset,
  SpecialMassFolder,
  SpecialMassSchedule,
} from '../types/liturgy';
import {
  createDefaultDesignConfig,
  parseImportedDesignPresetJson,
  parsePastedSpecialMassTemplate,
} from '../utils/specialMassDesign';
import {
  createDefaultSpecialMassGroups,
  generateSpecialMassSchedule,
} from '../utils/specialMassEngine';

interface SpecialMassUploadModalProps {
  folders: SpecialMassFolder[];
  defaultFolderId: string;
  designPresets: SpecialMassDesignPreset[];
  activeSchedule: SpecialMassSchedule | null;
  activeScheduleReadOnly: boolean;
  effectiveBrothers: Brother[];
  effectiveRules: LiturgicalRule[];
  priorSchedules: SpecialMassSchedule[];
  initialMode?: 'schedule' | 'design';
  onClose: () => void;
  onCreateScheduleFromTemplate: (schedule: SpecialMassSchedule) => void;
  onSaveDesignPreset: (
    name: string,
    description: string | undefined,
    design: SpecialMassDesignConfig,
    source: SpecialMassDesignPreset['source'],
  ) => string;
  onApplyDesignToActive: (design: SpecialMassDesignConfig, presetId?: string) => void;
  onNotify?: (message: string) => void;
}

const SAMPLE_TEMPLATE = `21 g1 humanistas
22
23
24
25 g1 novicios — Christmas Day
26 g2 novicios — St. Stephen
27 g2 humanistas — Holy Family
28 g2 novicios — Holy Innocents
29
30
31
1
2
3 g3 humanistas — Anniversary of the Founding
4 g2 novicios
5 g3 novicios — Epiphany`;

export function SpecialMassUploadModal({
  folders,
  defaultFolderId,
  designPresets,
  activeSchedule,
  activeScheduleReadOnly,
  effectiveBrothers,
  effectiveRules,
  priorSchedules,
  initialMode = 'schedule',
  onClose,
  onCreateScheduleFromTemplate,
  onSaveDesignPreset,
  onApplyDesignToActive,
  onNotify,
}: SpecialMassUploadModalProps) {
  const [mode, setMode] = useState<'schedule' | 'design'>(initialMode);

  // Schedule template upload/paste states
  const [targetFolderId, setTargetFolderId] = useState<string>(
    defaultFolderId || folders[0]?.id || '',
  );
  const [templateTitle, setTemplateTitle] = useState('SPECIAL LITURGY SCHEDULES');
  const [templateSubtitle, setTemplateSubtitle] = useState('');
  const [startMonth, setStartMonth] = useState(12);
  const [startYear, setStartYear] = useState(2026);
  const [chosenPresetId, setChosenPresetId] = useState(
    designPresets[0]?.id ?? '',
  );
  const [rawTemplateText, setRawTemplateText] = useState('');

  // Visual design JSON upload/paste states
  const [rawDesignJson, setRawDesignJson] = useState('');
  const [applyToCurrent, setApplyToCurrent] = useState(Boolean(activeSchedule));

  const parsedPreview = rawTemplateText.trim()
    ? parsePastedSpecialMassTemplate(rawTemplateText, startYear, startMonth)
    : null;

  const handleUploadTemplateFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      setRawTemplateText(content);
      if (!templateTitle || templateTitle === 'SPECIAL LITURGY SCHEDULES') {
        setTemplateTitle(
          file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').toUpperCase(),
        );
      }
    } catch {
      onNotify?.('No se pudo leer el archivo de programa.');
    }
    e.target.value = '';
  };

  const handleUploadDesignFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const content = await file.text();
      setRawDesignJson(content);
    } catch {
      onNotify?.('No se pudo leer el archivo JSON de diseño.');
    }
    e.target.value = '';
  };

  const handleBuildScheduleFromTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedPreview || parsedPreview.days.length === 0) {
      onNotify?.('Pega al menos un día (ej. "21 g1 humanistas") para generar el programa.');
      return;
    }

    const groups = createDefaultSpecialMassGroups();
    const validGroupIds = new Set(groups.map((g) => g.id));
    const days: SpecialMassDay[] = parsedPreview.days.map((d) => {
      const parsedDate = new Date(`${d.isoDate}T00:00:00Z`);
      const isSunday = parsedDate.getUTCDay() === 0;
      const safeGroupId = validGroupIds.has(d.groupId) ? d.groupId : groups[0].id;
      return {
        isoDate: d.isoDate,
        dayNumber: d.dayNumber,
        weekdayLabel: d.weekdayLabel,
        ...(d.feastLabel ? { feastLabel: d.feastLabel } : {}),
        groupId: safeGroupId,
        reader1: '',
        ...(isSunday ? { reader2: '' } : {}),
        gifts: ['', ''],
        crossBearer: '',
        thurifer: '',
      };
    });

    const preset = designPresets.find((p) => p.id === chosenPresetId);
    const createdRaw: SpecialMassSchedule = {
      id: `special-${Date.now()}`,
      folderId: targetFolderId || folders[0]?.id || 'folder-christmas',
      title: (templateTitle.trim() || 'SPECIAL LITURGY SCHEDULES').toUpperCase(),
      subtitle:
        templateSubtitle.trim() ||
        `${parsedPreview.startDate} – ${parsedPreview.endDate}`,
      startDate: parsedPreview.startDate,
      endDate: parsedPreview.endDate,
      hideOratories: true,
      accentColor: 'crimson',
      designPresetId: preset?.id,
      design: preset?.design ?? createDefaultDesignConfig('crimson'),
      isLocked: false,
      groups,
      days,
      homilies: [],
      notes:
        'Readings: Latin* / *Spanish\n' +
        'All readings and the sung Alleluia verse should be practiced beforehand.\n' +
        'Please be sure ask Br. Luca Giacometti if you have any doubts.',
      createdAtIso: new Date().toISOString(),
      updatedAtIso: new Date().toISOString(),
    };

    const generated = generateSpecialMassSchedule(
      createdRaw,
      effectiveBrothers,
      effectiveRules,
      0,
      false,
      priorSchedules,
    );

    onCreateScheduleFromTemplate(generated);
    onNotify?.(
      `Programa "${generated.title}" creado con ${generated.days.length} días y todos los acólitos/roles asignados.`,
    );
    onClose();
  };

  const handleImportVisualDesign = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseImportedDesignPresetJson(rawDesignJson);
    if (!parsed) {
      onNotify?.('El JSON no tiene un formato de diseño válido.');
      return;
    }

    const savedId = onSaveDesignPreset(
      parsed.name,
      parsed.description,
      parsed.design,
      'custom',
    );

    if (applyToCurrent && activeSchedule) {
      if (activeScheduleReadOnly) {
        onNotify?.(
          `Formato "${parsed.name}" guardado. Pulsa "Editar" en la hoja para aplicarlo.`,
        );
      } else {
        onApplyDesignToActive(parsed.design, savedId);
        onNotify?.(`Formato "${parsed.name}" subido y aplicado a la hoja actual.`);
      }
    } else {
      onNotify?.(`Formato "${parsed.name}" agregado a tus Formatos.`);
    }
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[1px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Subir o pegar diseño o programa"
    >
      <div className="bg-white border border-slate-200 rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-indigo-700 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Subir o pegar diseño prehecho
              </h2>
              <p className="text-[11px] text-slate-500">
                Pega un programa de fechas y grupos para generar los roles al instante, o sube un diseño visual (.json)
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Cerrar ventana"
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-800 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-5 pt-3 border-b border-slate-200 flex items-center gap-2 bg-white">
          <button
            type="button"
            onClick={() => setMode('schedule')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors ${
              mode === 'schedule'
                ? 'border-indigo-700 text-indigo-800'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Pegar programa (fechas + grupos → generar roles)
          </button>
          <button
            type="button"
            onClick={() => setMode('design')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold border-b-2 transition-colors ${
              mode === 'design'
                ? 'border-indigo-700 text-indigo-800'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            Subir diseño visual (.json)
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {mode === 'schedule' ? (
            <form onSubmit={handleBuildScheduleFromTemplate} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Carpeta destino
                  </label>
                  <select
                    value={targetFolderId}
                    onChange={(e) => setTargetFolderId(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                  >
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Formato visual a usar
                  </label>
                  <select
                    value={chosenPresetId}
                    onChange={(e) => setChosenPresetId(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                  >
                    {designPresets.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Título de la hoja
                  </label>
                  <input
                    type="text"
                    required
                    value={templateTitle}
                    onChange={(e) => setTemplateTitle(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Mes inicial
                  </label>
                  <select
                    value={startMonth}
                    onChange={(e) => setStartMonth(Number(e.target.value))}
                    className="w-full bg-white border border-slate-200 rounded px-2 py-1.5 text-xs"
                  >
                    {[
                      'Enero',
                      'Febrero',
                      'Marzo',
                      'Abril',
                      'Mayo',
                      'Junio',
                      'Julio',
                      'Agosto',
                      'Septiembre',
                      'Octubre',
                      'Noviembre',
                      'Diciembre',
                    ].map((name, idx) => (
                      <option key={name} value={idx + 1}>
                        {idx + 1} · {name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                    Año inicial
                  </label>
                  <input
                    type="number"
                    min={2020}
                    max={2040}
                    value={startYear}
                    onChange={(e) => setStartYear(Number(e.target.value) || 2026)}
                    className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Subtítulo opcional
                </label>
                <input
                  type="text"
                  value={templateSubtitle}
                  onChange={(e) => setTemplateSubtitle(e.target.value)}
                  placeholder="Si se deja vacío se usará el rango automático de fechas"
                  className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[11px] font-semibold text-slate-700">
                    Pega aquí los días y grupos (ej. &quot;21 g1 humanistas&quot; o línea por línea)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRawTemplateText(SAMPLE_TEMPLATE)}
                      className="text-[11px] font-medium text-indigo-700 hover:underline"
                    >
                      Cargar ejemplo Navidad
                    </button>
                    <label className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-slate-100 border border-slate-200 rounded cursor-pointer hover:bg-slate-200/70">
                      <Upload className="w-3 h-3 text-indigo-700" />
                      Subir .txt / .csv
                      <input
                        type="file"
                        accept=".txt,.csv,text/plain"
                        onChange={handleUploadTemplateFile}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
                <textarea
                  rows={7}
                  required
                  value={rawTemplateText}
                  onChange={(e) => setRawTemplateText(e.target.value)}
                  placeholder={'21 g1 humanistas\n22\n25 g1 novicios — Christmas Day\n26 g2 novicios'}
                  className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-xs font-mono focus:outline-none focus:border-indigo-600"
                />
              </div>

              {parsedPreview && (
                <div className="p-2.5 rounded border border-indigo-200 bg-indigo-50/50 text-xs text-indigo-950 flex flex-wrap items-center justify-between gap-2">
                  {parsedPreview.days.length > 0 ? (
                    <>
                      <span>
                        Detectados <strong>{parsedPreview.days.length} días</strong> (
                        {parsedPreview.startDate} → {parsedPreview.endDate}) ·{' '}
                        {parsedPreview.explicitGroupCount} cambio(s) de grupo
                      </span>
                      <span className="text-[11px] text-indigo-700">
                        Se asignarán acólitos por tamaño y rotación histórica
                      </span>
                    </>
                  ) : (
                    <span className="text-amber-800">
                      No se detectaron días todavía. Incluye números de día (ej. 21, 22, 25 g1 novicios).
                    </span>
                  )}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={!parsedPreview || parsedPreview.days.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-indigo-700 rounded hover:bg-indigo-800 disabled:opacity-50"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Crear y generar acólitos y roles
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleImportVisualDesign} className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded border border-dashed border-indigo-300 bg-indigo-50/40">
                <div className="text-xs text-slate-700">
                  Sube un archivo de formato <span className="font-mono font-semibold">.json</span> o pega su contenido abajo.
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-indigo-300 text-indigo-800 rounded cursor-pointer hover:bg-indigo-50">
                  <Upload className="w-3.5 h-3.5" />
                  Elegir archivo .json
                  <input
                    type="file"
                    accept=".json,application/json"
                    onChange={handleUploadDesignFile}
                    className="hidden"
                  />
                </label>
              </div>

              <textarea
                rows={7}
                required
                value={rawDesignJson}
                onChange={(e) => setRawDesignJson(e.target.value)}
                placeholder='{"name": "Mi Diseño Navideño", "design": {"fontFamily": "Cinzel", "titleColor": "#991b1b", ...}}'
                className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-xs font-mono focus:outline-none focus:border-indigo-600"
              />

              {activeSchedule && (
                <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={applyToCurrent}
                    onChange={(e) => setApplyToCurrent(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-700"
                  />
                  Aplicar también a la hoja abierta ({activeSchedule.title})
                </label>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-900"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-indigo-700 rounded hover:bg-indigo-800"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Subir y guardar formato
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
