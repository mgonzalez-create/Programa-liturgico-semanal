import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  ArrowLeftRight,
  BookmarkPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  History,
  Lock,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  Wand2,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import {
  DesignElementTarget,
  DesignVersionEntry,
  SheetTextAlign,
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
  getFontCssStack,
  HARMONIZED_COLOR_PALETTES,
  LiturgicalSeasonMood,
  PAPER_TINT_SWATCHES,
  parseImportedDesignPresetJson,
  refineOfflineLiturgicalDesign,
  SPECIAL_MASS_FONT_OPTIONS,
  TEXT_COLOR_SWATCHES,
} from '../utils/specialMassDesign';

const ELEMENT_TARGETS: Array<{ id: DesignElementTarget; label: string }> = [
  { id: 'title', label: 'Título' },
  { id: 'subtitle', label: 'Subtítulo' },
  { id: 'headings', label: 'Secciones' },
  { id: 'table', label: 'Tabla' },
  { id: 'notes', label: 'Notas' },
];

type SizeTier = 'small' | 'medium' | 'large';

const SIZE_TIERS: Record<
  DesignElementTarget,
  { small: number; medium: number; large: number; min: number; max: number }
> = {
  title: { small: 22, medium: 27, large: 33, min: 18, max: 40 },
  subtitle: { small: 13, medium: 15, large: 18, min: 11, max: 24 },
  headings: { small: 16, medium: 19, large: 22, min: 14, max: 28 },
  table: { small: 12, medium: 14, large: 16, min: 11, max: 20 },
  notes: { small: 12, medium: 14, large: 17, min: 11, max: 22 },
};

function getElementFont(design: SpecialMassDesignConfig, target: DesignElementTarget): SpecialMassFontFamily {
  switch (target) {
    case 'title':
      return design.fontFamily;
    case 'subtitle':
      return design.subtitleFontFamily ?? design.fontFamily;
    case 'headings':
      return design.headingsFontFamily ?? design.fontFamily;
    case 'table':
      return design.tableFontFamily ?? design.bodyFontFamily ?? design.fontFamily;
    case 'notes':
      return design.notesFontFamily ?? design.bodyFontFamily ?? design.fontFamily;
  }
}

function getElementSizePx(design: SpecialMassDesignConfig, target: DesignElementTarget): number {
  switch (target) {
    case 'title':
      return design.titleSizePx;
    case 'subtitle':
      return design.subtitleSizePx;
    case 'headings':
      return design.headingSizePx;
    case 'table':
      return design.tableSizePx ?? design.bodySizePx;
    case 'notes':
      return design.notesSizePx ?? design.bodySizePx;
  }
}

function getSizeTierLabel(px: number, target: DesignElementTarget): SizeTier {
  const cfg = SIZE_TIERS[target];
  const dSmall = Math.abs(px - cfg.small);
  const dMed = Math.abs(px - cfg.medium);
  const dLarge = Math.abs(px - cfg.large);
  if (dSmall <= dMed && dSmall <= dLarge) return 'small';
  if (dLarge <= dMed && dLarge <= dSmall) return 'large';
  return 'medium';
}

function getElementBold(design: SpecialMassDesignConfig, target: DesignElementTarget): boolean {
  switch (target) {
    case 'title':
      return design.titleBold ?? false;
    case 'subtitle':
      return design.subtitleBold ?? false;
    case 'headings':
      return design.headingsBold ?? true;
    case 'table':
      return design.tableBold ?? false;
    case 'notes':
      return design.notesBold ?? false;
  }
}

function getElementItalic(design: SpecialMassDesignConfig, target: DesignElementTarget): boolean {
  switch (target) {
    case 'title':
      return design.titleItalic ?? false;
    case 'subtitle':
      return design.subtitleItalic ?? true;
    case 'headings':
      return design.headingsItalic ?? false;
    case 'table':
      return design.tableItalic ?? false;
    case 'notes':
      return design.notesItalic ?? false;
  }
}

function getElementUnderline(design: SpecialMassDesignConfig, target: DesignElementTarget): boolean {
  switch (target) {
    case 'title':
      return design.titleUnderline ?? false;
    case 'subtitle':
      return design.subtitleUnderline ?? false;
    case 'headings':
      return design.headingsUnderline ?? true;
    case 'table':
      return design.tableUnderline ?? false;
    case 'notes':
      return design.notesUnderline ?? false;
  }
}

function getElementAlign(design: SpecialMassDesignConfig, target: DesignElementTarget): SheetTextAlign {
  switch (target) {
    case 'title':
      return design.headerAlign ?? 'center';
    case 'subtitle':
      return design.subtitleAlign ?? design.headerAlign ?? 'center';
    case 'headings':
      return design.headingsAlign ?? 'left';
    case 'table':
      return design.tableAlign ?? 'center';
    case 'notes':
      return design.notesAlign ?? 'center';
  }
}

function getElementColor(design: SpecialMassDesignConfig, target: DesignElementTarget): string {
  switch (target) {
    case 'title':
      return design.titleColor;
    case 'subtitle':
      return design.subtitleColor;
    case 'headings':
      return design.sectionHeadingColor ?? design.accentColor;
    case 'table':
      return design.tableTextColor ?? design.textColor;
    case 'notes':
      return design.notesColor ?? design.textColor;
  }
}

export interface SpecialMassContextToolbarProps {
  design: SpecialMassDesignConfig;
  selectedElement: DesignElementTarget;
  onSelectElement: (target: DesignElementTarget) => void;
  designHistory?: DesignVersionEntry[];
  readOnly: boolean;
  isGuestMode?: boolean;
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  onUnlockReadOnly: () => void;
  onChangeDesign: (nextDesign: SpecialMassDesignConfig, presetId?: string, reason?: string) => void;
  onUndoVersion?: () => void;
  onResetToOriginal?: () => void;
  hasCustomDesign?: boolean;
  onNotify?: (message: string) => void;
}

