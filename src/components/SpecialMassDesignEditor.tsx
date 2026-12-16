import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  BookmarkPlus,
  Check,
  Copy,
  Download,
  History,
  LayoutGrid,
  Lock,
  MessageSquare,
  Palette,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Upload,
  Wand2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  DesignVersionEntry,
  ScheduleLeftSectionKey,
  SheetColumnRatio,
  SheetTextAlign,
  SpecialLeftSectionKey,
  SpecialMassBorderStyle,
  SpecialMassDensity,
  SpecialMassDesignConfig,
  SpecialMassDesignPreset,
  SpecialMassFlourishStyle,
  SpecialMassFontFamily,
  SpecialMassHeaderStyle,
} from '../types/liturgy';
import {
  DEFAULT_SCHEDULE_LEFT_ORDER,
  DEFAULT_SPECIAL_LEFT_ORDER,
  generateOfflineLiturgicalDesign,
  LiturgicalSeasonMood,
  parseImportedDesignPresetJson,
  refineOfflineLiturgicalDesign,
  SPECIAL_MASS_FONT_OPTIONS,
} from '../utils/specialMassDesign';

const SCHEDULE_SECTION_LABELS: Record<ScheduleLeftSectionKey, string> = {
  homily: 'Homily',
  altarServers: 'Altar Servers & Thurifer',
  gifts: 'Gifts',
  crossBearer: 'Cross-Bearer',
  eucharisticHour: 'Eucharistic Hour',
};

const SPECIAL_SECTION_LABELS: Record<SpecialLeftSectionKey, string> = {
  homily: 'Homily',
  group: 'Altar Servers (Community)',
  gifts: 'Gifts',
};

export interface SpecialMassFormatToolbarProps {
  design: SpecialMassDesignConfig;
  sheetKind?: 'weekly' | 'special';
  designHistory?: DesignVersionEntry[];
  readOnly: boolean;
  isGuestMode?: boolean;
  onUnlockReadOnly: () => void;
  onChangeDesign: (nextDesign: SpecialMassDesignConfig, presetId?: string, reason?: string) => void;
  onOpenFullStudio: () => void;
  onOpenGeneratorTab?: () => void;
  onOpenLayoutTab?: () => void;
  onOpenHistoryTab?: () => void;
  onOpenUploadModal?: () => void;
  onUndoVersion?: () => void;
  onResetToOriginal?: () => void;
  hasCustomDesign?: boolean;
  onNotify?: (message: string) => void;
}

