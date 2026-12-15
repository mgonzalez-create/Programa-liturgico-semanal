import {
  Check,
  Copy,
  Download,
  Lock,
  Palette,
  Plus,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Wand2,
} from 'lucide-react';
import { useState } from 'react';
import {
  SpecialMassBorderStyle,
  SpecialMassDensity,
  SpecialMassDesignConfig,
  SpecialMassDesignPreset,
  SpecialMassFlourishStyle,
  SpecialMassFontFamily,
  SpecialMassHeaderStyle,
} from '../types/liturgy';
import {
  generateOfflineLiturgicalDesign,
  LiturgicalSeasonMood,
  parseImportedDesignPresetJson,
  SPECIAL_MASS_FONT_OPTIONS,
} from '../utils/specialMassDesign';

interface SpecialMassDesignEditorProps {
  design: SpecialMassDesignConfig;
  activePresetId?: string;
  scheduleTitle: string;
  daysCount: number;
  presets: SpecialMassDesignPreset[];
  readOnly: boolean;
  onUnlockReadOnly: () => void;
  onChangeDesign: (nextDesign: SpecialMassDesignConfig, presetId?: string) => void;
  onSavePreset: (
    name: string,
    description: string | undefined,
    design: SpecialMassDesignConfig,
    source: SpecialMassDesignPreset['source'],
  ) => string;
  onDeletePreset: (presetId: string) => void;
  onNotify?: (message: string) => void;
}

type StudioTab = 'formats' | 'editor' | 'generator';

