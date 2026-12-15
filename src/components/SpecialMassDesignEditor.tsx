import {
  Check,
  Copy,
  Download,
  Lock,
  MessageSquare,
  Palette,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Wand2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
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
  refineOfflineLiturgicalDesign,
  SPECIAL_MASS_FONT_OPTIONS,
} from '../utils/specialMassDesign';

export interface SpecialMassFormatToolbarProps {
  design: SpecialMassDesignConfig;
  readOnly: boolean;
  onUnlockReadOnly: () => void;
  onChangeDesign: (nextDesign: SpecialMassDesignConfig, presetId?: string) => void;
  onOpenFullStudio: () => void;
  onOpenGeneratorTab?: () => void;
  onOpenUploadModal?: () => void;
  onResetToOriginal?: () => void;
  hasCustomDesign?: boolean;
  onNotify?: (message: string) => void;
}

export function SpecialMassFormatToolbar({
  design,
  readOnly,
  onUnlockReadOnly,
  onChangeDesign,
  onOpenFullStudio,
  onOpenGeneratorTab,
  onOpenUploadModal,
  onResetToOriginal,
  hasCustomDesign = false,
  onNotify,
}: SpecialMassFormatToolbarProps) {
  const patch = (partial: Partial<SpecialMassDesignConfig>) => {
    if (readOnly) {
      onNotify?.('Documento en solo lectura. Pulsa "Editar" para modificar el formato.');
      return;
    }
    onChangeDesign({ ...design, ...partial }, undefined);
  };

  return (
    <div className="no-print bg-slate-50 border border-slate-300 rounded-md px-3 py-2 flex flex-wrap items-center gap-2 text-xs shadow-xs">
      <div className="flex items-center gap-1 pr-2 border-r border-slate-200">
        <Type className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
        <select
          aria-label="Fuente (Barra de formato)"
          disabled={readOnly}
          value={design.fontFamily}
          onChange={(e) =>
            patch({ fontFamily: e.target.value as SpecialMassFontFamily })
          }
          className="bg-white border border-slate-200 rounded px-2 py-1 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 disabled:bg-slate-100 disabled:text-slate-400 max-w-[175px]"
        >
          {SPECIAL_MASS_FONT_OPTIONS.map((f) => (
            <option key={f.value} value={f.value}>
              {f.value}
            </option>
          ))}
        </select>
      </div>

      {/* Title size A- / A+ */}
      <div className="flex items-center gap-1 pr-2 border-r border-slate-200">
        <span className="text-[11px] font-medium text-slate-500">Título</span>
        <button
          type="button"
          disabled={readOnly}
          title="Reducir título"
          onClick={() => patch({ titleSizePx: Math.max(20, design.titleSizePx - 1) })}
          className="px-1.5 py-0.5 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-50 font-semibold"
        >
          A-
        </button>
        <span className="w-7 text-center font-mono text-[11px] tabular-nums text-slate-800">
          {design.titleSizePx}
        </span>
        <button
          type="button"
          disabled={readOnly}
          title="Agrandar título"
          onClick={() => patch({ titleSizePx: Math.min(38, design.titleSizePx + 1) })}
          className="px-1.5 py-0.5 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-50 font-semibold"
        >
          A+
        </button>
      </div>

      {/* Body size A- / A+ */}
      <div className="flex items-center gap-1 pr-2 border-r border-slate-200">
        <span className="text-[11px] font-medium text-slate-500">Texto</span>
        <button
          type="button"
          disabled={readOnly}
          title="Reducir texto"
          onClick={() => patch({ bodySizePx: Math.max(12, design.bodySizePx - 1) })}
          className="px-1.5 py-0.5 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-50"
        >
          -
        </button>
        <span className="w-6 text-center font-mono text-[11px] tabular-nums text-slate-800">
          {design.bodySizePx}
        </span>
        <button
          type="button"
          disabled={readOnly}
          title="Agrandar texto"
          onClick={() => patch({ bodySizePx: Math.min(19, design.bodySizePx + 1) })}
          className="px-1.5 py-0.5 bg-white border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-50"
        >
          +
        </button>
      </div>

      {/* Color swatches */}
      <div className="flex items-center gap-1.5 pr-2 border-r border-slate-200">
        {(
          [
            { key: 'titleColor', label: 'Tít', title: 'Color del título' },
            { key: 'textColor', label: 'Ink', title: 'Color del texto' },
            { key: 'accentColor', label: 'Ac', title: 'Color de acento y líneas' },
            { key: 'paperBgColor', label: 'Papel', title: 'Color de fondo de hoja' },
            { key: 'headerBgColor', label: 'Cab', title: 'Color de cabecera' },
          ] as const
        ).map((c) => (
          <label
            key={c.key}
            title={c.title}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-white border border-slate-200 rounded cursor-pointer hover:border-indigo-400"
          >
            <input
              type="color"
              disabled={readOnly}
              value={design[c.key]}
              onChange={(e) => patch({ [c.key]: e.target.value })}
              className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
            />
            <span className="text-[10px] font-medium text-slate-600">{c.label}</span>
          </label>
        ))}
      </div>

      {/* Structure quick selects */}
      <div className="flex flex-wrap items-center gap-1.5">
        <select
          aria-label="Marco (Barra)"
          disabled={readOnly}
          value={design.borderStyle}
          onChange={(e) =>
            patch({ borderStyle: e.target.value as SpecialMassBorderStyle })
          }
          className="bg-white border border-slate-200 rounded px-1.5 py-1 text-[11px] text-slate-800 disabled:bg-slate-100"
        >
          <option value="none">Sin marco</option>
          <option value="thin">Marco fino</option>
          <option value="double">Doble marco</option>
          <option value="ornate">Marco solemne</option>
        </select>

        <select
          aria-label="Cabecera (Barra)"
          disabled={readOnly}
          value={design.headerStyle}
          onChange={(e) =>
            patch({ headerStyle: e.target.value as SpecialMassHeaderStyle })
          }
          className="bg-white border border-slate-200 rounded px-1.5 py-1 text-[11px] text-slate-800 disabled:bg-slate-100"
        >
          <option value="minimal">Cabecera abierta</option>
          <option value="framed-banner">Cabecera recuadro</option>
          <option value="top-band">Banda superior</option>
        </select>

        <select
          aria-label="Adorno (Barra)"
          disabled={readOnly}
          value={design.flourishStyle}
          onChange={(e) =>
            patch({ flourishStyle: e.target.value as SpecialMassFlourishStyle })
          }
          className="bg-white border border-slate-200 rounded px-1.5 py-1 text-[11px] text-slate-800 disabled:bg-slate-100"
        >
          <option value="classic-cross">Cruz ornamental</option>
          <option value="double-rule">Doble filete</option>
          <option value="minimal-line">Línea limpia</option>
          <option value="none">Sin adorno</option>
        </select>

        <select
          aria-label="Espaciado (Barra)"
          disabled={readOnly}
          value={design.density}
          onChange={(e) =>
            patch({ density: e.target.value as SpecialMassDensity })
          }
          className="bg-white border border-slate-200 rounded px-1.5 py-1 text-[11px] text-slate-800 disabled:bg-slate-100"
        >
          <option value="compact">Compacto</option>
          <option value="standard">Estándar</option>
          <option value="airy">Amplio</option>
        </select>
      </div>

      <div className="ml-auto flex flex-wrap items-center gap-1.5">
        {readOnly && (
          <button
            type="button"
            onClick={onUnlockReadOnly}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-amber-100 border border-amber-300 text-amber-900 rounded hover:bg-amber-200"
          >
            <Lock className="w-3 h-3" />
            Desbloquear
          </button>
        )}
        {onResetToOriginal && hasCustomDesign && !readOnly && (
          <button
            type="button"
            onClick={onResetToOriginal}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white border border-slate-300 text-slate-700 rounded hover:bg-slate-100"
          >
            <RotateCcw className="w-3 h-3" />
            Original
          </button>
        )}
        {onOpenUploadModal && (
          <button
            type="button"
            onClick={onOpenUploadModal}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white border border-slate-200 text-slate-700 rounded hover:bg-slate-100"
          >
            <Upload className="w-3 h-3 text-indigo-700" />
            Subir diseño
          </button>
        )}
        <button
          type="button"
          onClick={onOpenGeneratorTab ?? onOpenFullStudio}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-indigo-700 text-white rounded hover:bg-indigo-800"
        >
          <Sparkles className="w-3 h-3" />
          Chat IA / Offline
        </button>
      </div>
    </div>
  );
}

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  presetName?: string;
  source?: 'ai' | 'offline';
  designSnapshot?: SpecialMassDesignConfig;
}