export const SpecialMassContextToolbar: React.FC<SpecialMassContextToolbarProps> = ({
  design,
  selectedElement,
  onSelectElement,
  designHistory = [],
  readOnly,
  isGuestMode = false,
  sidebarOpen,
  onToggleSidebar,
  onUnlockReadOnly,
  onChangeDesign,
  onUndoVersion,
  onResetToOriginal,
  hasCustomDesign = false,
  onNotify,
}) => {
  const [colorMenuOpen, setColorMenuOpen] = useState(false);
  const colorPopoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!colorMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (colorPopoverRef.current && !colorPopoverRef.current.contains(event.target as Node)) {
        setColorMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [colorMenuOpen]);

  const patch = (partial: Partial<SpecialMassDesignConfig>, reason: string) => {
    if (readOnly) {
      onNotify?.('Documento en solo lectura. Pulsa "Editar" para modificar el diseño.');
      return;
    }
    onChangeDesign({ ...design, ...partial }, undefined, reason);
  };

  const currentFont = getElementFont(design, selectedElement);
  const currentSizePx = getElementSizePx(design, selectedElement);
  const currentTier = getSizeTierLabel(currentSizePx, selectedElement);
  const isBold = getElementBold(design, selectedElement);
  const isItalic = getElementItalic(design, selectedElement);
  const isUnderline = getElementUnderline(design, selectedElement);
  const currentAlign = getElementAlign(design, selectedElement);
  const currentColor = getElementColor(design, selectedElement);

  const handleFontChange = (font: SpecialMassFontFamily) => {
    const targetLabel = ELEMENT_TARGETS.find((t) => t.id === selectedElement)?.label ?? 'Elemento';
    switch (selectedElement) {
      case 'title':
        patch({ fontFamily: font }, `Fuente ${targetLabel}: ${font}`);
        break;
      case 'subtitle':
        patch({ subtitleFontFamily: font }, `Fuente ${targetLabel}: ${font}`);
        break;
      case 'headings':
        patch({ headingsFontFamily: font }, `Fuente ${targetLabel}: ${font}`);
        break;
      case 'table':
        patch({ tableFontFamily: font, bodyFontFamily: font }, `Fuente ${targetLabel}: ${font}`);
        break;
      case 'notes':
        patch({ notesFontFamily: font }, `Fuente ${targetLabel}: ${font}`);
        break;
    }
  };

  const setSizePx = (px: number) => {
    const clamped = Math.max(SIZE_TIERS[selectedElement].min, Math.min(SIZE_TIERS[selectedElement].max, px));
    const targetLabel = ELEMENT_TARGETS.find((t) => t.id === selectedElement)?.label ?? 'Elemento';
    switch (selectedElement) {
      case 'title':
        patch({ titleSizePx: clamped }, `Tamaño ${targetLabel}`);
        break;
      case 'subtitle':
        patch({ subtitleSizePx: clamped }, `Tamaño ${targetLabel}`);
        break;
      case 'headings':
        patch({ headingSizePx: clamped }, `Tamaño ${targetLabel}`);
        break;
      case 'table':
        patch({ tableSizePx: clamped, bodySizePx: clamped }, `Tamaño ${targetLabel}`);
        break;
      case 'notes':
        patch({ notesSizePx: clamped }, `Tamaño ${targetLabel}`);
        break;
    }
  };

  const toggleStyle = (styleKey: 'bold' | 'italic' | 'underline') => {
    const targetLabel = ELEMENT_TARGETS.find((t) => t.id === selectedElement)?.label ?? 'Elemento';
    if (selectedElement === 'title') {
      if (styleKey === 'bold') patch({ titleBold: !isBold }, `Estilo ${targetLabel}`);
      if (styleKey === 'italic') patch({ titleItalic: !isItalic }, `Estilo ${targetLabel}`);
      if (styleKey === 'underline') patch({ titleUnderline: !isUnderline }, `Estilo ${targetLabel}`);
    } else if (selectedElement === 'subtitle') {
      if (styleKey === 'bold') patch({ subtitleBold: !isBold }, `Estilo ${targetLabel}`);
      if (styleKey === 'italic') patch({ subtitleItalic: !isItalic }, `Estilo ${targetLabel}`);
      if (styleKey === 'underline') patch({ subtitleUnderline: !isUnderline }, `Estilo ${targetLabel}`);
    } else if (selectedElement === 'headings') {
      if (styleKey === 'bold') patch({ headingsBold: !isBold }, `Estilo ${targetLabel}`);
      if (styleKey === 'italic') patch({ headingsItalic: !isItalic }, `Estilo ${targetLabel}`);
      if (styleKey === 'underline') patch({ headingsUnderline: !isUnderline }, `Estilo ${targetLabel}`);
    } else if (selectedElement === 'table') {
      if (styleKey === 'bold') patch({ tableBold: !isBold }, `Estilo ${targetLabel}`);
      if (styleKey === 'italic') patch({ tableItalic: !isItalic }, `Estilo ${targetLabel}`);
      if (styleKey === 'underline') patch({ tableUnderline: !isUnderline }, `Estilo ${targetLabel}`);
    } else {
      if (styleKey === 'bold') patch({ notesBold: !isBold }, `Estilo ${targetLabel}`);
      if (styleKey === 'italic') patch({ notesItalic: !isItalic }, `Estilo ${targetLabel}`);
      if (styleKey === 'underline') patch({ notesUnderline: !isUnderline }, `Estilo ${targetLabel}`);
    }
  };

  const setElementAlign = (align: SheetTextAlign) => {
    const targetLabel = ELEMENT_TARGETS.find((t) => t.id === selectedElement)?.label ?? 'Elemento';
    switch (selectedElement) {
      case 'title':
        patch({ headerAlign: align }, `Alineación ${targetLabel}`);
        break;
      case 'subtitle':
        patch({ subtitleAlign: align }, `Alineación ${targetLabel}`);
        break;
      case 'headings':
        patch({ headingsAlign: align }, `Alineación ${targetLabel}`);
        break;
      case 'table':
        patch({ tableAlign: align }, `Alineación ${targetLabel}`);
        break;
      case 'notes':
        patch({ notesAlign: align }, `Alineación ${targetLabel}`);
        break;
    }
  };

  const setElementColor = (color: string, colorName: string) => {
    const targetLabel = ELEMENT_TARGETS.find((t) => t.id === selectedElement)?.label ?? 'Elemento';
    switch (selectedElement) {
      case 'title':
        patch({ titleColor: color }, `Color ${targetLabel}: ${colorName}`);
        break;
      case 'subtitle':
        patch({ subtitleColor: color }, `Color ${targetLabel}: ${colorName}`);
        break;
      case 'headings':
        patch({ sectionHeadingColor: color }, `Color ${targetLabel}: ${colorName}`);
        break;
      case 'table':
        patch({ tableTextColor: color, textColor: color }, `Color ${targetLabel}: ${colorName}`);
        break;
      case 'notes':
        patch({ notesColor: color }, `Color ${targetLabel}: ${colorName}`);
        break;
    }
    setColorMenuOpen(false);
  };

  return (
    <div className="no-print bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 shadow-xs space-y-2">
      {/* Row 1: Contextual Target Selector + Undo / Reset / Sidebar Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-medium text-slate-500 mr-1">
            Editando:
          </span>
          <div className="inline-flex flex-wrap items-center gap-1 bg-slate-100 p-0.5 rounded-lg">
            {ELEMENT_TARGETS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectElement(item.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedElement === item.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          {isGuestMode && (
            <span className="text-[11px] text-indigo-700 ml-1">
              · Tus diseños de invitado
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {readOnly && !isGuestMode && (
            <button
              type="button"
              onClick={onUnlockReadOnly}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0"
            >
              <Lock className="w-3.5 h-3.5" />
              Desbloquear
            </button>
          )}
          {onUndoVersion && designHistory.length > 0 && !readOnly && (
            <button
              type="button"
              onClick={onUndoVersion}
              title="Deshacer último cambio visual"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Undo2 className="w-3.5 h-3.5" />
              Deshacer
            </button>
          )}
          {onResetToOriginal && hasCustomDesign && !readOnly && (
            <button
              type="button"
              onClick={onResetToOriginal}
              title="Restaurar el formato clásico original"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Original
            </button>
          )}
          <button
            type="button"
            onClick={onToggleSidebar}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              sidebarOpen
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {sidebarOpen ? (
              <PanelRightClose className="w-3.5 h-3.5" />
            ) : (
              <PanelRightOpen className="w-3.5 h-3.5" />
            )}
            Temas y Estilo
          </button>
        </div>
      </div>

      {/* Row 2: Google Docs / Slides Style Controls */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Clean Font Selector showing each font in its own typeface */}
        <select
          aria-label="Tipografía del elemento seleccionado"
          disabled={readOnly}
          value={currentFont}
          style={{ fontFamily: getFontCssStack(currentFont) }}
          onChange={(e) => handleFontChange(e.target.value as SpecialMassFontFamily)}
          className="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white focus:bg-white focus:border-slate-400 focus:outline-none text-xs text-slate-900 max-w-[190px] disabled:opacity-50"
        >
          {SPECIAL_MASS_FONT_OPTIONS.map((f) => (
            <option
              key={f.value}
              value={f.value}
              style={{ fontFamily: f.cssFamily }}
            >
              {f.value}
            </option>
          ))}
        </select>

        <div className="h-5 w-px bg-slate-200" aria-hidden="true" />

        {/* Simple Size Controls: A- / Pequeño-Mediano-Grande / A+ (No pixel numbers or sliders) */}
        <div className="inline-flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg p-0.5">
          <button
            type="button"
            disabled={readOnly}
            onClick={() => setSizePx(currentSizePx - 2)}
            title="Reducir tamaño"
            className="px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-white rounded-md disabled:opacity-40"
          >
            A-
          </button>
          <select
            aria-label="Escala de tamaño"
            disabled={readOnly}
            value={currentTier}
            onChange={(e) => {
              const tier = e.target.value as SizeTier;
              setSizePx(SIZE_TIERS[selectedElement][tier]);
            }}
            className="bg-transparent px-1.5 py-1 text-xs font-medium text-slate-800 focus:outline-none cursor-pointer disabled:opacity-50"
          >
            <option value="small">Pequeño</option>
            <option value="medium">Mediano</option>
            <option value="large">Grande</option>
          </select>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => setSizePx(currentSizePx + 2)}
            title="Aumentar tamaño"
            className="px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-white rounded-md disabled:opacity-40"
          >
            A+
          </button>
        </div>

        <div className="h-5 w-px bg-slate-200" aria-hidden="true" />

        {/* B / I / U Classic Buttons */}
        <div className="inline-flex items-center gap-0.5 bg-slate-50 border border-slate-200 rounded-lg p-0.5">
          <button
            type="button"
            disabled={readOnly}
            onClick={() => toggleStyle('bold')}
            title="Negrita"
            className={`w-7 h-7 rounded-md text-xs font-bold transition-colors disabled:opacity-40 ${
              isBold ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-white'
            }`}
          >
            B
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => toggleStyle('italic')}
            title="Cursiva"
            className={`w-7 h-7 rounded-md text-xs font-serif italic transition-colors disabled:opacity-40 ${
              isItalic ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-white'
            }`}
          >
            I
          </button>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => toggleStyle('underline')}
            title="Subrayado"
            className={`w-7 h-7 rounded-md text-xs underline transition-colors disabled:opacity-40 ${
              isUnderline ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-white'
            }`}
          >
            U
          </button>
        </div>

        <div className="h-5 w-px bg-slate-200" aria-hidden="true" />

        {/* 4 Alignment Icon Buttons: Left, Center, Right, Justify */}
        <div className="inline-flex items-center gap-0.5 bg-slate-50 border border-slate-200 rounded-lg p-0.5">
          {(
            [
              { align: 'left', Icon: AlignLeft, label: 'Izquierda' },
              { align: 'center', Icon: AlignCenter, label: 'Centro' },
              { align: 'right', Icon: AlignRight, label: 'Derecha' },
              { align: 'justify', Icon: AlignJustify, label: 'Justificado' },
            ] as const
          ).map(({ align, Icon, label }) => (
            <button
              key={align}
              type="button"
              disabled={readOnly}
              onClick={() => setElementAlign(align)}
              title={`Alinear: ${label}`}
              className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors disabled:opacity-40 ${
                currentAlign === align ? 'bg-slate-900 text-white' : 'text-slate-700 hover:bg-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>

        <div className="h-5 w-px bg-slate-200" aria-hidden="true" />

        {/* Circular Color Circle Popover (zero hex codes shown) */}
        <div className="relative" ref={colorPopoverRef}>
          <button
            type="button"
            disabled={readOnly}
            onClick={() => setColorMenuOpen((v) => !v)}
            title="Color del texto"
            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white inline-flex items-center gap-2 text-xs text-slate-700 disabled:opacity-40"
          >
            <span
              className="w-4 h-4 rounded-full border border-black/15 shrink-0"
              style={{ backgroundColor: currentColor }}
            />
            <span>Color</span>
          </button>

          {colorMenuOpen && (
            <div className="absolute left-0 top-full mt-1.5 z-40 w-52 bg-white border border-slate-200 rounded-xl shadow-lg p-3 space-y-2">
              <div className="text-[11px] font-medium text-slate-600">
                Color para {ELEMENT_TARGETS.find((t) => t.id === selectedElement)?.label}
              </div>
              <div className="grid grid-cols-5 gap-2">
                {TEXT_COLOR_SWATCHES.map((swatch) => {
                  const active = currentColor.toLowerCase() === swatch.value.toLowerCase();
                  return (
                    <button
                      key={swatch.value}
                      type="button"
                      title={swatch.label}
                      onClick={() => setElementColor(swatch.value, swatch.label)}
                      className={`w-7 h-7 rounded-full border transition-transform hover:scale-110 flex items-center justify-center ${
                        active ? 'ring-2 ring-offset-2 ring-slate-900 border-white' : 'border-black/15'
                      }`}
                      style={{ backgroundColor: swatch.value }}
                    >
                      {active && <Check className="w-3.5 h-3.5 text-white drop-shadow" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export interface SpecialMassThemesSidebarProps {
  design: SpecialMassDesignConfig;
  activePresetId?: string;
  designHistory?: DesignVersionEntry[];
  scheduleTitle: string;
  daysCount: number;
  presets: SpecialMassDesignPreset[];
  readOnly: boolean;
  isGuestMode?: boolean;
  guestOwnedPresetIds?: string[];
  onUnlockReadOnly: () => void;
  onChangeDesign: (nextDesign: SpecialMassDesignConfig, presetId?: string, reason?: string) => void;
  onSavePreset: (
    name: string,
    description: string | undefined,
    design: SpecialMassDesignConfig,
    source?: SpecialMassDesignPreset['source'],
  ) => string;
  onDeletePreset: (presetId: string) => void;
  onRestoreVersion?: (versionId: string) => void;
  onSaveCheckpoint?: (label?: string) => void;
  onNotify?: (message: string) => void;
}

type SidebarTab = 'temas' | 'colores' | 'detalles';

export const SpecialMassThemesSidebar: React.FC<SpecialMassThemesSidebarProps> = ({
  design,
  activePresetId,
  designHistory = [],
  scheduleTitle,
  daysCount,
  presets,
  readOnly,
  isGuestMode = false,
  guestOwnedPresetIds = [],
  onUnlockReadOnly,
  onChangeDesign,
  onSavePreset,
  onDeletePreset,
  onRestoreVersion,
  onSaveCheckpoint,
  onNotify,
}) => {
  const [tab, setTab] = useState<SidebarTab>('temas');
  const [addingTheme, setAddingTheme] = useState(false);
  const [newThemeName, setNewThemeName] = useState('');
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [importingJson, setImportingJson] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);

  // Assistant state (AI + Offline)
  const [prompt, setPrompt] = useState('');
  const [seasonMood, setSeasonMood] = useState<LiturgicalSeasonMood>('auto');
  const [aiLoading, setAiLoading] = useState(false);
  const [assistantReply, setAssistantReply] = useState<string | null>(null);
  const [assistantError, setAssistantError] = useState<string | null>(null);
  const [offlineSeed, setOfflineSeed] = useState(0);

  const patch = (partial: Partial<SpecialMassDesignConfig>, reason = 'Estilo global') => {
    if (readOnly) {
      onNotify?.('Documento en solo lectura. Pulsa "Editar" para modificar el diseño.');
      return;
    }
    onChangeDesign({ ...design, ...partial }, undefined, reason);
  };

  const handleSaveTheme = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newThemeName.trim();
    if (!clean) return;
    const savedId = onSavePreset(clean, undefined, design, 'custom');
    if (!readOnly) {
      onChangeDesign(design, savedId, `Tema guardado: ${clean}`);
    }
    setNewThemeName('');
    setAddingTheme(false);
    onNotify?.(`Tema "${clean}" guardado en la galería.`);
  };

  const handleGenerateOffline = () => {
    if (readOnly) {
      onNotify?.('Pulsa "Editar" para aplicar un diseño.');
      return;
    }
    const nextSeed = offlineSeed + 1;
    setOfflineSeed(nextSeed);
    const trimmed = prompt.trim();
    const res =
      trimmed && nextSeed % 2 === 1
        ? refineOfflineLiturgicalDesign({
            currentDesign: design,
            prompt: trimmed,
            seasonMood,
          })
        : generateOfflineLiturgicalDesign({
            prompt: trimmed || scheduleTitle,
            seasonMood,
            variantIndex: nextSeed,
          });
    onChangeDesign({ ...design, ...res.design }, undefined, `Diseño Local: ${res.presetName}`);
    setAssistantReply(`${res.presetName}: ${res.designRationale}`);
    setAssistantError(null);
  };

  const handleGenerateAi = async () => {
    if (readOnly) {
      onNotify?.('Pulsa "Editar" para aplicar un diseño.');
      return;
    }
    const displayPrompt = prompt.trim() || `Diseño litúrgico elegante para ${scheduleTitle}`;
    setAiLoading(true);
    setAssistantError(null);
    try {
      const response = await fetch('/api/gemini/special-mass-design', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: displayPrompt,
          seasonMood,
          scheduleTitle,
          daysCount,
          currentDesign: design,
          conversationHistory: [{ role: 'user', text: displayPrompt }],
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
        throw new Error(data.error || `Error ${response.status} al generar con IA.`);
      }
      const nextDesign: SpecialMassDesignConfig = { ...design, ...data.design };
      onChangeDesign(nextDesign, undefined, `Diseño IA: ${data.presetName || 'Personalizado'}`);
      setAssistantReply(`${data.presetName || 'Diseño IA'}: ${data.designRationale || 'Aplicado.'}`);
      setPrompt('');
    } catch (err) {
      setAssistantError(err instanceof Error ? err.message : 'No se pudo conectar con la IA.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleImportJson = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseImportedDesignPresetJson(importJsonText);
    if (!parsed) {
      onNotify?.('El JSON de diseño no es válido.');
      return;
    }
    const savedId = onSavePreset(parsed.name, parsed.description, parsed.design, 'custom');
    if (!readOnly) {
      onChangeDesign(parsed.design, savedId, `Tema importado: ${parsed.name}`);
    }
    setImportJsonText('');
    setImportingJson(false);
    onNotify?.(`Tema "${parsed.name}" importado y aplicado.`);
  };

  const handleCopyJson = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(
          { name: presets.find((p) => p.id === activePresetId)?.name || 'Tema Ordo', design },
          null,
          2,
        ),
      );
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 1800);
    } catch {
      onNotify?.('No se pudo copiar.');
    }
  };

  return (
    <aside className="no-print bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden flex flex-col lg:sticky lg:top-20">
      {/* Sidebar Header */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Temas y Estilo</h3>
            <p className="text-[11px] text-slate-500">
              Se sincroniza en todas las hojas de Misas Especiales
            </p>
          </div>
          {readOnly && !isGuestMode && (
            <button
              type="button"
              onClick={onUnlockReadOnly}
              className="text-[11px] font-semibold text-amber-800 bg-amber-100 px-2 py-1 rounded-md hover:bg-amber-200"
            >
              Editar
            </button>
          )}
        </div>

        {/* 3 Clean Tabs */}
        <div className="mt-3 grid grid-cols-3 gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setTab('temas')}
            className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'temas'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Temas
          </button>
          <button
            type="button"
            onClick={() => setTab('colores')}
            className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'colores'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Colores y Papel
          </button>
          <button
            type="button"
            onClick={() => setTab('detalles')}
            className={`py-1.5 px-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'detalles'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Detalles y Lemas
          </button>
        </div>
      </div>

      <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto">
        {/* TAB 1: TEMAS (Default visual thumbnail gallery) */}
        {tab === 'temas' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700">Galería de plantillas</span>
              <button
                type="button"
                onClick={() => setAddingTheme((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-700 hover:text-indigo-900"
              >
                <BookmarkPlus className="w-3.5 h-3.5" />
                Guardar actual
              </button>
            </div>

            {addingTheme && (
              <form
                onSubmit={handleSaveTheme}
                className="p-3 rounded-lg border border-slate-200 bg-slate-50 space-y-2"
              >
                <input
                  type="text"
                  required
                  value={newThemeName}
                  onChange={(e) => setNewThemeName(e.target.value)}
                  placeholder="Nombre del tema (ej. Pascua Dorado)"
                  className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-slate-900"
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setAddingTheme(false)}
                    className="px-2.5 py-1 text-xs text-slate-600 hover:text-slate-900"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 text-xs font-medium bg-slate-900 text-white rounded-md hover:bg-slate-800"
                  >
                    Guardar
                  </button>
                </div>
              </form>
            )}

            {/* Visual Miniature Broadsheet Thumbnail Grid */}
            <div className="grid grid-cols-2 gap-2.5">
              {presets.map((preset) => {
                const isSelected = activePresetId === preset.id;
                const d = preset.design;
                const canDelete = !preset.builtIn && (!isGuestMode || guestOwnedPresetIds.includes(preset.id));
                return (
                  <div
                    key={preset.id}
                    className={`group relative rounded-lg border transition-all overflow-hidden ${
                      isSelected
                        ? 'border-slate-900 ring-2 ring-slate-900/15'
                        : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={() =>
                        onChangeDesign(
                          { ...d },
                          preset.id,
                          `Tema: ${preset.name}`,
                        )
                      }
                      className="w-full text-left disabled:opacity-60"
                    >
                      {/* Miniature Broadsheet Mockup Preview */}
                      <div
                        className="p-2.5 h-24 flex flex-col justify-between"
                        style={{
                          backgroundColor: d.paperBgColor,
                          fontFamily: getFontCssStack(d.fontFamily),
                        }}
                      >
                        <div
                          className="w-full h-full p-1.5 flex flex-col items-center justify-center text-center"
                          style={{
                            borderStyle:
                              d.borderStyle === 'none'
                                ? 'none'
                                : d.borderStyle === 'double'
                                  ? 'double'
                                  : 'solid',
                            borderWidth:
                              d.borderStyle === 'none'
                                ? '0px'
                                : d.borderStyle === 'double'
                                  ? '3px'
                                  : '1px',
                            borderColor: d.borderColor,
                          }}
                        >
                          <div
                            className="w-full rounded-xs py-1 px-1"
                            style={{
                              backgroundColor:
                                d.headerStyle === 'minimal' ? 'transparent' : d.headerBgColor,
                              borderTop:
                                d.headerStyle === 'top-band'
                                  ? `2px solid ${d.accentColor}`
                                  : undefined,
                            }}
                          >
                            <div
                              className="text-[10px] font-semibold tracking-wide truncate"
                              style={{ color: d.titleColor }}
                            >
                              Ordo Solemne
                            </div>
                            <div
                              className="mx-auto mt-0.5 h-[1px] w-8 opacity-75"
                              style={{ backgroundColor: d.accentColor }}
                            />
                          </div>
                          <div className="mt-1.5 w-full grid grid-cols-2 gap-1 px-1">
                            <div className="h-1 rounded-full bg-black/15" />
                            <div className="h-1 rounded-full bg-black/15" />
                            <div className="h-1 rounded-full bg-black/10" />
                            <div className="h-1 rounded-full bg-black/10" />
                          </div>
                        </div>
                      </div>

                      <div className="px-2.5 py-2 bg-white border-t border-slate-100">
                        <div className="text-[11px] font-semibold text-slate-900 truncate">
                          {preset.name}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate mt-0.5">
                          {d.fontFamily}
                        </div>
                      </div>
                    </button>

                    {canDelete && !readOnly && (
                      <button
                        type="button"
                        onClick={() => onDeletePreset(preset.id)}
                        title="Eliminar tema guardado"
                        className="opacity-0 group-hover:opacity-100 absolute top-1.5 right-1.5 p-1 rounded-md bg-white/90 text-slate-500 hover:text-rose-600 shadow-xs transition-opacity"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Versiones Guardadas Accordion */}
            <div className="border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={() => setHistoryOpen((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-medium text-slate-700 hover:text-slate-900 py-1"
              >
                <span className="inline-flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-slate-500" />
                  Versiones anteriores ({designHistory.length})
                </span>
                {historyOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {historyOpen && (
                <div className="mt-2 space-y-2">
                  {onSaveCheckpoint && !readOnly && (
                    <button
                      type="button"
                      onClick={() => onSaveCheckpoint('Punto de control manual')}
                      className="w-full py-1.5 px-2.5 text-xs font-medium border border-slate-200 rounded-md hover:bg-slate-50 text-slate-700"
                    >
                      Guardar punto de control ahora
                    </button>
                  )}
                  {designHistory.length === 0 ? (
                    <p className="text-[11px] text-slate-500">
                      Cada cambio que hagas se guardará aquí para poder volver atrás.
                    </p>
                  ) : (
                    <div className="space-y-1.5 max-h-40 overflow-y-auto">
                      {designHistory.map((ver) => (
                        <div
                          key={ver.id}
                          className="flex items-center justify-between gap-2 text-[11px] py-1.5 px-2 rounded-md bg-slate-50 border border-slate-100"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-slate-800 truncate">{ver.label}</div>
                            <div className="text-[10px] text-slate-400">
                              {new Date(ver.savedAtIso).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>
                          {onRestoreVersion && !readOnly && (
                            <button
                              type="button"
                              onClick={() => onRestoreVersion(ver.id)}
                              className="text-indigo-700 hover:underline font-medium shrink-0"
                            >
                              Restaurar
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Asistente IA / Offline / JSON Accordion */}
            <div className="border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={() => setAssistantOpen((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-medium text-slate-700 hover:text-slate-900 py-1"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                  Asistente rápido y JSON
                </span>
                {assistantOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {assistantOpen && (
                <div className="mt-2.5 space-y-2.5">
                  <select
                    aria-label="Ambiente litúrgico"
                    value={seasonMood}
                    onChange={(e) => setSeasonMood(e.target.value as LiturgicalSeasonMood)}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-slate-50"
                  >
                    <option value="auto">Ambiente automático</option>
                    <option value="christmas">Navidad / Solemne</option>
                    <option value="lent_holy_week">Cuaresma / Semana Santa</option>
                    <option value="easter">Pascua (Blanco y Oro)</option>
                    <option value="marian">Fiestas Marianas</option>
                    <option value="pentecost">Pentecostés</option>
                    <option value="ordinary">Tiempo Ordinario</option>
                  </select>

                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={prompt}
                      onChange={(e) => setPrompt(e.target.value)}
                      placeholder="Ej. Azul mariano con doble marco..."
                      className="flex-1 min-w-0 px-2.5 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:border-slate-900"
                    />
                    <button
                      type="button"
                      disabled={readOnly || aiLoading}
                      onClick={handleGenerateAi}
                      title="Generar con IA"
                      className="px-2.5 py-1.5 rounded-md bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={readOnly}
                      onClick={handleGenerateOffline}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 disabled:opacity-50"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      Variación offline
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyJson}
                      title="Copiar JSON del diseño"
                      className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md hover:bg-slate-50 text-slate-700"
                    >
                      {copiedJson ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setImportingJson((v) => !v)}
                      title="Importar JSON"
                      className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md hover:bg-slate-50 text-slate-700"
                    >
                      <Upload className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {assistantReply && (
                    <p className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-md border border-slate-100">
                      {assistantReply}
                    </p>
                  )}
                  {assistantError && (
                    <p className="text-[11px] text-rose-700 bg-rose-50 p-2 rounded-md border border-rose-100">
                      {assistantError}
                    </p>
                  )}

                  {importingJson && (
                    <form onSubmit={handleImportJson} className="space-y-1.5">
                      <textarea
                        rows={3}
                        value={importJsonText}
                        onChange={(e) => setImportJsonText(e.target.value)}
                        placeholder="Pega aquí el JSON del tema..."
                        className="w-full p-2 text-[11px] font-mono border border-slate-200 rounded-md"
                      />
                      <button
                        type="submit"
                        className="w-full py-1.5 text-xs font-medium bg-slate-900 text-white rounded-md"
                      >
                        Aplicar JSON
                      </button>
                    </form>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: COLORES Y PAPEL */}
        {tab === 'colores' && (
          <div className="space-y-5">
            {/* Harmonized Palettes (Zero hex strings) */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-700">Paletas armonizadas</div>
              <div className="grid grid-cols-1 gap-2">
                {HARMONIZED_COLOR_PALETTES.map((pal) => {
                  const isActive =
                    design.titleColor.toLowerCase() === pal.titleColor.toLowerCase() &&
                    design.accentColor.toLowerCase() === pal.accentColor.toLowerCase();
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      disabled={readOnly}
                      onClick={() =>
                        patch(
                          {
                            titleColor: pal.titleColor,
                            subtitleColor: pal.subtitleColor,
                            sectionHeadingColor: pal.sectionHeadingColor,
                            textColor: pal.textColor,
                            tableTextColor: pal.textColor,
                            notesColor: pal.textColor,
                            accentColor: pal.accentColor,
                            headerBgColor: pal.headerBgColor,
                            tableTintColor: pal.tableTintColor,
                            borderColor: pal.borderColor,
                          },
                          `Paleta: ${pal.name}`,
                        )
                      }
                      className={`w-full px-3 py-2 rounded-lg border flex items-center justify-between transition-colors disabled:opacity-50 ${
                        isActive
                          ? 'border-slate-900 bg-slate-50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <span className="text-xs font-medium text-slate-800">{pal.name}</span>
                      <span className="flex items-center gap-1.5">
                        {[pal.titleColor, pal.accentColor, pal.borderColor, pal.headerBgColor].map(
                          (dotColor, idx) => (
                            <span
                              key={`${pal.id}-dot-${idx}`}
                              className="w-4 h-4 rounded-full border border-black/10"
                              style={{ backgroundColor: dotColor }}
                            />
                          ),
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Paper Tint Circular Swatches */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-700">Tono del papel</div>
              <div className="grid grid-cols-3 gap-2">
                {PAPER_TINT_SWATCHES.map((paper) => {
                  const active = design.paperBgColor.toLowerCase() === paper.value.toLowerCase();
                  return (
                    <button
                      key={paper.value}
                      type="button"
                      disabled={readOnly}
                      onClick={() =>
                        patch(
                          {
                            paperBgColor: paper.value,
                            headerBgColor: paper.headerBg,
                            tableTintColor: paper.tint,
                          },
                          `Papel: ${paper.label}`,
                        )
                      }
                      className={`p-2 rounded-lg border flex flex-col items-center gap-1.5 transition-colors disabled:opacity-50 ${
                        active ? 'border-slate-900 bg-slate-50' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="w-7 h-7 rounded-full border border-slate-300 shadow-2xs"
                        style={{ backgroundColor: paper.value }}
                      />
                      <span className="text-[11px] text-slate-700 text-center leading-tight">
                        {paper.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Border / Frame Visual Thumbnails (No dropdowns!) */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-700">Marco de la hoja</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'none', label: 'Sin marco' },
                    { id: 'thin', label: 'Fino' },
                    { id: 'double', label: 'Doble' },
                    { id: 'ornate', label: 'Solemne' },
                  ] as Array<{ id: SpecialMassBorderStyle; label: string }>
                ).map((b) => {
                  const active = design.borderStyle === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      disabled={readOnly}
                      onClick={() => patch({ borderStyle: b.id }, `Marco: ${b.label}`)}
                      className={`p-2 rounded-lg border flex flex-col items-center gap-1.5 transition-colors disabled:opacity-50 ${
                        active ? 'border-slate-900 bg-slate-50' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div
                        className="w-full h-10 rounded-xs bg-white flex items-center justify-center"
                        style={{
                          backgroundColor: design.paperBgColor,
                          borderStyle:
                            b.id === 'none' ? 'dashed' : b.id === 'double' ? 'double' : 'solid',
                          borderWidth:
                            b.id === 'none' ? '1px' : b.id === 'double' ? '4px' : b.id === 'ornate' ? '2px' : '1px',
                          borderColor: b.id === 'none' ? '#e2e8f0' : design.accentColor,
                          boxShadow:
                            b.id === 'ornate'
                              ? `inset 0 0 0 3px ${design.paperBgColor}, inset 0 0 0 4px ${design.accentColor}66`
                              : undefined,
                        }}
                      >
                        <div className="w-8 h-1 rounded-full bg-slate-200" />
                      </div>
                      <span className="text-[11px] font-medium text-slate-700">{b.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Density */}
            <div className="space-y-2">
              <div className="text-xs font-medium text-slate-700">Espaciado de la hoja</div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'compact', label: 'Compacto' },
                    { id: 'standard', label: 'Estándar' },
                    { id: 'airy', label: 'Amplio' },
                  ] as Array<{ id: SpecialMassDensity; label: string }>
                ).map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    disabled={readOnly}
                    onClick={() => patch({ density: sp.id }, `Espaciado: ${sp.label}`)}
                    className={`py-1.5 px-2 rounded-lg border text-xs font-medium transition-colors disabled:opacity-50 ${
                      design.density === sp.id
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: DETALLES Y LEMAS */}
        {tab === 'detalles' && (
          <div className="space-y-4">
            <div className="space-y-2.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Sello superior (opcional)
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  value={design.badgeLabel ?? ''}
                  onChange={(e) => patch({ badgeLabel: e.target.value }, 'Editar sello')}
                  placeholder="Ej. IN SOLEMNITATE DOMINI"
                  className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-slate-900 focus:outline-none disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lema superior
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  value={design.mottoTop}
                  onChange={(e) => patch({ mottoTop: e.target.value }, 'Editar lema superior')}
                  className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-slate-900 focus:outline-none disabled:opacity-50"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Lema inferior
                </label>
                <input
                  type="text"
                  disabled={readOnly}
                  value={design.mottoBottom}
                  onChange={(e) => patch({ mottoBottom: e.target.value }, 'Editar lema inferior')}
                  className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:border-slate-900 focus:outline-none disabled:opacity-50"
                />
              </div>
            </div>

            {/* Visual Ornament / Flourish Previews */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-700">Adorno divisor</div>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'classic-cross', label: 'Cruz clásica' },
                    { id: 'double-rule', label: 'Doble filete' },
                    { id: 'minimal-line', label: 'Línea limpia' },
                    { id: 'none', label: 'Sin adorno' },
                  ] as Array<{ id: SpecialMassFlourishStyle; label: string }>
                ).map((fl) => {
                  const active = design.flourishStyle === fl.id;
                  return (
                    <button
                      key={fl.id}
                      type="button"
                      disabled={readOnly}
                      onClick={() => patch({ flourishStyle: fl.id }, `Adorno: ${fl.label}`)}
                      className={`p-2 rounded-lg border flex flex-col items-center gap-1.5 transition-colors disabled:opacity-50 ${
                        active ? 'border-slate-900 bg-slate-50' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="h-6 w-full flex items-center justify-center">
                        {fl.id === 'classic-cross' && (
                          <svg width="96" height="14" viewBox="0 0 120 16" fill="none">
                            <path d="M6 8H48M72 8H114" stroke={design.accentColor} strokeWidth="1" />
                            <path d="M53 8C56 4 58 4 60 8C62 12 64 12 67 8M60 2V14" stroke={design.textColor} strokeWidth="1.2" />
                            <circle cx="60" cy="8" r="1.8" fill={design.accentColor} />
                          </svg>
                        )}
                        {fl.id === 'double-rule' && (
                          <div className="w-20 space-y-1">
                            <div className="h-[1.5px]" style={{ backgroundColor: design.accentColor }} />
                            <div className="h-[0.5px] opacity-70" style={{ backgroundColor: design.accentColor }} />
                          </div>
                        )}
                        {fl.id === 'minimal-line' && (
                          <div className="w-20 h-[1px]" style={{ backgroundColor: design.accentColor }} />
                        )}
                        {fl.id === 'none' && (
                          <span className="text-[10px] text-slate-400">—</span>
                        )}
                      </div>
                      <span className="text-[11px] font-medium text-slate-700">{fl.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Header Style Visual Thumbnails */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="text-xs font-medium text-slate-700">Cabecera</div>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'minimal', label: 'Abierta' },
                    { id: 'framed-banner', label: 'Recuadro' },
                    { id: 'top-band', label: 'Banda' },
                  ] as Array<{ id: SpecialMassHeaderStyle; label: string }>
                ).map((hd) => {
                  const active = design.headerStyle === hd.id;
                  return (
                    <button
                      key={hd.id}
                      type="button"
                      disabled={readOnly}
                      onClick={() => patch({ headerStyle: hd.id }, `Cabecera: ${hd.label}`)}
                      className={`p-2 rounded-lg border flex flex-col items-center gap-1.5 transition-colors disabled:opacity-50 ${
                        active ? 'border-slate-900 bg-slate-50' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div
                        className="w-full h-7 rounded-xs flex items-center justify-center"
                        style={{
                          backgroundColor: hd.id === 'minimal' ? 'transparent' : design.headerBgColor,
                          border:
                            hd.id === 'framed-banner' ? `1px solid ${design.borderColor}` : '1px solid #f1f5f9',
                          borderTop:
                            hd.id === 'top-band' ? `3px solid ${design.accentColor}` : undefined,
                        }}
                      >
                        <div className="w-10 h-1 rounded-full" style={{ backgroundColor: design.titleColor }} />
                      </div>
                      <span className="text-[11px] font-medium text-slate-700">{hd.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Simple Layout Switches */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={readOnly}
                onClick={() => patch({ swapColumns: !design.swapColumns }, 'Intercambiar columnas')}
                className={`w-full px-3 py-2 rounded-lg border text-xs font-medium flex items-center justify-between transition-colors disabled:opacity-50 ${
                  design.swapColumns
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="inline-flex items-center gap-1.5">
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  Intercambiar columnas
                </span>
                <span>{design.swapColumns ? 'Activado' : 'Normal'}</span>
              </button>

              <button
                type="button"
                disabled={readOnly}
                onClick={() =>
                  patch({ showMatrixBorder: !design.showMatrixBorder }, 'Cuadrícula en tabla')
                }
                className={`w-full px-3 py-2 rounded-lg border text-xs font-medium flex items-center justify-between transition-colors disabled:opacity-50 ${
                  design.showMatrixBorder
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>Cuadrícula marcada en tabla</span>
                <span>{design.showMatrixBorder ? 'Sí' : 'No'}</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