export function SpecialMassDesignEditor({
  design,
  activePresetId,
  scheduleTitle,
  daysCount,
  presets,
  readOnly,
  onUnlockReadOnly,
  onChangeDesign,
  onSavePreset,
  onDeletePreset,
  onNotify,
}: SpecialMassDesignEditorProps) {
  const [studioTab, setStudioTab] = useState<StudioTab>('formats');

  // Add / save format states
  const [addingFormat, setAddingFormat] = useState(false);
  const [newFormatName, setNewFormatName] = useState('');
  const [newFormatDesc, setNewFormatDesc] = useState('');
  const [importingJson, setImportingJson] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);

  // Generator states (AI + Offline)
  const [genPrompt, setGenPrompt] = useState('');
  const [seasonMood, setSeasonMood] = useState<LiturgicalSeasonMood>('auto');
  const [aiLoading, setAiLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [lastGeneratedMeta, setLastGeneratedMeta] = useState<{
    name: string;
    rationale: string;
    source: 'ai' | 'offline';
    design: SpecialMassDesignConfig;
  } | null>(null);
  const [offlineVariant, setOfflineVariant] = useState(0);

  const patchDesign = (patch: Partial<SpecialMassDesignConfig>) => {
    if (readOnly) {
      onNotify?.('Documento en solo lectura. Pulsa "Editar" para modificar el diseño.');
      return;
    }
    onChangeDesign({ ...design, ...patch }, undefined);
  };

  const handleSaveCurrentAsFormat = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newFormatName.trim();
    if (!clean) return;
    const savedId = onSavePreset(
      clean,
      newFormatDesc.trim() || undefined,
      design,
      'custom',
    );
    if (!readOnly) {
      onChangeDesign(design, savedId);
    }
    setNewFormatName('');
    setNewFormatDesc('');
    setAddingFormat(false);
  };

  const handleImportFormatJson = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseImportedDesignPresetJson(importJsonText);
    if (!parsed) {
      onNotify?.('El JSON de formato no es válido.');
      return;
    }
    const savedId = onSavePreset(
      parsed.name,
      parsed.description,
      parsed.design,
      'custom',
    );
    if (!readOnly) {
      onChangeDesign(parsed.design, savedId);
    }
    setImportJsonText('');
    setImportingJson(false);
    onNotify?.(`Formato "${parsed.name}" agregado e importado.`);
  };

  const handleCopyDesignJson = async () => {
    const payload = JSON.stringify(
      {
        name:
          presets.find((p) => p.id === activePresetId)?.name ||
          `${scheduleTitle} Format`,
        design,
      },
      null,
      2,
    );
    try {
      await navigator.clipboard.writeText(payload);
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
      onNotify?.('JSON del formato copiado al portapapeles.');
    } catch {
      onNotify?.('No se pudo copiar el JSON.');
    }
  };

  const handleGenerateWithAi = async () => {
    if (readOnly) {
      onNotify?.('Pulsa "Editar" primero para aplicar un nuevo diseño.');
      return;
    }
    setAiLoading(true);
    setGenError(null);
    try {
      const response = await fetch('/api/gemini/special-mass-design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: genPrompt.trim(),
          seasonMood,
          scheduleTitle,
          daysCount,
        }),
      });
      const data = (await response.json()) as {
        error?: string;
        presetName?: string;
        designRationale?: string;
        design?: SpecialMassDesignConfig;
      };
      if (!response.ok || !data.design) {
        throw new Error(data.error || `Error ${response.status} al generar diseño con IA.`);
      }
      const nextDesign: SpecialMassDesignConfig = {
        ...design,
        ...data.design,
      };
      onChangeDesign(nextDesign, undefined);
      setLastGeneratedMeta({
        name: data.presetName || 'Diseño IA',
        rationale: data.designRationale || 'Diseño generado con IA.',
        source: 'ai',
        design: nextDesign,
      });
      onNotify?.(`Diseño "${data.presetName || 'IA'}" aplicado a la hoja.`);
    } catch (err) {
      setGenError(
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con el generador de IA.',
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleGenerateOffline = () => {
    if (readOnly) {
      onNotify?.('Pulsa "Editar" primero para aplicar un nuevo diseño.');
      return;
    }
    const nextVariant = offlineVariant + 1;
    setOfflineVariant(nextVariant);
    setGenError(null);
    const result = generateOfflineLiturgicalDesign({
      prompt: genPrompt.trim() || scheduleTitle,
      seasonMood,
      variantIndex: nextVariant,
    });
    const nextDesign: SpecialMassDesignConfig = {
      ...design,
      ...result.design,
    };
    onChangeDesign(nextDesign, undefined);
    setLastGeneratedMeta({
      name: result.presetName,
      rationale: result.designRationale,
      source: 'offline',
      design: nextDesign,
    });
    onNotify?.(`Diseño local "${result.presetName}" aplicado.`);
  };

  return (
    <div className="no-print bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-indigo-700 shrink-0" />
          <div>
            <h3 className="text-xs font-semibold text-slate-900">
              Formatos, editor visual y generador de diseños
            </h3>
            <p className="text-[11px] text-slate-500">
              Personaliza fuente, tamaños, colores, marcos y guarda formatos reutilizables
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-md">
          {(
            [
              { id: 'formats', label: `Formatos (${presets.length})` },
              { id: 'editor', label: 'Editar fuente y colores' },
              { id: 'generator', label: 'Generador IA / Offline' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStudioTab(t.id)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                studioTab === t.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {readOnly && (
        <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 flex items-center justify-between gap-2 text-xs text-amber-900">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            Este programa está en solo lectura. Desbloquéalo para aplicar o editar su diseño.
          </span>
          <button
            type="button"
            onClick={onUnlockReadOnly}
            className="px-2.5 py-1 font-semibold bg-white border border-amber-300 rounded hover:bg-amber-100 whitespace-nowrap shrink-0"
          >
            Editar
          </button>
        </div>
      )}

      <div className="p-4">
        {studioTab === 'formats' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-slate-600">
                Selecciona un formato para aplicarlo a la hoja actual o agrega uno nuevo.
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setAddingFormat((v) => !v);
                    setImportingJson(false);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Agregar formato
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setImportingJson((v) => !v);
                    setAddingFormat(false);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  <Upload className="w-3 h-3" />
                  Importar JSON
                </button>
                <button
                  type="button"
                  onClick={handleCopyDesignJson}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                >
                  {copiedJson ? (
                    <Check className="w-3 h-3 text-emerald-600" />
                  ) : (
                    <Copy className="w-3 h-3" />
                  )}
                  {copiedJson ? 'Copiado' : 'Exportar JSON'}
                </button>
              </div>
            </div>

            {addingFormat && (
              <form
                onSubmit={handleSaveCurrentAsFormat}
                className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2"
              >
                <div className="text-xs font-semibold text-slate-800">
                  Guardar el diseño actual como nuevo formato reutilizable
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={newFormatName}
                    onChange={(e) => setNewFormatName(e.target.value)}
                    placeholder="Nombre del formato (ej. Navidad Pergamino Dorado)"
                    maxLength={60}
                    className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                  />
                  <input
                    type="text"
                    value={newFormatDesc}
                    onChange={(e) => setNewFormatDesc(e.target.value)}
                    placeholder="Notas del estilo (opcional)"
                    maxLength={100}
                    className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAddingFormat(false)}
                    className="px-2.5 py-1 text-xs text-slate-600 hover:text-slate-900"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 text-xs font-medium text-white bg-indigo-700 rounded hover:bg-indigo-800"
                  >
                    Guardar formato
                  </button>
                </div>
              </form>
            )}

            {importingJson && (
              <form
                onSubmit={handleImportFormatJson}
                className="p-3 bg-slate-50 border border-slate-200 rounded-md space-y-2"
              >
                <div className="text-xs font-semibold text-slate-800">
                  Pegar formato JSON (de otro calendario o respaldo)
                </div>
                <textarea
                  rows={4}
                  required
                  value={importJsonText}
                  onChange={(e) => setImportJsonText(e.target.value)}
                  placeholder='{"name": "Mi Formato", "design": {"fontFamily": "Cinzel", ...}}'
                  className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs font-mono focus:outline-none focus:border-indigo-600"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setImportingJson(false)}
                    className="px-2.5 py-1 text-xs text-slate-600 hover:text-slate-900"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-white bg-indigo-700 rounded hover:bg-indigo-800"
                  >
                    <Download className="w-3 h-3" />
                    Importar y aplicar
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {presets.map((preset) => {
                const isSelected = activePresetId === preset.id;
                return (
                  <div
                    key={preset.id}
                    className={`rounded-md border p-2.5 flex flex-col justify-between gap-2 transition-colors ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/50'
                        : 'border-slate-200 bg-white hover:bg-slate-50/70'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={() => {
                        onChangeDesign(preset.design, preset.id);
                        onNotify?.(`Formato "${preset.name}" aplicado.`);
                      }}
                      className="text-left space-y-1.5 disabled:opacity-60 disabled:cursor-not-allowed"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 truncate">
                          {preset.name}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className="w-3 h-3 rounded-full border border-slate-300"
                            style={{ backgroundColor: preset.design.titleColor }}
                          />
                          <span
                            className="w-3 h-3 rounded-full border border-slate-300"
                            style={{ backgroundColor: preset.design.accentColor }}
                          />
                          <span
                            className="w-3 h-3 rounded-full border border-slate-300"
                            style={{ backgroundColor: preset.design.paperBgColor }}
                          />
                        </div>
                      </div>
                      <div className="text-[11px] text-slate-500 line-clamp-2">
                        {preset.description || `${preset.design.fontFamily} · ${preset.design.bodySizePx}px`}
                      </div>
                      <div className="text-[10px] text-slate-500">
                        {preset.design.fontFamily} · {preset.design.borderStyle} ·{' '}
                        {preset.source === 'ai'
                          ? 'IA'
                          : preset.source === 'offline'
                            ? 'Local'
                            : preset.builtIn
                              ? 'Base'
                              : 'Propio'}
                      </div>
                    </button>

                    {!preset.builtIn && (
                      <div className="flex justify-end pt-1 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => onDeletePreset(preset.id)}
                          className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3 h-3" />
                          Quitar
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {studioTab === 'editor' && (
          <div className="space-y-4">
            {/* Typography & Sizes */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-4 space-y-1">
                <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                  <Type className="w-3.5 h-3.5 text-indigo-700" />
                  Fuente tipográfica
                </label>
                <select
                  aria-label="Fuente tipográfica de la hoja"
                  disabled={readOnly}
                  value={design.fontFamily}
                  onChange={(e) =>
                    patchDesign({
                      fontFamily: e.target.value as SpecialMassFontFamily,
                    })
                  }
                  className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 disabled:bg-slate-100"
                >
                  {SPECIAL_MASS_FONT_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              {(
                [
                  { key: 'titleSizePx', label: 'Título (px)', min: 20, max: 38 },
                  { key: 'subtitleSizePx', label: 'Subtítulo (px)', min: 12, max: 22 },
                  { key: 'headingSizePx', label: 'Secciones (px)', min: 15, max: 24 },
                  { key: 'bodySizePx', label: 'Cuerpo (px)', min: 12, max: 19 },
                ] as const
              ).map((sz) => (
                <div key={sz.key} className="md:col-span-2 space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-600">
                    <span className="font-medium">{sz.label}</span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {design[sz.key]}
                    </span>
                  </div>
                  <input
                    type="range"
                    disabled={readOnly}
                    min={sz.min}
                    max={sz.max}
                    value={design[sz.key]}
                    onChange={(e) =>
                      patchDesign({ [sz.key]: Number(e.target.value) })
                    }
                    className="w-full accent-indigo-700 cursor-pointer disabled:opacity-50"
                  />
                </div>
              ))}
            </div>

            {/* Color Controls */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-700">
                Paleta de colores del documento
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
                {(
                  [
                    { key: 'titleColor', label: 'Título' },
                    { key: 'subtitleColor', label: 'Subtítulo' },
                    { key: 'textColor', label: 'Texto' },
                    { key: 'accentColor', label: 'Acento' },
                    { key: 'paperBgColor', label: 'Hoja' },
                    { key: 'headerBgColor', label: 'Cabecera' },
                    { key: 'tableTintColor', label: 'Tabla' },
                    { key: 'borderColor', label: 'Marco' },
                  ] as const
                ).map((c) => (
                  <label
                    key={c.key}
                    className="flex items-center gap-2 p-1.5 border border-slate-200 rounded bg-slate-50/70 text-[11px] cursor-pointer"
                  >
                    <input
                      type="color"
                      disabled={readOnly}
                      value={design[c.key]}
                      onChange={(e) => patchDesign({ [c.key]: e.target.value })}
                      className="w-5 h-5 rounded border-0 p-0 bg-transparent cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-medium text-slate-800 truncate">{c.label}</div>
                      <div className="font-mono text-[10px] text-slate-500 uppercase">
                        {design[c.key]}
                      </div>
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Frame, Flourish, Header Style, Density, Mottos */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Marco de hoja
                </label>
                <select
                  aria-label="Marco de hoja"
                  disabled={readOnly}
                  value={design.borderStyle}
                  onChange={(e) =>
                    patchDesign({ borderStyle: e.target.value as SpecialMassBorderStyle })
                  }
                  className="w-full bg-white border border-slate-200 rounded px-2 py-1.5 text-xs"
                >
                  <option value="none">Sin marco</option>
                  <option value="thin">Línea fina</option>
                  <option value="double">Doble marco clásico</option>
                  <option value="ornate">Marco solemne acentuado</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Estilo de cabecera
                </label>
                <select
                  aria-label="Estilo de cabecera"
                  disabled={readOnly}
                  value={design.headerStyle}
                  onChange={(e) =>
                    patchDesign({ headerStyle: e.target.value as SpecialMassHeaderStyle })
                  }
                  className="w-full bg-white border border-slate-200 rounded px-2 py-1.5 text-xs"
                >
                  <option value="minimal">Abierta clásica</option>
                  <option value="framed-banner">Cabecera con recuadro</option>
                  <option value="top-band">Banda superior acentuada</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Adorno divisor
                </label>
                <select
                  aria-label="Adorno divisor"
                  disabled={readOnly}
                  value={design.flourishStyle}
                  onChange={(e) =>
                    patchDesign({
                      flourishStyle: e.target.value as SpecialMassFlourishStyle,
                    })
                  }
                  className="w-full bg-white border border-slate-200 rounded px-2 py-1.5 text-xs"
                >
                  <option value="classic-cross">Cruz ornamental</option>
                  <option value="double-rule">Doble filete litúrgico</option>
                  <option value="minimal-line">Línea limpia</option>
                  <option value="none">Sin adorno</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Espaciado
                </label>
                <select
                  aria-label="Espaciado"
                  disabled={readOnly}
                  value={design.density}
                  onChange={(e) =>
                    patchDesign({ density: e.target.value as SpecialMassDensity })
                  }
                  className="w-full bg-white border border-slate-200 rounded px-2 py-1.5 text-xs"
                >
                  <option value="compact">Compacto (ideal multi-días)</option>
                  <option value="standard">Estándar</option>
                  <option value="airy">Amplio y solemne</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Sello / Inscripción superior
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  value={design.badgeLabel ?? ''}
                  onChange={(e) => patchDesign({ badgeLabel: e.target.value })}
                  placeholder="Ej. IN OCTAVA NATIVITATIS"
                  maxLength={48}
                  className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Lema superior
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  value={design.mottoTop}
                  onChange={(e) => patchDesign({ mottoTop: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Lema inferior
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  value={design.mottoBottom}
                  onChange={(e) => patchDesign({ mottoBottom: e.target.value })}
                  className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={readOnly}
                  checked={Boolean(design.showMatrixBorder)}
                  onChange={(e) =>
                    patchDesign({ showMatrixBorder: e.target.checked })
                  }
                  className="rounded border-slate-300 text-indigo-700"
                />
                Resaltar bordes y cabecera de tabla diaria
              </label>

              <button
                type="button"
                onClick={() => {
                  setStudioTab('formats');
                  setAddingFormat(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100"
              >
                <Plus className="w-3.5 h-3.5" />
                Guardar este estilo como formato
              </button>
            </div>
          </div>
        )}

        {studioTab === 'generator' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
              <div className="md:col-span-8 space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Describe el diseño que buscas (para IA o generador local)
                </label>
                <textarea
                  rows={2}
                  value={genPrompt}
                  onChange={(e) => setGenPrompt(e.target.value)}
                  placeholder="Ej. Estilo solemne navideño en papel marfil con letras romanas, título carmesí y detalles dorados..."
                  className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                />
              </div>
              <div className="md:col-span-4 space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Tiempo / carácter litúrgico
                </label>
                <select
                  aria-label="Tiempo litúrgico del diseño"
                  value={seasonMood}
                  onChange={(e) =>
                    setSeasonMood(e.target.value as LiturgicalSeasonMood)
                  }
                  className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs"
                >
                  <option value="auto">Automático (según descripción)</option>
                  <option value="christmas">Navidad / Adviento</option>
                  <option value="lent_holy_week">Semana Santa / Cuaresma</option>
                  <option value="easter">Pascua / Epifanía</option>
                  <option value="marian">Fiestas Marianas</option>
                  <option value="pentecost">Pentecostés / Mártires</option>
                  <option value="ordinary">Tiempo Ordinario / Retiros</option>
                  <option value="modern">Editorial Moderno Limpio</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={aiLoading || readOnly}
                onClick={handleGenerateWithAi}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors disabled:opacity-55 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {aiLoading ? 'Generando con IA...' : 'Generar diseño con IA'}
              </button>

              <button
                type="button"
                disabled={readOnly}
                onClick={handleGenerateOffline}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200/70 transition-colors disabled:opacity-55 disabled:cursor-not-allowed whitespace-nowrap"
              >
                <Wand2 className="w-3.5 h-3.5 text-indigo-700" />
                Generar sin IA (variación #{offlineVariant + 1})
              </button>
            </div>

            {genError && (
              <div className="px-3 py-2 rounded border border-rose-200 bg-rose-50 text-xs text-rose-800">
                {genError}
              </div>
            )}

            {lastGeneratedMeta && (
              <div className="p-3 rounded-md border border-indigo-200 bg-indigo-50/40 flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <div className="text-xs font-semibold text-slate-900">
                    {lastGeneratedMeta.name}{' '}
                    <span className="text-[11px] font-normal text-indigo-700">
                      · {lastGeneratedMeta.source === 'ai' ? 'Generado con IA' : 'Generador local'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600">
                    {lastGeneratedMeta.rationale}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const savedId = onSavePreset(
                      lastGeneratedMeta.name,
                      lastGeneratedMeta.rationale,
                      lastGeneratedMeta.design,
                      lastGeneratedMeta.source,
                    );
                    if (!readOnly) {
                      onChangeDesign(lastGeneratedMeta.design, savedId);
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border border-indigo-300 bg-white text-indigo-800 hover:bg-indigo-50 shrink-0 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Guardar en Formatos
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