interface SpecialMassDesignEditorProps {
  design: SpecialMassDesignConfig;
  activePresetId?: string;
  scheduleTitle: string;
  daysCount: number;
  presets: SpecialMassDesignPreset[];
  readOnly: boolean;
  initialTab?: 'formats' | 'editor' | 'generator';
  onUnlockReadOnly: () => void;
  onChangeDesign: (nextDesign: SpecialMassDesignConfig, presetId?: string) => void;
  onSavePreset: (
    name: string,
    description: string | undefined,
    design: SpecialMassDesignConfig,
    source: SpecialMassDesignPreset['source'],
  ) => string;
  onDeletePreset: (presetId: string) => void;
  onOpenUploadModal?: () => void;
  onResetToOriginal?: () => void;
  hasCustomDesign?: boolean;
  onNotify?: (message: string) => void;
}

type StudioTab = 'formats' | 'editor' | 'generator';

const QUICK_REFINEMENTS = [
  'Haz el título más grande y en dorado',
  'Usa papel marfil con tipografía Cinzel romana',
  'Cambia a tonos azul mariano con cabecera recuadro',
  'Compacta el espaciado para varios días',
  'Pon doble marco y bordes de tabla resaltados',
];

export function SpecialMassDesignEditor({
  design,
  activePresetId,
  scheduleTitle,
  daysCount,
  presets,
  readOnly,
  initialTab = 'generator',
  onUnlockReadOnly,
  onChangeDesign,
  onSavePreset,
  onDeletePreset,
  onOpenUploadModal,
  onResetToOriginal,
  hasCustomDesign = false,
  onNotify,
}: SpecialMassDesignEditorProps) {
  const [studioTab, setStudioTab] = useState<StudioTab>(initialTab);

  useEffect(() => {
    setStudioTab(initialTab);
  }, [initialTab]);

  // Add / save format states
  const [addingFormat, setAddingFormat] = useState(false);
  const [newFormatName, setNewFormatName] = useState('');
  const [newFormatDesc, setNewFormatDesc] = useState('');
  const [importingJson, setImportingJson] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);

  // Interactive Conversational Generator (AI + Offline)
  const [genPrompt, setGenPrompt] = useState('');
  const [seasonMood, setSeasonMood] = useState<LiturgicalSeasonMood>('auto');
  const [aiLoading, setAiLoading] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [failedAiPrompt, setFailedAiPrompt] = useState<string | null>(null);
  const [chatTurns, setChatTurns] = useState<ChatTurn[]>([]);
  const [offlineVariant, setOfflineVariant] = useState(0);

  const lastAssistantTurn = [...chatTurns]
    .reverse()
    .find((t) => t.role === 'assistant' && t.designSnapshot);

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

  const handleUploadJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setImportJsonText(text);
      const parsed = parseImportedDesignPresetJson(text);
      if (parsed) {
        const savedId = onSavePreset(
          parsed.name || file.name.replace(/\.json$/i, ''),
          parsed.description,
          parsed.design,
          'custom',
        );
        if (!readOnly) {
          onChangeDesign(parsed.design, savedId);
        }
        setImportingJson(false);
        onNotify?.(`Archivo "${file.name}" importado y aplicado.`);
      } else {
        setImportingJson(true);
        onNotify?.('El archivo no tiene un formato JSON válido; revísalo abajo.');
      }
    } catch {
      onNotify?.('No se pudo leer el archivo seleccionado.');
    }
    e.target.value = '';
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

  const handleSendAiTurn = async (customText?: string, startFresh = false) => {
    if (readOnly) {
      onNotify?.('Pulsa "Editar" primero para aplicar cambios de diseño.');
      return;
    }
    const promptText = (customText ?? genPrompt).trim();
    const effectiveStartFresh = startFresh || (!promptText && chatTurns.length === 0);
    const displayMsg =
      promptText ||
      (effectiveStartFresh
        ? `Nuevo diseño litúrgico para ${scheduleTitle}`
        : 'Sugerir una nueva variación litúrgica');

    const userTurnId = `u-${Date.now()}`;
    const userTurn: ChatTurn = {
      id: userTurnId,
      role: 'user',
      text: displayMsg,
    };
    const prevTurns = chatTurns;
    const nextHistory = startFresh ? [userTurn] : [...prevTurns, userTurn];
    setChatTurns(nextHistory);
    if (!customText) setGenPrompt('');
    setAiLoading(true);
    setGenError(null);
    setFailedAiPrompt(null);

    try {
      const response = await fetch('/api/gemini/special-mass-design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: displayMsg,
          seasonMood,
          scheduleTitle,
          daysCount,
          currentDesign: startFresh ? undefined : design,
          conversationHistory: startFresh
            ? []
            : nextHistory.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const rawBody = await response.text();
      let data: {
        error?: string;
        presetName?: string;
        designRationale?: string;
        design?: SpecialMassDesignConfig;
      } = {};
      try {
        data = JSON.parse(rawBody) as typeof data;
      } catch {
        data = { error: `El servidor respondió HTTP ${response.status}.` };
      }

      if (!response.ok || !data.design) {
        throw new Error(data.error || `Error ${response.status} al generar diseño con IA.`);
      }
      const nextDesign: SpecialMassDesignConfig = {
        ...design,
        ...data.design,
      };
      onChangeDesign(nextDesign, undefined);
      setChatTurns((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.designRationale || 'Cambios aplicados al diseño de la hoja.',
          presetName: data.presetName || 'Diseño IA',
          source: 'ai',
          designSnapshot: nextDesign,
        },
      ]);
      onNotify?.(`Diseño "${data.presetName || 'IA'}" aplicado en vivo.`);
    } catch (err) {
      setChatTurns(prevTurns);
      if (!customText && promptText) {
        setGenPrompt(promptText);
      }
      setFailedAiPrompt(promptText || scheduleTitle);
      setGenError(
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con el generador de IA.',
      );
    } finally {
      setAiLoading(false);
    }
  };

  const handleSendOfflineTurn = (customText?: string, startFresh = false) => {
    if (readOnly) {
      onNotify?.('Pulsa "Editar" primero para aplicar cambios de diseño.');
      return;
    }
    const promptText = (customText ?? genPrompt).trim();
    const nextVariant = offlineVariant + 1;
    setOfflineVariant(nextVariant);
    setGenError(null);

    const isRefinement = !startFresh && chatTurns.length > 0 && promptText.length > 0;
    const result = isRefinement
      ? refineOfflineLiturgicalDesign({
          currentDesign: design,
          prompt: promptText,
          seasonMood,
        })
      : generateOfflineLiturgicalDesign({
          prompt: promptText || scheduleTitle,
          seasonMood,
          variantIndex: nextVariant,
        });

    const nextDesign: SpecialMassDesignConfig = {
      ...design,
      ...result.design,
    };
    onChangeDesign(nextDesign, undefined);

    const userMsg =
      promptText || `Generar diseño local (variación #${nextVariant})`;
    setChatTurns((prev) => [
      ...(startFresh ? [] : prev),
      { id: `u-${Date.now()}`, role: 'user', text: userMsg },
      {
        id: `a-${Date.now() + 1}`,
        role: 'assistant',
        text: result.designRationale,
        presetName: result.presetName,
        source: 'offline',
        designSnapshot: nextDesign,
      },
    ]);
    if (!customText) setGenPrompt('');
    onNotify?.(`Diseño local "${result.presetName}" aplicado.`);
  };

  return (
    <div className="no-print bg-white border border-slate-200 rounded-lg overflow-hidden">
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Palette className="w-4 h-4 text-indigo-700 shrink-0" />
          <div>
            <h3 className="text-xs font-semibold text-slate-900">
              Formatos, editor visual y diseñador interactivo
            </h3>
            <p className="text-[11px] text-slate-500">
              Pide cambios iterativos al generador (IA o local), edita colores/fuentes o sube un formato
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onResetToOriginal && hasCustomDesign && (
            <button
              type="button"
              disabled={readOnly}
              onClick={onResetToOriginal}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              Volver al original
            </button>
          )}
          <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-md">
            {(
              [
                { id: 'generator', label: 'Chat IA & Diseño Offline' },
                { id: 'formats', label: `Formatos (${presets.length})` },
                { id: 'editor', label: 'Editar fuente y colores' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setStudioTab(t.id)}
                className={`px-2.5 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap shrink-0 ${
                  studioTab === t.id
                    ? t.id === 'generator'
                      ? 'bg-indigo-700 text-white shadow-sm'
                      : 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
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
                Elige un formato, sube un archivo `.json` o pega un programa prehecho.
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {onOpenUploadModal && (
                  <button
                    type="button"
                    onClick={onOpenUploadModal}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded bg-indigo-700 text-white hover:bg-indigo-800 whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Subir / Pegar diseño o programa
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setAddingFormat((v) => !v);
                    setImportingJson(false);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Guardar actual como formato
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
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-800">
                    Subir archivo .json o pegar JSON de formato
                  </div>
                  <label className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-white border border-slate-300 rounded cursor-pointer hover:bg-slate-100">
                    <Upload className="w-3 h-3 text-indigo-700" />
                    Elegir archivo .json
                    <input
                      type="file"
                      accept=".json,application/json"
                      onChange={handleUploadJsonFile}
                      className="hidden"
                    />
                  </label>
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
                        {preset.description ||
                          `${preset.design.fontFamily} · ${preset.design.bodySizePx}px`}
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
            {/* Highlighted dual modes: AI Chat Designer vs Offline Instant Designer */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              <div className="border border-indigo-200 bg-indigo-50/60 rounded-md p-3 flex items-center justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-950">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
                    Chat Diseñador con IA
                  </div>
                  <p className="text-[11px] text-indigo-900/80 leading-snug">
                    Crea diseños creativos con Gemini y pide cambios por chat paso a paso.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={aiLoading || readOnly}
                  onClick={() => handleSendAiTurn(undefined, chatTurns.length === 0)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-700 rounded hover:bg-indigo-800 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiLoading ? 'Diseñando...' : 'Diseñar con IA'}
                </button>
              </div>

              <div className="border border-slate-200 bg-slate-50 rounded-md p-3 flex items-center justify-between gap-3">
                <div className="min-w-0 space-y-0.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Wand2 className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
                    Herramienta de Diseño Offline
                  </div>
                  <p className="text-[11px] text-slate-600 leading-snug">
                    Funciona 100% sin conexión: genera combinaciones o aplica cambios escritos al instante.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() => handleSendOfflineTurn(undefined, false)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-white border border-slate-300 rounded hover:bg-slate-100 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Wand2 className="w-3.5 h-3.5 text-indigo-700" />
                  Diseño Offline (#{offlineVariant + 1})
                </button>
              </div>
            </div>

            {/* Conversational thread */}
            <div className="border border-slate-200 rounded-md bg-slate-50/70 p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <MessageSquare className="w-3.5 h-3.5 text-indigo-700" />
                  Conversación de diseño interactiva
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Tiempo litúrgico del diseño"
                    value={seasonMood}
                    onChange={(e) =>
                      setSeasonMood(e.target.value as LiturgicalSeasonMood)
                    }
                    className="bg-white border border-slate-200 rounded px-2 py-1 text-[11px] text-slate-700"
                  >
                    <option value="auto">Tiempo: Automático</option>
                    <option value="christmas">Navidad / Adviento</option>
                    <option value="lent_holy_week">Semana Santa / Cuaresma</option>
                    <option value="easter">Pascua / Epifanía</option>
                    <option value="marian">Fiestas Marianas</option>
                    <option value="pentecost">Pentecostés / Mártires</option>
                    <option value="ordinary">Tiempo Ordinario</option>
                    <option value="modern">Editorial Moderno</option>
                  </select>
                  {chatTurns.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setChatTurns([])}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-slate-500 hover:text-slate-900 bg-white border border-slate-200 rounded"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reiniciar chat
                    </button>
                  )}
                </div>
              </div>

              {chatTurns.length === 0 ? (
                <div className="text-xs text-slate-500 py-2">
                  Pide un estilo inicial o solicita cambios concretos sobre el diseño actual (por ejemplo: cambiar colores, tipografía, tamaño, marcos o espaciado). Cada respuesta actualiza la hoja en vivo y puedes seguir pidiendo ajustes.
                </div>
              ) : (
                <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                  {chatTurns.map((turn) => (
                    <div
                      key={turn.id}
                      className={`rounded-md px-3 py-2 text-xs ${
                        turn.role === 'user'
                          ? 'bg-indigo-700 text-white ml-8'
                          : 'bg-white border border-slate-200 text-slate-800 mr-4 space-y-1.5'
                      }`}
                    >
                      {turn.role === 'assistant' && turn.presetName && (
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-900">
                            {turn.presetName}{' '}
                            <span className="font-normal text-[11px] text-indigo-700">
                              · {turn.source === 'ai' ? 'IA' : 'Local'}
                            </span>
                          </span>
                          {turn.designSnapshot && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={readOnly}
                                onClick={() => {
                                  if (turn.designSnapshot) {
                                    onChangeDesign(turn.designSnapshot, undefined);
                                    onNotify?.(`Versión "${turn.presetName}" reaplicada.`);
                                  }
                                }}
                                className="text-[11px] font-medium text-indigo-700 hover:underline disabled:opacity-50"
                              >
                                Aplicar esta versión
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!turn.designSnapshot) return;
                                  const savedId = onSavePreset(
                                    turn.presetName || 'Diseño generado',
                                    turn.text,
                                    turn.designSnapshot,
                                    turn.source ?? 'ai',
                                  );
                                  if (!readOnly) {
                                    onChangeDesign(turn.designSnapshot, savedId);
                                  }
                                }}
                                className="text-[11px] font-medium text-emerald-700 hover:underline"
                              >
                                Guardar en Formatos
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                      <p className="leading-relaxed">{turn.text}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick refinement chips */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_REFINEMENTS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={readOnly || aiLoading}
                    onClick={() => setGenPrompt(chip)}
                    className="px-2 py-1 text-[11px] bg-white border border-slate-200 rounded text-slate-700 hover:border-indigo-400 hover:text-indigo-800 disabled:opacity-50 text-left"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* Prompt input & dual action buttons (AI vs Offline) */}
            <div className="space-y-2">
              <textarea
                rows={2}
                value={genPrompt}
                onChange={(e) => setGenPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSendAiTurn();
                  }
                }}
                placeholder={
                  chatTurns.length > 0
                    ? 'Pide un cambio al diseño actual (ej. "Cambia el título a dorado y pon doble marco", "Haz la letra más compacta")...'
                    : 'Describe el estilo que deseas crear o modificar (ej. "Navidad solemne con papel marfil y letras Cinzel")...'
                }
                className="w-full bg-white border border-slate-200 rounded px-3 py-2 text-xs focus:outline-none focus:border-indigo-600"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={aiLoading || readOnly}
                    onClick={() => handleSendAiTurn()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-indigo-700 rounded-md hover:bg-indigo-800 transition-colors disabled:opacity-55 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    {chatTurns.length > 0 ? (
                      <Send className="w-3.5 h-3.5" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    {aiLoading
                      ? 'Aplicando con IA...'
                      : chatTurns.length > 0
                        ? 'Pedir cambio con IA'
                        : 'Generar diseño con IA'}
                  </button>

                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => handleSendOfflineTurn()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 border border-slate-200 rounded-md hover:bg-slate-200/70 transition-colors disabled:opacity-55 disabled:cursor-not-allowed whitespace-nowrap"
                  >
                    <Wand2 className="w-3.5 h-3.5 text-indigo-700" />
                    {chatTurns.length > 0 && genPrompt.trim()
                      ? 'Aplicar cambio sin IA'
                      : `Variación local sin IA (#${offlineVariant + 1})`}
                  </button>
                </div>

                {lastAssistantTurn?.designSnapshot && (
                  <button
                    type="button"
                    onClick={() => {
                      const snap = lastAssistantTurn.designSnapshot;
                      if (!snap) return;
                      const savedId = onSavePreset(
                        lastAssistantTurn.presetName || 'Diseño guardado',
                        lastAssistantTurn.text,
                        snap,
                        lastAssistantTurn.source ?? 'ai',
                      );
                      if (!readOnly) onChangeDesign(snap, savedId);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded border border-indigo-300 bg-white text-indigo-800 hover:bg-indigo-50 whitespace-nowrap"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Guardar diseño en Formatos
                  </button>
                )}
              </div>
            </div>

            {genError && (
              <div className="px-3.5 py-2.5 rounded-md border border-rose-200 bg-rose-50 text-xs text-rose-900 flex flex-wrap items-center justify-between gap-2">
                <span className="flex-1 min-w-[220px] leading-relaxed">{genError}</span>
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() => {
                    const fallbackText = failedAiPrompt ?? genPrompt.trim();
                    setGenError(null);
                    handleSendOfflineTurn(fallbackText || undefined, false);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-indigo-300 bg-white text-indigo-900 hover:bg-indigo-50 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <Wand2 className="w-3.5 h-3.5 text-indigo-700" />
                  Aplicar con Diseño Offline
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