export function SpecialMassFormatToolbar({
  design,
  sheetKind = 'special',
  designHistory = [],
  readOnly,
  isGuestMode = false,
  onUnlockReadOnly,
  onChangeDesign,
  onOpenFullStudio,
  onOpenGeneratorTab,
  onOpenLayoutTab,
  onOpenHistoryTab,
  onOpenUploadModal,
  onUndoVersion,
  onResetToOriginal,
  hasCustomDesign = false,
  onNotify,
}: SpecialMassFormatToolbarProps) {
  const patch = (partial: Partial<SpecialMassDesignConfig>, reason = 'Edición en barra') => {
    if (readOnly) {
      onNotify?.('Documento en solo lectura. Pulsa "Editar" para modificar el formato.');
      return;
    }
    onChangeDesign({ ...design, ...partial }, undefined, reason);
  };

  const isUnderline =
    design.titleUnderline ?? (sheetKind === 'weekly');
  const isUppercase = (design.titleTransform ?? 'uppercase') === 'uppercase';
  const headerAlign = design.headerAlign ?? 'center';

  return (
    <div className="no-print bg-slate-50 border border-slate-300 rounded-lg p-3 space-y-2.5 text-xs shadow-xs">
      {/* Inline quick guide so any user understands writing vs styling naturally */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200/80">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600">
          <span className="font-semibold text-indigo-800">Barra de diseño y escritura:</span>
          {isGuestMode ? (
            <span>
              Modo invitado activo — puedes cambiar libremente todos los estilos abajo y guardar <strong>tus diseños</strong>.
            </span>
          ) : (
            <span>
              Haz clic directo en títulos, listas o notas de la hoja para editar el texto; usa estas secciones para estilo, fuentes y orden.
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {readOnly && !isGuestMode && (
            <button
              type="button"
              onClick={onUnlockReadOnly}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-amber-100 border border-amber-300 text-amber-900 rounded hover:bg-amber-200"
            >
              <Lock className="w-3 h-3" />
              Desbloquear edición
            </button>
          )}
          {onUndoVersion && designHistory.length > 0 && !readOnly && (
            <button
              type="button"
              onClick={onUndoVersion}
              title="Volver a la versión inmediatamente anterior"
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white border border-slate-300 text-slate-700 rounded hover:bg-slate-100"
            >
              <Undo2 className="w-3 h-3 text-indigo-700" />
              Deshacer
            </button>
          )}
          {onOpenHistoryTab && (
            <button
              type="button"
              onClick={onOpenHistoryTab}
              title="Ver historial de versiones del diseño"
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white border border-slate-200 text-slate-700 rounded hover:bg-slate-100"
            >
              <History className="w-3 h-3 text-indigo-700" />
              Versiones ({designHistory.length})
            </button>
          )}
          {onOpenLayoutTab && (
            <button
              type="button"
              onClick={onOpenLayoutTab}
              title="Mover bloques y columnas de lugar"
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white border border-slate-200 text-slate-700 rounded hover:bg-slate-100"
            >
              <LayoutGrid className="w-3 h-3 text-indigo-700" />
              Posición
            </button>
          )}
          {onResetToOriginal && hasCustomDesign && !readOnly && (
            <button
              type="button"
              onClick={onResetToOriginal}
              title="Regresar al formato clásico original"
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
              title="Subir o pegar plantilla de diseño JSON"
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium bg-white border border-slate-200 text-slate-700 rounded hover:bg-slate-100"
            >
              <Upload className="w-3 h-3 text-indigo-700" />
              Subir diseño
            </button>
          )}
          <button
            type="button"
            onClick={onOpenGeneratorTab ?? onOpenFullStudio}
            title="Abrir asistente de diseño por chat o generador offline"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-indigo-700 text-white rounded hover:bg-indigo-800"
          >
            <Sparkles className="w-3 h-3" />
            Chat IA / Offline
          </button>
        </div>
      </div>

      {/* Row 1: Tipografía, Título, Texto, Cabecera */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5 bg-white border border-slate-200 rounded-md px-2 py-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700">
            <Type className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
            Tipografía:
          </span>
          <select
            aria-label="Fuente principal (Barra de formato)"
            title="Fuente para título y encabezados"
            disabled={readOnly}
            value={design.fontFamily}
            onChange={(e) =>
              patch({ fontFamily: e.target.value as SpecialMassFontFamily }, `Fuente: ${e.target.value}`)
            }
            className="bg-slate-50 border border-slate-200 rounded px-2 py-0.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 disabled:bg-slate-100 disabled:text-slate-400 max-w-[155px]"
          >
            {SPECIAL_MASS_FONT_OPTIONS.map((f) => (
              <option key={f.value} value={f.value}>
                {f.value}
              </option>
            ))}
          </select>

          <select
            aria-label="Fuente de cuerpo (Barra de formato)"
            title="Fuente secundaria para listas y texto"
            disabled={readOnly}
            value={design.bodyFontFamily ?? ''}
            onChange={(e) =>
              patch(
                {
                  bodyFontFamily: e.target.value
                    ? (e.target.value as SpecialMassFontFamily)
                    : undefined,
                },
                e.target.value ? `Fuente cuerpo: ${e.target.value}` : 'Fuente única',
              )
            }
            className="bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-[11px] text-slate-700 focus:outline-none focus:border-indigo-600 disabled:bg-slate-100 disabled:text-slate-400 max-w-[145px]"
          >
            <option value="">Cuerpo: Igual al título</option>
            {SPECIAL_MASS_FONT_OPTIONS.map((f) => (
              <option key={`body-${f.value}`} value={f.value}>
                Cuerpo: {f.value}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-md px-2 py-1">
          <span className="text-[11px] font-semibold text-slate-700 mr-0.5">Título:</span>
          <button
            type="button"
            disabled={readOnly}
            title="Reducir tamaño del título"
            onClick={() => patch({ titleSizePx: Math.max(18, design.titleSizePx - 1) })}
            className="px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-50 font-semibold"
          >
            A-
          </button>
          <span className="w-6 text-center font-mono text-[11px] tabular-nums text-slate-800">
            {design.titleSizePx}
          </span>
          <button
            type="button"
            disabled={readOnly}
            title="Aumentar tamaño del título"
            onClick={() => patch({ titleSizePx: Math.min(40, design.titleSizePx + 1) })}
            className="px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-50 font-semibold"
          >
            A+
          </button>

          <button
            type="button"
            disabled={readOnly}
            title="Negrita en el título"
            onClick={() => patch({ titleBold: !design.titleBold })}
            className={`px-1.5 py-0.5 border rounded font-bold disabled:opacity-50 ${
              design.titleBold
                ? 'bg-indigo-700 border-indigo-700 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            B
          </button>
          <button
            type="button"
            disabled={readOnly}
            title="Cursiva en el título"
            onClick={() => patch({ titleItalic: !design.titleItalic })}
            className={`px-1.5 py-0.5 border rounded italic font-serif disabled:opacity-50 ${
              design.titleItalic
                ? 'bg-indigo-700 border-indigo-700 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            I
          </button>
          <button
            type="button"
            disabled={readOnly}
            title="Subrayado del título"
            onClick={() => patch({ titleUnderline: !isUnderline })}
            className={`px-1.5 py-0.5 border rounded underline disabled:opacity-50 ${
              isUnderline
                ? 'bg-indigo-700 border-indigo-700 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            U
          </button>
          <button
            type="button"
            disabled={readOnly}
            title="Mayúsculas / Normal en el título"
            onClick={() =>
              patch({ titleTransform: isUppercase ? 'none' : 'uppercase' })
            }
            className={`px-1.5 py-0.5 border rounded text-[10px] font-semibold disabled:opacity-50 ${
              isUppercase
                ? 'bg-indigo-700 border-indigo-700 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            AA
          </button>
        </div>

        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-md px-2 py-1">
          <span className="text-[11px] font-semibold text-slate-700 mr-0.5">Texto:</span>
          <button
            type="button"
            disabled={readOnly}
            title="Reducir tamaño del texto"
            onClick={() => patch({ bodySizePx: Math.max(11, design.bodySizePx - 1) })}
            className="px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-50"
          >
            -
          </button>
          <span className="w-6 text-center font-mono text-[11px] tabular-nums text-slate-800">
            {design.bodySizePx}
          </span>
          <button
            type="button"
            disabled={readOnly}
            title="Aumentar tamaño del texto"
            onClick={() => patch({ bodySizePx: Math.min(20, design.bodySizePx + 1) })}
            className="px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-50"
          >
            +
          </button>
        </div>

        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-md px-2 py-1">
          <span className="text-[11px] font-semibold text-slate-700 mr-0.5">Alineación:</span>
          {(
            [
              { align: 'left', Icon: AlignLeft, title: 'Alinear cabecera a la izquierda' },
              { align: 'center', Icon: AlignCenter, title: 'Centrar cabecera' },
              { align: 'right', Icon: AlignRight, title: 'Alinear cabecera a la derecha' },
            ] as const
          ).map((item) => {
            const AlignIcon = item.Icon;
            return (
              <button
                key={item.align}
                type="button"
                disabled={readOnly}
                title={item.title}
                onClick={() => patch({ headerAlign: item.align })}
                className={`p-1 border rounded disabled:opacity-50 ${
                  headerAlign === item.align
                    ? 'bg-indigo-700 border-indigo-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                <AlignIcon className="w-3.5 h-3.5" />
              </button>
            );
          })}

          <button
            type="button"
            disabled={readOnly}
            title="Intercambiar columna izquierda y derecha"
            onClick={() => patch({ swapColumns: !design.swapColumns }, 'Intercambio de columnas')}
            className={`inline-flex items-center gap-1 px-2 py-0.5 border rounded text-[11px] font-medium disabled:opacity-50 ${
              design.swapColumns
                ? 'bg-indigo-700 border-indigo-700 text-white'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <ArrowLeftRight className="w-3 h-3" />
            Columnas Izq↔Der
          </button>
        </div>
      </div>

      {/* Row 2: Colores + Estilo de hoja */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5 bg-white border border-slate-200 rounded-md px-2 py-1">
          <span className="text-[11px] font-semibold text-slate-700">Colores:</span>
          {(
            [
              { key: 'titleColor', label: 'Título', title: 'Color del título principal' },
              { key: 'textColor', label: 'Texto', title: 'Color de texto y nombres' },
              { key: 'accentColor', label: 'Acento', title: 'Color de acento y líneas' },
              { key: 'paperBgColor', label: 'Hoja', title: 'Color de fondo de la hoja' },
              { key: 'headerBgColor', label: 'Cabecera', title: 'Color de fondo de la cabecera' },
            ] as const
          ).map((c) => (
            <label
              key={c.key}
              title={c.title}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded cursor-pointer hover:border-indigo-400"
            >
              <input
                type="color"
                disabled={readOnly}
                value={design[c.key]}
                onChange={(e) => patch({ [c.key]: e.target.value })}
                className="w-3.5 h-3.5 p-0 border-0 bg-transparent cursor-pointer"
              />
              <span className="text-[10px] font-medium text-slate-700">{c.label}</span>
            </label>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 bg-white border border-slate-200 rounded-md px-2 py-1">
          <span className="text-[11px] font-semibold text-slate-700">Hoja:</span>
          <select
            aria-label="Marco (Barra)"
            title="Estilo de borde de la hoja"
            disabled={readOnly}
            value={design.borderStyle}
            onChange={(e) =>
              patch({ borderStyle: e.target.value as SpecialMassBorderStyle })
            }
            className="bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-[11px] text-slate-800 disabled:bg-slate-100"
          >
            <option value="none">Marco: Ninguno</option>
            <option value="thin">Marco: Fino</option>
            <option value="double">Marco: Doble</option>
            <option value="ornate">Marco: Solemne</option>
          </select>

          <select
            aria-label="Cabecera (Barra)"
            title="Diseño de la cabecera superior"
            disabled={readOnly}
            value={design.headerStyle}
            onChange={(e) =>
              patch({ headerStyle: e.target.value as SpecialMassHeaderStyle })
            }
            className="bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-[11px] text-slate-800 disabled:bg-slate-100"
          >
            <option value="minimal">Cabecera: Abierta</option>
            <option value="framed-banner">Cabecera: Recuadro</option>
            <option value="top-band">Cabecera: Banda sup.</option>
          </select>

          <select
            aria-label="Adorno (Barra)"
            title="Adorno debajo del título"
            disabled={readOnly}
            value={design.flourishStyle}
            onChange={(e) =>
              patch({ flourishStyle: e.target.value as SpecialMassFlourishStyle })
            }
            className="bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-[11px] text-slate-800 disabled:bg-slate-100"
          >
            <option value="classic-cross">Adorno: Cruz</option>
            <option value="double-rule">Adorno: Doble filete</option>
            <option value="minimal-line">Adorno: Línea</option>
            <option value="none">Adorno: Ninguno</option>
          </select>

          <select
            aria-label="Espaciado (Barra)"
            title="Densidad del espacio entre secciones"
            disabled={readOnly}
            value={design.density}
            onChange={(e) =>
              patch({ density: e.target.value as SpecialMassDensity })
            }
            className="bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 text-[11px] text-slate-800 disabled:bg-slate-100"
          >
            <option value="compact">Espacio: Compacto</option>
            <option value="standard">Espacio: Estándar</option>
            <option value="airy">Espacio: Amplio</option>
          </select>
        </div>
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
  sheetKind?: 'weekly' | 'special';
  activePresetId?: string;
  designHistory?: DesignVersionEntry[];
  scheduleTitle: string;
  daysCount: number;
  presets: SpecialMassDesignPreset[];
  readOnly: boolean;
  initialTab?: 'formats' | 'editor' | 'layout' | 'generator' | 'history';
  onUnlockReadOnly: () => void;
  onChangeDesign: (nextDesign: SpecialMassDesignConfig, presetId?: string, reason?: string) => void;
  onSavePreset: (
    name: string,
    description: string | undefined,
    design: SpecialMassDesignConfig,
    source: SpecialMassDesignPreset['source'],
  ) => string;
  onDeletePreset: (presetId: string) => void;
  onOpenUploadModal?: () => void;
  onResetToOriginal?: () => void;
  onRestoreVersion?: (versionId: string) => void;
  onSaveCheckpoint?: (label?: string) => void;
  hasCustomDesign?: boolean;
  isGuestMode?: boolean;
  guestOwnedPresetIds?: string[];
  onNotify?: (message: string) => void;
}

type StudioTab = 'formats' | 'editor' | 'layout' | 'generator' | 'history';

const QUICK_REFINEMENTS = [
  'Haz el título más grande y en dorado',
  'Usa papel marfil con tipografía Cinzel romana',
  'Cambia a tonos azul mariano con cabecera recuadro',
  'Intercambia las columnas de lado',
  'Mueve las notas arriba y tabla abajo',
  'Pon doble marco y bordes de tabla resaltados',
];

export function SpecialMassDesignEditor({
  design,
  sheetKind = 'special',
  activePresetId,
  designHistory = [],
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
  onRestoreVersion,
  onSaveCheckpoint,
  hasCustomDesign = false,
  isGuestMode = false,
  guestOwnedPresetIds,
  onNotify,
}: SpecialMassDesignEditorProps) {
  const [studioTab, setStudioTab] = useState<StudioTab>(initialTab);
  const [checkpointLabel, setCheckpointLabel] = useState('');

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

  const patchDesign = (patch: Partial<SpecialMassDesignConfig>, reason = 'Edición manual') => {
    if (readOnly) {
      onNotify?.('Documento en solo lectura. Pulsa "Editar" para modificar el diseño.');
      return;
    }
    onChangeDesign({ ...design, ...patch }, undefined, reason);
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
      onChangeDesign(design, savedId, `Formato: ${clean}`);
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
      onChangeDesign(parsed.design, savedId, `Formato importado: ${parsed.name}`);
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
      onChangeDesign(nextDesign, undefined, `Diseño IA: ${data.presetName || 'Personalizado'}`);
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
    onChangeDesign(nextDesign, undefined, `Diseño Local: ${result.presetName}`);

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
          <div className="flex flex-wrap items-center gap-1 bg-slate-200/70 p-0.5 rounded-md">
            {(
              [
                { id: 'generator', label: 'Chat IA & Offline' },
                { id: 'formats', label: `Formatos (${presets.length})` },
                { id: 'editor', label: 'Fuentes y Colores' },
                { id: 'layout', label: 'Posición y Orden' },
                { id: 'history', label: `Versiones (${designHistory.length})` },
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
                        onChangeDesign(preset.design, preset.id, `Formato: ${preset.name}`);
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

                    {!preset.builtIn &&
                      (!isGuestMode ||
                        preset.id.startsWith('guest-design-') ||
                        Boolean(guestOwnedPresetIds?.includes(preset.id))) && (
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
            {/* Dual Typography & Sizes */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
              <div className="md:col-span-3 space-y-1">
                <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                  <Type className="w-3.5 h-3.5 text-indigo-700" />
                  Fuente principal (Títulos)
                </label>
                <select
                  aria-label="Fuente tipográfica de la hoja"
                  disabled={readOnly}
                  value={design.fontFamily}
                  onChange={(e) =>
                    patchDesign(
                      { fontFamily: e.target.value as SpecialMassFontFamily },
                      `Fuente: ${e.target.value}`,
                    )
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

              <div className="md:col-span-3 space-y-1">
                <label className="flex items-center gap-1 text-[11px] font-semibold text-slate-700">
                  <Type className="w-3.5 h-3.5 text-slate-500" />
                  Fuente secundaria (Cuerpo/Tablas)
                </label>
                <select
                  aria-label="Fuente secundaria para cuerpo"
                  disabled={readOnly}
                  value={design.bodyFontFamily ?? ''}
                  onChange={(e) =>
                    patchDesign(
                      {
                        bodyFontFamily: e.target.value
                          ? (e.target.value as SpecialMassFontFamily)
                          : undefined,
                      },
                      e.target.value ? `Fuente cuerpo: ${e.target.value}` : 'Fuente única',
                    )
                  }
                  className="w-full bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600 disabled:bg-slate-100"
                >
                  <option value="">Usar fuente principal ({design.fontFamily})</option>
                  {SPECIAL_MASS_FONT_OPTIONS.map((f) => (
                    <option key={`ed-body-${f.value}`} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              {(
                [
                  { key: 'titleSizePx', label: 'Título (px)', min: 18, max: 40 },
                  { key: 'headingSizePx', label: 'Secciones (px)', min: 14, max: 26 },
                  { key: 'bodySizePx', label: 'Cuerpo (px)', min: 11, max: 20 },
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

            {/* Extra Typography Controls: Bold, Italic, Underline, Case, Spacing, Align */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 bg-slate-50/70 p-2.5 rounded border border-slate-200">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-600">
                  <span className="font-medium">Subtítulo (px)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {design.subtitleSizePx}
                  </span>
                </div>
                <input
                  type="range"
                  disabled={readOnly}
                  min={11}
                  max={24}
                  value={design.subtitleSizePx}
                  onChange={(e) =>
                    patchDesign({ subtitleSizePx: Number(e.target.value) })
                  }
                  className="w-full accent-indigo-700 cursor-pointer disabled:opacity-50"
                />
              </div>

              <div className="space-y-1">
                <span className="block text-[11px] font-semibold text-slate-700">
                  Estilo del título
                </span>
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => patchDesign({ titleBold: !design.titleBold })}
                    className={`px-2 py-1 text-xs font-bold border rounded disabled:opacity-50 ${
                      design.titleBold
                        ? 'bg-indigo-700 border-indigo-700 text-white'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    Negrita
                  </button>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() => patchDesign({ titleItalic: !design.titleItalic })}
                    className={`px-2 py-1 text-xs italic border rounded disabled:opacity-50 ${
                      design.titleItalic
                        ? 'bg-indigo-700 border-indigo-700 text-white'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    Cursiva
                  </button>
                  <button
                    type="button"
                    disabled={readOnly}
                    onClick={() =>
                      patchDesign({
                        titleUnderline: !(
                          design.titleUnderline ?? sheetKind === 'weekly'
                        ),
                      })
                    }
                    className={`px-2 py-1 text-xs underline border rounded disabled:opacity-50 ${
                      (design.titleUnderline ?? sheetKind === 'weekly')
                        ? 'bg-indigo-700 border-indigo-700 text-white'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    Subr.
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Mayúsculas y tracking
                </label>
                <div className="grid grid-cols-2 gap-1">
                  <select
                    aria-label="Mayúsculas del título"
                    disabled={readOnly}
                    value={design.titleTransform ?? 'uppercase'}
                    onChange={(e) =>
                      patchDesign({
                        titleTransform: e.target.value as 'uppercase' | 'capitalize' | 'none',
                      })
                    }
                    className="bg-white border border-slate-200 rounded px-1.5 py-1 text-[11px]"
                  >
                    <option value="uppercase">MAYÚS</option>
                    <option value="capitalize">Capital</option>
                    <option value="none">Normal</option>
                  </select>
                  <select
                    aria-label="Espaciado entre letras"
                    disabled={readOnly}
                    value={design.letterSpacing ?? 'wide'}
                    onChange={(e) =>
                      patchDesign({
                        letterSpacing: e.target.value as 'tight' | 'normal' | 'wide' | 'wider',
                      })
                    }
                    className="bg-white border border-slate-200 rounded px-1.5 py-1 text-[11px]"
                  >
                    <option value="tight">Compacto</option>
                    <option value="normal">Normal</option>
                    <option value="wide">Amplio</option>
                    <option value="wider">Muy amplio</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <span className="block text-[11px] font-semibold text-slate-700">
                  Alineación cabecera / notas
                </span>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Alineación de cabecera"
                    disabled={readOnly}
                    value={design.headerAlign ?? 'center'}
                    onChange={(e) =>
                      patchDesign({ headerAlign: e.target.value as SheetTextAlign })
                    }
                    className="flex-1 bg-white border border-slate-200 rounded px-1.5 py-1 text-[11px]"
                  >
                    <option value="left">Cab: Izq</option>
                    <option value="center">Cab: Centro</option>
                    <option value="right">Cab: Der</option>
                  </select>
                  <select
                    aria-label="Alineación de notas"
                    disabled={readOnly}
                    value={design.notesAlign ?? 'center'}
                    onChange={(e) =>
                      patchDesign({ notesAlign: e.target.value as SheetTextAlign })
                    }
                    className="flex-1 bg-white border border-slate-200 rounded px-1.5 py-1 text-[11px]"
                  >
                    <option value="left">Notas: Izq</option>
                    <option value="center">Notas: Centro</option>
                    <option value="right">Notas: Der</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] text-slate-600">
                  <span className="font-medium">Esquinas hoja (px)</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">
                    {design.borderRadiusPx ?? 2}px
                  </span>
                </div>
                <input
                  type="range"
                  disabled={readOnly}
                  min={0}
                  max={20}
                  value={design.borderRadiusPx ?? 2}
                  onChange={(e) =>
                    patchDesign({ borderRadiusPx: Number(e.target.value) })
                  }
                  className="w-full accent-indigo-700 cursor-pointer disabled:opacity-50"
                />
              </div>
            </div>

            {/* Color Controls */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-700">
                Paleta de colores del documento
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2">
                {(
                  [
                    { key: 'titleColor', label: 'Título', val: design.titleColor },
                    {
                      key: 'sectionHeadingColor',
                      label: 'Secciones',
                      val:
                        design.sectionHeadingColor ??
                        (sheetKind === 'weekly' ? design.accentColor : design.titleColor),
                    },
                    { key: 'subtitleColor', label: 'Subtítulo', val: design.subtitleColor },
                    { key: 'textColor', label: 'Texto', val: design.textColor },
                    { key: 'accentColor', label: 'Acento', val: design.accentColor },
                    { key: 'paperBgColor', label: 'Hoja', val: design.paperBgColor },
                    { key: 'headerBgColor', label: 'Cabecera', val: design.headerBgColor },
                    { key: 'tableTintColor', label: 'Tabla', val: design.tableTintColor },
                    { key: 'borderColor', label: 'Marco', val: design.borderColor },
                  ] as const
                ).map((c) => (
                  <label
                    key={c.key}
                    className="flex items-center gap-2 p-1.5 border border-slate-200 rounded bg-slate-50/70 text-[11px] cursor-pointer"
                  >
                    <input
                      type="color"
                      disabled={readOnly}
                      value={c.val}
                      onChange={(e) => patchDesign({ [c.key]: e.target.value })}
                      className="w-5 h-5 rounded border-0 p-0 bg-transparent cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-medium text-slate-800 truncate">{c.label}</div>
                      <div className="font-mono text-[10px] text-slate-500 uppercase">
                        {c.val}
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
                  Espaciado y márgenes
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
                Resaltar bordes y cabecera de tabla
              </label>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setStudioTab('layout')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                >
                  <LayoutGrid className="w-3.5 h-3.5 text-indigo-700" />
                  Mover posiciones →
                </button>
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
          </div>
        )}

        {studioTab === 'layout' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold text-slate-900">
                  Posición libre de columnas, tablas y secciones
                </h4>
                <p className="text-[11px] text-slate-500">
                  Reordena cualquier bloque de la hoja o cambia la proporción e intercambio de columnas.
                </p>
              </div>
              <button
                type="button"
                disabled={readOnly}
                onClick={() =>
                  patchDesign(
                    {
                      swapColumns: false,
                      columnRatio: sheetKind === 'weekly' ? '50-50' : '42-58',
                      massTablePosition: 'top',
                      specialMatrixPosition: 'middle',
                      notesPosition: 'bottom',
                      leftSectionOrder: [...DEFAULT_SCHEDULE_LEFT_ORDER],
                      rightSectionOrder: ['week1', 'week2'],
                      specialLeftOrder: [...DEFAULT_SPECIAL_LEFT_ORDER],
                      paperPaddingScale: 'normal',
                    },
                    'Posiciones restablecidas',
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50"
              >
                <RotateCcw className="w-3 h-3" />
                Posiciones originales
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Orden de columnas principales
                </label>
                <button
                  type="button"
                  disabled={readOnly}
                  onClick={() =>
                    patchDesign(
                      { swapColumns: !design.swapColumns },
                      'Intercambio de columnas',
                    )
                  }
                  className={`w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border disabled:opacity-50 ${
                    design.swapColumns
                      ? 'bg-indigo-700 border-indigo-700 text-white'
                      : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  {design.swapColumns
                    ? 'Invertidas (Lectores | Servicios)'
                    : 'Normal (Servicios | Lectores)'}
                </button>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Proporción de columnas
                </label>
                <select
                  aria-label="Proporción de columnas"
                  disabled={readOnly}
                  value={design.columnRatio ?? (sheetKind === 'weekly' ? '50-50' : '42-58')}
                  onChange={(e) =>
                    patchDesign(
                      { columnRatio: e.target.value as SheetColumnRatio },
                      'Proporción de columnas',
                    )
                  }
                  className="w-full bg-white border border-slate-200 rounded px-2 py-1.5 text-xs"
                >
                  <option value="50-50">50% / 50% (Simétrico)</option>
                  <option value="42-58">42% / 58% (Más espacio Lectores)</option>
                  <option value="58-42">58% / 42% (Más espacio Servicios)</option>
                  <option value="35-65">35% / 65% (Lectores ancho)</option>
                </select>
              </div>

              {sheetKind === 'weekly' ? (
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Posición de Mass Schedule
                  </label>
                  <select
                    aria-label="Posición de Mass Schedule"
                    disabled={readOnly}
                    value={design.massTablePosition ?? 'top'}
                    onChange={(e) =>
                      patchDesign(
                        { massTablePosition: e.target.value as 'top' | 'bottom' },
                        'Posición Mass Schedule',
                      )
                    }
                    className="w-full bg-white border border-slate-200 rounded px-2 py-1.5 text-xs"
                  >
                    <option value="top">Arriba (Encima de columnas)</option>
                    <option value="bottom">Abajo (Debajo de columnas)</option>
                  </select>
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-slate-700">
                    Posición de Tabla Diaria
                  </label>
                  <select
                    aria-label="Posición de Tabla Diaria"
                    disabled={readOnly}
                    value={design.specialMatrixPosition ?? 'middle'}
                    onChange={(e) =>
                      patchDesign(
                        {
                          specialMatrixPosition: e.target.value as 'above' | 'middle' | 'bottom',
                        },
                        'Posición tabla diaria',
                      )
                    }
                    className="w-full bg-white border border-slate-200 rounded px-2 py-1.5 text-xs"
                  >
                    <option value="above">Arriba (Encima de columnas)</option>
                    <option value="middle">En medio (Antes de Notes)</option>
                    <option value="bottom">Al final (Debajo de Notes)</option>
                  </select>
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-slate-700">
                  Posición de Notas y Márgenes
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <select
                    aria-label="Posición de Notas"
                    disabled={readOnly}
                    value={design.notesPosition ?? 'bottom'}
                    onChange={(e) =>
                      patchDesign(
                        { notesPosition: e.target.value as 'top' | 'bottom' },
                        'Posición de notas',
                      )
                    }
                    className="bg-white border border-slate-200 rounded px-1.5 py-1.5 text-xs"
                  >
                    <option value="bottom">Notas: Pie</option>
                    <option value="top">Notas: Arriba</option>
                  </select>
                  <select
                    aria-label="Márgenes de hoja"
                    disabled={readOnly}
                    value={design.paperPaddingScale ?? 'normal'}
                    onChange={(e) =>
                      patchDesign({
                        paperPaddingScale: e.target.value as 'compact' | 'normal' | 'wide',
                      })
                    }
                    className="bg-white border border-slate-200 rounded px-1.5 py-1.5 text-xs"
                  >
                    <option value="compact">Margen: Estrecho</option>
                    <option value="normal">Margen: Normal</option>
                    <option value="wide">Margen: Amplio</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Interactive Reordering of Blocks */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
              <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70 space-y-2">
                <div className="text-[11px] font-semibold text-slate-800">
                  Orden vertical — Columna de Servicios (Homily, Altar Servers, Gifts...)
                </div>
                <div className="space-y-1.5">
                  {(() => {
                    const order =
                      sheetKind === 'weekly'
                        ? (design.leftSectionOrder?.length
                            ? design.leftSectionOrder
                            : DEFAULT_SCHEDULE_LEFT_ORDER)
                        : (design.specialLeftOrder?.length
                            ? design.specialLeftOrder
                            : DEFAULT_SPECIAL_LEFT_ORDER);

                    const moveItem = (idx: number, dir: -1 | 1) => {
                      const targetIdx = idx + dir;
                      if (targetIdx < 0 || targetIdx >= order.length) return;
                      const nextOrder = [...order];
                      const [moved] = nextOrder.splice(idx, 1);
                      nextOrder.splice(targetIdx, 0, moved);
                      if (sheetKind === 'weekly') {
                        patchDesign(
                          { leftSectionOrder: nextOrder as ScheduleLeftSectionKey[] },
                          'Reordenar bloques',
                        );
                      } else {
                        patchDesign(
                          { specialLeftOrder: nextOrder as SpecialLeftSectionKey[] },
                          'Reordenar bloques',
                        );
                      }
                    };

                    return order.map((key, idx) => (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                      >
                        <span className="font-medium text-slate-800">
                          {idx + 1}.{' '}
                          {sheetKind === 'weekly'
                            ? SCHEDULE_SECTION_LABELS[key as ScheduleLeftSectionKey]
                            : SPECIAL_SECTION_LABELS[key as SpecialLeftSectionKey]}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={readOnly || idx === 0}
                            onClick={() => moveItem(idx, -1)}
                            title="Subir bloque"
                            className="p-1 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-40"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={readOnly || idx === order.length - 1}
                            onClick={() => moveItem(idx, 1)}
                            title="Bajar bloque"
                            className="p-1 border border-slate-200 rounded hover:bg-slate-100 disabled:opacity-40"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ));
                  })()}
                </div>
              </div>

              {sheetKind === 'weekly' && (
                <div className="border border-slate-200 rounded-md p-3 bg-slate-50/70 space-y-2">
                  <div className="text-[11px] font-semibold text-slate-800">
                    Orden vertical — Columna de Lectores (Semana 1 y Semana 2)
                  </div>
                  <div className="space-y-1.5">
                    {(() => {
                      const rOrder: Array<'week1' | 'week2'> =
                        design.rightSectionOrder?.length === 2
                          ? design.rightSectionOrder
                          : ['week1', 'week2'];
                      const labels: Record<'week1' | 'week2', string> = {
                        week1: 'Semana 1 (Readers + Prayers)',
                        week2: 'Semana 2 (Siguiente semana + Prayers)',
                      };
                      const swapReaders = () => {
                        patchDesign(
                          { rightSectionOrder: [rOrder[1], rOrder[0]] },
                          'Intercambiar semanas de lectores',
                        );
                      };
                      return (
                        <>
                          {rOrder.map((rk, idx) => (
                            <div
                              key={rk}
                              className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-white border border-slate-200 rounded text-xs"
                            >
                              <span className="font-medium text-slate-800">
                                {idx + 1}. {labels[rk]}
                              </span>
                            </div>
                          ))}
                          <button
                            type="button"
                            disabled={readOnly}
                            onClick={swapReaders}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                          >
                            <ArrowLeftRight className="w-3 h-3" />
                            Intercambiar orden Semana 1 ↔ Semana 2
                          </button>
                        </>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {studioTab === 'history' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold text-slate-900">
                  Historial de versiones de diseño (siempre puedes volver atrás o al Original)
                </h4>
                <p className="text-[11px] text-slate-500">
                  Cada cambio importante guarda una copia automática aquí. Restaurar una versión guarda primero la actual.
                </p>
              </div>
              {onResetToOriginal && (
                <button
                  type="button"
                  disabled={readOnly || !hasCustomDesign}
                  onClick={onResetToOriginal}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Volver al Diseño Original
                </button>
              )}
            </div>

            {onSaveCheckpoint && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveCheckpoint(checkpointLabel.trim() || undefined);
                  setCheckpointLabel('');
                }}
                className="flex flex-wrap items-center gap-2 p-2.5 bg-slate-50 border border-slate-200 rounded-md"
              >
                <input
                  type="text"
                  disabled={readOnly}
                  value={checkpointLabel}
                  onChange={(e) => setCheckpointLabel(e.target.value)}
                  placeholder="Nombre opcional para guardar este punto (ej. Versión antes de cambiar colores)..."
                  maxLength={70}
                  className="flex-1 min-w-[220px] bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs focus:outline-none focus:border-indigo-600"
                />
                <button
                  type="submit"
                  disabled={readOnly}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-700 rounded hover:bg-indigo-800 disabled:opacity-50 whitespace-nowrap"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  Guardar versión actual
                </button>
              </form>
            )}

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {/* Always show Original as permanent anchor */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md border border-slate-200 bg-slate-50">
                <div className="space-y-0.5">
                  <div className="text-xs font-semibold text-slate-900">
                    Diseño Original Clásico ({sheetKind === 'weekly' ? 'Ordo 2026 Sorts Mill Goudy' : 'Plantilla Base'})
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Siempre disponible como punto de partida intacto
                  </div>
                </div>
                {onResetToOriginal && (
                  <button
                    type="button"
                    disabled={readOnly || !hasCustomDesign}
                    onClick={onResetToOriginal}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-45"
                  >
                    <RotateCcw className="w-3 h-3" />
                    {hasCustomDesign ? 'Restaurar Original' : 'Activo ahora'}
                  </button>
                )}
              </div>

              {designHistory.length === 0 ? (
                <div className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-200 rounded-md">
                  Aún no hay versiones anteriores guardadas en esta hoja. Al cambiar fuente, colores, posición o usar el diseñador IA/Offline se irán guardando aquí.
                </div>
              ) : (
                designHistory.map((ver) => (
                  <div
                    key={ver.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-md border border-slate-200 bg-white hover:bg-slate-50/70"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900 truncate">
                          {ver.label}
                        </span>
                        {ver.design && (
                          <span className="inline-flex items-center gap-1">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-slate-300"
                              style={{ backgroundColor: ver.design.titleColor }}
                            />
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-slate-300"
                              style={{ backgroundColor: ver.design.accentColor }}
                            />
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-slate-300"
                              style={{ backgroundColor: ver.design.paperBgColor }}
                            />
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {new Date(ver.savedAtIso).toLocaleString()} ·{' '}
                        {ver.design ? `${ver.design.fontFamily} (${ver.design.bodySizePx}px)` : 'Original clásico'}
                      </div>
                    </div>
                    {onRestoreVersion && (
                      <button
                        type="button"
                        disabled={readOnly}
                        onClick={() => onRestoreVersion(ver.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 disabled:opacity-50"
                      >
                        <Undo2 className="w-3 h-3" />
                        Restaurar esta versión
                      </button>
                    )}
                  </div>
                ))
              )}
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
                                    onChangeDesign(
                                      turn.designSnapshot,
                                      undefined,
                                      `${turn.source === 'ai' ? 'IA' : 'Local'}: ${turn.presetName || 'Diseño'}`,
                                    );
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
                      if (!readOnly) onChangeDesign(snap, savedId, 'Formato guardado');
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
