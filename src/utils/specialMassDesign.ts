import {
  DesignVersionEntry,
  ScheduleLeftSectionKey,
  SpecialLeftSectionKey,
  SpecialMassBorderStyle,
  SpecialMassDensity,
  SpecialMassDesignConfig,
  SpecialMassDesignPreset,
  SpecialMassFlourishStyle,
  SpecialMassFontFamily,
  SpecialMassHeaderStyle,
  SpecialMassSchedule,
} from '../types/liturgy';

export const SPECIAL_MASS_FONT_OPTIONS: Array<{
  value: SpecialMassFontFamily;
  label: string;
  cssFamily: string;
  category: string;
}> = [
  {
    value: 'Sorts Mill Goudy',
    label: 'Sorts Mill Goudy (Clásica Ordo)',
    cssFamily: '"Sorts Mill Goudy", Georgia, serif',
    category: 'Editorial clásica',
  },
  {
    value: 'Cormorant Garamond',
    label: 'Cormorant Garamond (Solemne)',
    cssFamily: '"Cormorant Garamond", Georgia, serif',
    category: 'Litúrgica elegante',
  },
  {
    value: 'EB Garamond',
    label: 'EB Garamond (Editorial clásica)',
    cssFamily: '"EB Garamond", Georgia, serif',
    category: 'Editorial imprenta',
  },
  {
    value: 'Libre Baskerville',
    label: 'Libre Baskerville (Libro tradicional)',
    cssFamily: '"Libre Baskerville", Georgia, serif',
    category: 'Clásica legible',
  },
  {
    value: 'Playfair Display',
    label: 'Playfair Display (Portada)',
    cssFamily: '"Playfair Display", Georgia, serif',
    category: 'Editorial contraste',
  },
  {
    value: 'Cinzel',
    label: 'Cinzel (Inscripción Romana)',
    cssFamily: '"Cinzel", Georgia, serif',
    category: 'Solemnidad romana',
  },
  {
    value: 'Lora',
    label: 'Lora (Lectura cálida)',
    cssFamily: '"Lora", Georgia, serif',
    category: 'Lectura serena',
  },
  {
    value: 'Merriweather',
    label: 'Merriweather (Serif robusta)',
    cssFamily: '"Merriweather", Georgia, serif',
    category: 'Lectura sólida',
  },
  {
    value: 'Oswald',
    label: 'Oswald (Condensada de cabecera)',
    cssFamily: '"Oswald", ui-sans-serif, system-ui, sans-serif',
    category: 'Display condensada',
  },
  {
    value: 'DM Sans',
    label: 'DM Sans (Moderna limpia)',
    cssFamily: '"DM Sans", ui-sans-serif, system-ui, sans-serif',
    category: 'Sans moderna',
  },
  {
    value: 'Plus Jakarta Sans',
    label: 'Plus Jakarta Sans (Contemporánea)',
    cssFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
    category: 'Sans geométrica',
  },
  {
    value: 'JetBrains Mono',
    label: 'JetBrains Mono (Tabular)',
    cssFamily: '"JetBrains Mono", ui-monospace, monospace',
    category: 'Monoespaciada',
  },
];

export const DEFAULT_SCHEDULE_LEFT_ORDER: ScheduleLeftSectionKey[] = [
  'homily',
  'altarServers',
  'gifts',
  'crossBearer',
  'eucharisticHour',
];

export const DEFAULT_SPECIAL_LEFT_ORDER: SpecialLeftSectionKey[] = [
  'homily',
  'group',
  'gifts',
];

export function cloneDesignConfig(
  d?: SpecialMassDesignConfig,
): SpecialMassDesignConfig | undefined {
  if (!d) return undefined;
  return {
    ...d,
    ...(d.leftSectionOrder ? { leftSectionOrder: [...d.leftSectionOrder] } : {}),
    ...(d.rightSectionOrder ? { rightSectionOrder: [...d.rightSectionOrder] } : {}),
    ...(d.specialLeftOrder ? { specialLeftOrder: [...d.specialLeftOrder] } : {}),
  };
}

export function areDesignsEqual(
  a?: SpecialMassDesignConfig,
  b?: SpecialMassDesignConfig,
): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}

export function pushDesignHistorySnapshot(
  prevHistory: DesignVersionEntry[] | undefined,
  prevDesign: SpecialMassDesignConfig | undefined,
  prevPresetId: string | undefined,
  label: string,
  coalesceWithinMs = 0,
): DesignVersionEntry[] {
  const history = prevHistory ? [...prevHistory] : [];
  const snapshotCopy = cloneDesignConfig(prevDesign);

  if (history.length > 0 && areDesignsEqual(history[0].design, snapshotCopy)) {
    return history;
  }

  if (coalesceWithinMs > 0 && history.length > 0) {
    const topTime = Date.parse(history[0].savedAtIso);
    if (
      Number.isFinite(topTime) &&
      Date.now() - topTime < coalesceWithinMs &&
      history[0].label === label
    ) {
      // Keep the earlier baseline snapshot from the start of the rapid edit burst
      return history;
    }
  }

  const entry: DesignVersionEntry = {
    id: `dv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label,
    savedAtIso: new Date().toISOString(),
    design: snapshotCopy,
    ...(prevPresetId ? { designPresetId: prevPresetId } : {}),
  };

  return [entry, ...history].slice(0, 30);
}

export function getFontCssStack(font: SpecialMassFontFamily): string {
  return (
    SPECIAL_MASS_FONT_OPTIONS.find((f) => f.value === font)?.cssFamily ??
    '"Sorts Mill Goudy", Georgia, serif'
  );
}

export function createDefaultDesignConfig(
  accent: SpecialMassSchedule['accentColor'] = 'crimson',
): SpecialMassDesignConfig {
  const accentHex =
    accent === 'indigo' ? '#3730a3' : accent === 'emerald' ? '#065f46' : '#b91c1c';
  return {
    fontFamily: 'Sorts Mill Goudy',
    titleSizePx: 27,
    subtitleSizePx: 15,
    headingSizePx: 19,
    bodySizePx: 15,
    titleColor: accentHex,
    subtitleColor: '#334155',
    textColor: '#111827',
    accentColor: accentHex,
    paperBgColor: '#ffffff',
    headerBgColor: '#ffffff',
    tableTintColor: '#f8fafc',
    borderStyle: 'thin',
    borderColor: '#cbd5e1',
    flourishStyle: 'classic-cross',
    headerStyle: 'minimal',
    density: 'standard',
    mottoTop: 'Thy Kingdom Come!',
    mottoBottom: 'Through the Kingdom of Christ to the Glory of God!',
    badgeLabel: '',
    showMatrixBorder: false,
  };
}

export interface HarmonizedPalettePreset {
  id: string;
  name: string;
  titleColor: string;
  subtitleColor: string;
  sectionHeadingColor: string;
  textColor: string;
  accentColor: string;
  headerBgColor: string;
  tableTintColor: string;
  borderColor: string;
}

export const HARMONIZED_COLOR_PALETTES: HarmonizedPalettePreset[] = [
  {
    id: 'crimson-liturgical',
    name: 'Carmesí Litúrgico',
    titleColor: '#991b1b',
    subtitleColor: '#334155',
    sectionHeadingColor: '#991b1b',
    textColor: '#111827',
    accentColor: '#b91c1c',
    headerBgColor: '#fef2f2',
    tableTintColor: '#fff1f2',
    borderColor: '#fca5a5',
  },
  {
    id: 'gold-imperial',
    name: 'Oro y Ámbar',
    titleColor: '#7c2d12',
    subtitleColor: '#57534e',
    sectionHeadingColor: '#92400e',
    textColor: '#1c1917',
    accentColor: '#b45309',
    headerBgColor: '#fef3c7',
    tableTintColor: '#fefce8',
    borderColor: '#d97706',
  },
  {
    id: 'marian-azure',
    name: 'Azul Mariano',
    titleColor: '#1e3a8a',
    subtitleColor: '#334155',
    sectionHeadingColor: '#1d4ed8',
    textColor: '#0f172a',
    accentColor: '#1d4ed8',
    headerBgColor: '#eff6ff',
    tableTintColor: '#f8fafc',
    borderColor: '#93c5fd',
  },
  {
    id: 'lent-violet',
    name: 'Púrpura Solemne',
    titleColor: '#4c1d95',
    subtitleColor: '#475569',
    sectionHeadingColor: '#6d28d9',
    textColor: '#0f172a',
    accentColor: '#6d28d9',
    headerBgColor: '#f5f3ff',
    tableTintColor: '#faf5ff',
    borderColor: '#c4b5fd',
  },
  {
    id: 'forest-ordinary',
    name: 'Verde Ordinario',
    titleColor: '#065f46',
    subtitleColor: '#475569',
    sectionHeadingColor: '#047857',
    textColor: '#111827',
    accentColor: '#047857',
    headerBgColor: '#ecfdf5',
    tableTintColor: '#f0fdf4',
    borderColor: '#86efac',
  },
  {
    id: 'monochrome-ink',
    name: 'Tinta Clásica',
    titleColor: '#0f172a',
    subtitleColor: '#475569',
    sectionHeadingColor: '#1e293b',
    textColor: '#0f172a',
    accentColor: '#334155',
    headerBgColor: '#f1f5f9',
    tableTintColor: '#f8fafc',
    borderColor: '#cbd5e1',
  },
];

export const TEXT_COLOR_SWATCHES: Array<{ label: string; value: string }> = [
  { label: 'Negro tinta', value: '#111827' },
  { label: 'Gris pizarra', value: '#334155' },
  { label: 'Carmesí', value: '#991b1b' },
  { label: 'Rojo rubí', value: '#b91c1c' },
  { label: 'Dorado', value: '#b45309' },
  { label: 'Sepia', value: '#7c2d12' },
  { label: 'Azul cobalto', value: '#1e3a8a' },
  { label: 'Índigo', value: '#3730a3' },
  { label: 'Púrpura', value: '#581c87' },
  { label: 'Verde bosque', value: '#065f46' },
];

export const PAPER_TINT_SWATCHES: Array<{ label: string; value: string; headerBg: string; tint: string }> = [
  { label: 'Blanco puro', value: '#ffffff', headerBg: '#ffffff', tint: '#f8fafc' },
  { label: 'Marfil cálido', value: '#fffdf7', headerBg: '#fef3c7', tint: '#fefce8' },
  { label: 'Lino suave', value: '#f8fafc', headerBg: '#f1f5f9', tint: '#f1f5f9' },
];

export function resolveScheduleDesign(
  schedule?: Pick<SpecialMassSchedule, 'accentColor' | 'design'> | null,
): SpecialMassDesignConfig {
  const base = createDefaultDesignConfig(schedule?.accentColor ?? 'crimson');
  if (!schedule?.design) return base;
  return {
    ...base,
    ...schedule.design,
  };
}

export const BUILTIN_SPECIAL_DESIGN_PRESETS: SpecialMassDesignPreset[] = [
  {
    id: 'preset-christmas-broadsheet',
    name: 'Navidad Carmesí Clásica',
    description: 'Tipografía Ordo clásica con título carmesí, ornamento de cruz y papel blanco limpio.',
    builtIn: true,
    source: 'builtin',
    createdAtIso: '2026-12-14T00:00:00.000Z',
    design: createDefaultDesignConfig('crimson'),
  },
  {
    id: 'preset-solemn-gold-ivory',
    name: 'Solemnidad Pergamino & Oro',
    description: 'Cormorant Garamond sobre marfil cálido con doble marco dorado y cabecera solemnizada.',
    builtIn: true,
    source: 'builtin',
    createdAtIso: '2026-12-14T00:00:00.000Z',
    design: {
      fontFamily: 'Cormorant Garamond',
      titleSizePx: 30,
      subtitleSizePx: 16,
      headingSizePx: 20,
      bodySizePx: 16,
      titleColor: '#7c2d12',
      subtitleColor: '#57534e',
      textColor: '#1c1917',
      accentColor: '#b45309',
      paperBgColor: '#fffdf7',
      headerBgColor: '#fef3c7',
      tableTintColor: '#fefce8',
      borderStyle: 'double',
      borderColor: '#d97706',
      flourishStyle: 'classic-cross',
      headerStyle: 'framed-banner',
      density: 'airy',
      mottoTop: 'Thy Kingdom Come!',
      mottoBottom: 'Through the Kingdom of Christ to the Glory of God!',
      badgeLabel: 'IN SOLEMNITATE DOMINI',
      showMatrixBorder: true,
    },
  },
  {
    id: 'preset-holy-week-violet',
    name: 'Cuaresma & Triduo Púrpura',
    description: 'Estilo sobrio en violeta litúrgico, filetes finos y lectura equilibrada para Semana Santa.',
    builtIn: true,
    source: 'builtin',
    createdAtIso: '2026-12-14T00:00:00.000Z',
    design: {
      fontFamily: 'Lora',
      titleSizePx: 26,
      subtitleSizePx: 15,
      headingSizePx: 18,
      bodySizePx: 15,
      titleColor: '#4c1d95',
      subtitleColor: '#475569',
      textColor: '#0f172a',
      accentColor: '#6d28d9',
      paperBgColor: '#ffffff',
      headerBgColor: '#f5f3ff',
      tableTintColor: '#faf5ff',
      borderStyle: 'ornate',
      borderColor: '#8b5cf6',
      flourishStyle: 'double-rule',
      headerStyle: 'top-band',
      density: 'standard',
      mottoTop: 'Thy Kingdom Come!',
      mottoBottom: 'Through the Kingdom of Christ to the Glory of God!',
      badgeLabel: 'HEBDOMADA SANCTA',
      showMatrixBorder: true,
    },
  },
  {
    id: 'preset-marian-azure',
    name: 'Inmaculada & Fiestas Marianas',
    description: 'Inscripción romana en azul cobalto con banda superior luminosa.',
    builtIn: true,
    source: 'builtin',
    createdAtIso: '2026-12-14T00:00:00.000Z',
    design: {
      fontFamily: 'Cinzel',
      titleSizePx: 26,
      subtitleSizePx: 14,
      headingSizePx: 18,
      bodySizePx: 14,
      titleColor: '#1e3a8a',
      subtitleColor: '#334155',
      textColor: '#0f172a',
      accentColor: '#1d4ed8',
      paperBgColor: '#ffffff',
      headerBgColor: '#eff6ff',
      tableTintColor: '#f8fafc',
      borderStyle: 'double',
      borderColor: '#93c5fd',
      flourishStyle: 'classic-cross',
      headerStyle: 'framed-banner',
      density: 'standard',
      mottoTop: 'Thy Kingdom Come!',
      mottoBottom: 'Through the Kingdom of Christ to the Glory of God!',
      badgeLabel: 'SUB TUUM PRAESIDIUM',
      showMatrixBorder: true,
    },
  },
  {
    id: 'preset-ordinary-emerald',
    name: 'Tiempo Ordinario & Retiros',
    description: 'Verde bosque sereno con líneas limpias y espaciado compacto para multi-días.',
    builtIn: true,
    source: 'builtin',
    createdAtIso: '2026-12-14T00:00:00.000Z',
    design: {
      fontFamily: 'Playfair Display',
      titleSizePx: 27,
      subtitleSizePx: 15,
      headingSizePx: 18,
      bodySizePx: 15,
      titleColor: '#065f46',
      subtitleColor: '#475569',
      textColor: '#111827',
      accentColor: '#047857',
      paperBgColor: '#ffffff',
      headerBgColor: '#ecfdf5',
      tableTintColor: '#f0fdf4',
      borderStyle: 'thin',
      borderColor: '#a7f3d0',
      flourishStyle: 'minimal-line',
      headerStyle: 'top-band',
      density: 'compact',
      mottoTop: 'Thy Kingdom Come!',
      mottoBottom: 'Through the Kingdom of Christ to the Glory of God!',
      badgeLabel: 'TEMPUS PER ANNUM',
      showMatrixBorder: false,
    },
  },
  {
    id: 'preset-modern-editorial',
    name: 'Editorial Sans Contemporáneo',
    description: 'Tipografía moderna nítida y jerarquía limpia para lectura rápida en sacristía.',
    builtIn: true,
    source: 'builtin',
    createdAtIso: '2026-12-14T00:00:00.000Z',
    design: {
      fontFamily: 'Plus Jakarta Sans',
      titleSizePx: 25,
      subtitleSizePx: 14,
      headingSizePx: 17,
      bodySizePx: 14,
      titleColor: '#0f172a',
      subtitleColor: '#475569',
      textColor: '#1e293b',
      accentColor: '#3730a3',
      paperBgColor: '#ffffff',
      headerBgColor: '#f1f5f9',
      tableTintColor: '#f8fafc',
      borderStyle: 'thin',
      borderColor: '#cbd5e1',
      flourishStyle: 'minimal-line',
      headerStyle: 'top-band',
      density: 'compact',
      mottoTop: 'Thy Kingdom Come!',
      mottoBottom: 'Through the Kingdom of Christ to the Glory of God!',
      badgeLabel: 'ORDO LITURGICUS',
      showMatrixBorder: true,
    },
  },
];

export type LiturgicalSeasonMood =
  | 'auto'
  | 'christmas'
  | 'lent_holy_week'
  | 'easter'
  | 'marian'
  | 'pentecost'
  | 'ordinary'
  | 'modern';

interface OfflinePaletteSpec {
  moodKey: string;
  label: string;
  titleColor: string;
  subtitleColor: string;
  textColor: string;
  accentColor: string;
  paperBgColor: string;
  headerBgColor: string;
  tableTintColor: string;
  borderColor: string;
  fonts: SpecialMassFontFamily[];
  borders: SpecialMassBorderStyle[];
  flourishes: SpecialMassFlourishStyle[];
  headers: SpecialMassHeaderStyle[];
  badges: string[];
}

const OFFLINE_PALETTES: OfflinePaletteSpec[] = [
  {
    moodKey: 'christmas',
    label: 'Navidad Carmesí & Dorado',
    titleColor: '#991b1b',
    subtitleColor: '#475569',
    textColor: '#111827',
    accentColor: '#b45309',
    paperBgColor: '#fffdf9',
    headerBgColor: '#fef2f2',
    tableTintColor: '#fffbeb',
    borderColor: '#fca5a5',
    fonts: ['Sorts Mill Goudy', 'Cormorant Garamond', 'Playfair Display'],
    borders: ['double', 'ornate', 'thin'],
    flourishes: ['classic-cross', 'double-rule'],
    headers: ['framed-banner', 'minimal'],
    badges: ['NATIVITAS DOMINI', 'IN OCTAVA NATIVITATIS', 'AD MAJOREM DEI GLORIAM'],
  },
  {
    moodKey: 'lent_holy_week',
    label: 'Semana Santa Violeta Solemne',
    titleColor: '#4c1d95',
    subtitleColor: '#475569',
    textColor: '#0f172a',
    accentColor: '#6d28d9',
    paperBgColor: '#ffffff',
    headerBgColor: '#f5f3ff',
    tableTintColor: '#faf5ff',
    borderColor: '#c4b5fd',
    fonts: ['Lora', 'Cormorant Garamond', 'Sorts Mill Goudy'],
    borders: ['ornate', 'double', 'thin'],
    flourishes: ['double-rule', 'classic-cross'],
    headers: ['top-band', 'framed-banner'],
    badges: ['HEBDOMADA SANCTA', 'TRIDUUM PASCHALE', 'CRUX CHRISTI'],
  },
  {
    moodKey: 'easter',
    label: 'Pascua & Epifanía Marfil Dorado',
    titleColor: '#92400e',
    subtitleColor: '#57534e',
    textColor: '#1c1917',
    accentColor: '#d97706',
    paperBgColor: '#fffef7',
    headerBgColor: '#fef3c7',
    tableTintColor: '#fefce8',
    borderColor: '#fcd34d',
    fonts: ['Cinzel', 'Cormorant Garamond', 'Playfair Display'],
    borders: ['double', 'ornate'],
    flourishes: ['classic-cross', 'double-rule'],
    headers: ['framed-banner', 'top-band'],
    badges: ['ALLELUIA · RESURREXIT', 'EPIPHANIA DOMINI', 'GLORIA IN EXCELSIS'],
  },
  {
    moodKey: 'marian',
    label: 'Azul Mariano Clásico',
    titleColor: '#1e3a8a',
    subtitleColor: '#334155',
    textColor: '#0f172a',
    accentColor: '#2563eb',
    paperBgColor: '#ffffff',
    headerBgColor: '#eff6ff',
    tableTintColor: '#f8fafc',
    borderColor: '#93c5fd',
    fonts: ['Cinzel', 'Lora', 'Cormorant Garamond'],
    borders: ['double', 'thin'],
    flourishes: ['classic-cross', 'minimal-line'],
    headers: ['framed-banner', 'top-band'],
    badges: ['AVE MARIA', 'TOTA PULCHRA', 'REGINA CAELI'],
  },
  {
    moodKey: 'pentecost',
    label: 'Pentecostés & Mártires Escarlata',
    titleColor: '#7f1d1d',
    subtitleColor: '#44403c',
    textColor: '#111827',
    accentColor: '#dc2626',
    paperBgColor: '#fffdfc',
    headerBgColor: '#fef2f2',
    tableTintColor: '#fff7ed',
    borderColor: '#f87171',
    fonts: ['Playfair Display', 'Cinzel', 'Sorts Mill Goudy'],
    borders: ['ornate', 'double'],
    flourishes: ['classic-cross', 'double-rule'],
    headers: ['top-band', 'framed-banner'],
    badges: ['VENI SANCTE SPIRITUS', 'IGNIS CARITATIS'],
  },
  {
    moodKey: 'ordinary',
    label: 'Retiros & Ordinario Esmeralda',
    titleColor: '#064e3b',
    subtitleColor: '#475569',
    textColor: '#111827',
    accentColor: '#059669',
    paperBgColor: '#ffffff',
    headerBgColor: '#ecfdf5',
    tableTintColor: '#f0fdf4',
    borderColor: '#6ee7b7',
    fonts: ['Lora', 'Sorts Mill Goudy', 'DM Sans'],
    borders: ['thin', 'double'],
    flourishes: ['minimal-line', 'classic-cross'],
    headers: ['top-band', 'minimal'],
    badges: ['PAX CHRISTI', 'TEMPUS PER ANNUM'],
  },
  {
    moodKey: 'modern',
    label: 'Editorial Contemporáneo Grafito',
    titleColor: '#0f172a',
    subtitleColor: '#475569',
    textColor: '#1e293b',
    accentColor: '#3730a3',
    paperBgColor: '#ffffff',
    headerBgColor: '#f1f5f9',
    tableTintColor: '#f8fafc',
    borderColor: '#cbd5e1',
    fonts: ['DM Sans', 'Plus Jakarta Sans', 'Playfair Display'],
    borders: ['thin', 'none'],
    flourishes: ['minimal-line', 'double-rule'],
    headers: ['top-band', 'minimal'],
    badges: ['ORDO SACRISTIA', 'SPECIAL LITURGY'],
  },
];

export function generateOfflineLiturgicalDesign(params: {
  prompt: string;
  seasonMood: LiturgicalSeasonMood;
  variantIndex: number;
}): {
  presetName: string;
  designRationale: string;
  design: SpecialMassDesignConfig;
} {
  const lower = params.prompt.toLowerCase();
  let matchedMood = params.seasonMood;

  if (matchedMood === 'auto') {
    if (/navidad|christmas|adviento|advent|nochebuena|octav/.test(lower)) {
      matchedMood = 'christmas';
    } else if (/semana santa|cuaresma|lent|triduo|triduum|viernes santo|morado|violet|púrpura/.test(lower)) {
      matchedMood = 'lent_holy_week';
    } else if (/pascua|easter|epifan|epiphany|oro|gold|dorado|pergamino|ivory|marfil/.test(lower)) {
      matchedMood = 'easter';
    } else if (/mar[ií]a|guadalupe|inmaculada|azul|blue|marian/.test(lower)) {
      matchedMood = 'marian';
    } else if (/pentecost|esp[ií]ritu|rojo|scarlet|escarlata/.test(lower)) {
      matchedMood = 'pentecost';
    } else if (/modern|sans|limpio|minimal|contempor/.test(lower)) {
      matchedMood = 'modern';
    } else if (/verde|green|retiro|ordinario|ordinary/.test(lower)) {
      matchedMood = 'ordinary';
    } else {
      const cycle: LiturgicalSeasonMood[] = [
        'christmas',
        'easter',
        'lent_holy_week',
        'marian',
        'ordinary',
        'modern',
      ];
      matchedMood = cycle[params.variantIndex % cycle.length];
    }
  }

  const palette =
    OFFLINE_PALETTES.find((p) => p.moodKey === matchedMood) ?? OFFLINE_PALETTES[0];
  const v = Math.abs(params.variantIndex);

  const fontOverride: SpecialMassFontFamily | undefined =
    /cinzel|romana/.test(lower)
      ? 'Cinzel'
      : /cormorant/.test(lower)
        ? 'Cormorant Garamond'
        : /playfair/.test(lower)
          ? 'Playfair Display'
          : /lora/.test(lower)
            ? 'Lora'
            : /sans|modern/.test(lower)
              ? 'Plus Jakarta Sans'
              : /goudy|cl[aá]sic/.test(lower)
                ? 'Sorts Mill Goudy'
                : undefined;

  const density: SpecialMassDensity = /compact|denso|muchos d[ií]as/.test(lower)
    ? 'compact'
    : /amplio|espacioso|solemne|aire/.test(lower)
      ? 'airy'
      : (['standard', 'airy', 'compact'] as const)[v % 3];

  const fontFamily = fontOverride ?? palette.fonts[v % palette.fonts.length];
  const borderStyle = /sin borde|minimal/.test(lower)
    ? 'none'
    : /doble/.test(lower)
      ? 'double'
      : /ornat|marco/.test(lower)
        ? 'ornate'
        : palette.borders[v % palette.borders.length];
  const flourishStyle = /sin adorno|sin l[ií]nea/.test(lower)
    ? 'none'
    : palette.flourishes[v % palette.flourishes.length];
  const headerStyle = /banda/.test(lower)
    ? 'top-band'
    : /marco|banner/.test(lower)
      ? 'framed-banner'
      : palette.headers[v % palette.headers.length];

  const titleSizePx = density === 'airy' ? 30 : density === 'compact' ? 25 : 27;
  const bodySizePx = density === 'airy' ? 16 : density === 'compact' ? 14 : 15;

  const design: SpecialMassDesignConfig = {
    fontFamily,
    titleSizePx,
    subtitleSizePx: bodySizePx,
    headingSizePx: bodySizePx + 4,
    bodySizePx,
    titleColor: palette.titleColor,
    subtitleColor: palette.subtitleColor,
    textColor: palette.textColor,
    accentColor: palette.accentColor,
    paperBgColor: palette.paperBgColor,
    headerBgColor: palette.headerBgColor,
    tableTintColor: palette.tableTintColor,
    borderStyle,
    borderColor: palette.borderColor,
    flourishStyle,
    headerStyle,
    density,
    mottoTop: 'Thy Kingdom Come!',
    mottoBottom: 'Through the Kingdom of Christ to the Glory of God!',
    badgeLabel: palette.badges[v % palette.badges.length],
    showMatrixBorder: v % 2 === 0 || borderStyle !== 'none',
  };

  return {
    presetName: `${palette.label} #${(v % 9) + 1}`,
    designRationale: `Combinación offline generada con tipografía ${fontFamily}, paleta ${palette.label.toLowerCase()} y marco ${borderStyle}.`,
    design,
  };
}

export function parseImportedDesignPresetJson(
  rawJson: string,
): { name: string; description?: string; design: SpecialMassDesignConfig } | null {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const sourceObj =
      parsed.design && typeof parsed.design === 'object'
        ? (parsed.design as Record<string, unknown>)
        : parsed;
    const base = createDefaultDesignConfig('crimson');

    const validFont = SPECIAL_MASS_FONT_OPTIONS.some((f) => f.value === sourceObj.fontFamily)
      ? (sourceObj.fontFamily as SpecialMassFontFamily)
      : base.fontFamily;
    const hexOr = (val: unknown, fb: string) =>
      typeof val === 'string' && /^#[0-9a-fA-F]{3,6}$/.test(val.trim()) ? val.trim() : fb;
    const numOr = (val: unknown, min: number, max: number, fb: number) => {
      const n = Number(val);
      return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fb;
    };

    const design: SpecialMassDesignConfig = {
      fontFamily: validFont,
      titleSizePx: numOr(sourceObj.titleSizePx, 20, 38, base.titleSizePx),
      subtitleSizePx: numOr(sourceObj.subtitleSizePx, 12, 22, base.subtitleSizePx),
      headingSizePx: numOr(sourceObj.headingSizePx, 15, 24, base.headingSizePx),
      bodySizePx: numOr(sourceObj.bodySizePx, 12, 19, base.bodySizePx),
      titleColor: hexOr(sourceObj.titleColor, base.titleColor),
      subtitleColor: hexOr(sourceObj.subtitleColor, base.subtitleColor),
      textColor: hexOr(sourceObj.textColor, base.textColor),
      accentColor: hexOr(sourceObj.accentColor, base.accentColor),
      paperBgColor: hexOr(sourceObj.paperBgColor, base.paperBgColor),
      headerBgColor: hexOr(sourceObj.headerBgColor, base.headerBgColor),
      tableTintColor: hexOr(sourceObj.tableTintColor, base.tableTintColor),
      borderStyle: (['none', 'thin', 'double', 'ornate'] as const).includes(
        sourceObj.borderStyle as SpecialMassBorderStyle,
      )
        ? (sourceObj.borderStyle as SpecialMassBorderStyle)
        : base.borderStyle,
      borderColor: hexOr(sourceObj.borderColor, base.borderColor),
      flourishStyle: (['classic-cross', 'double-rule', 'minimal-line', 'none'] as const).includes(
        sourceObj.flourishStyle as SpecialMassFlourishStyle,
      )
        ? (sourceObj.flourishStyle as SpecialMassFlourishStyle)
        : base.flourishStyle,
      headerStyle: (['minimal', 'framed-banner', 'top-band'] as const).includes(
        sourceObj.headerStyle as SpecialMassHeaderStyle,
      )
        ? (sourceObj.headerStyle as SpecialMassHeaderStyle)
        : base.headerStyle,
      density: (['compact', 'standard', 'airy'] as const).includes(
        sourceObj.density as SpecialMassDensity,
      )
        ? (sourceObj.density as SpecialMassDensity)
        : base.density,
      mottoTop:
        typeof sourceObj.mottoTop === 'string' && sourceObj.mottoTop.trim()
          ? sourceObj.mottoTop.trim()
          : base.mottoTop,
      mottoBottom:
        typeof sourceObj.mottoBottom === 'string' && sourceObj.mottoBottom.trim()
          ? sourceObj.mottoBottom.trim()
          : base.mottoBottom,
      badgeLabel:
        typeof sourceObj.badgeLabel === 'string' ? sourceObj.badgeLabel.trim().slice(0, 48) : '',
      showMatrixBorder: Boolean(sourceObj.showMatrixBorder),
      ...(SPECIAL_MASS_FONT_OPTIONS.some((f) => f.value === sourceObj.bodyFontFamily)
        ? { bodyFontFamily: sourceObj.bodyFontFamily as SpecialMassFontFamily }
        : {}),
      ...(typeof sourceObj.sectionHeadingColor === 'string' &&
      /^#[0-9a-fA-F]{3,6}$/.test(sourceObj.sectionHeadingColor.trim())
        ? { sectionHeadingColor: sourceObj.sectionHeadingColor.trim() }
        : {}),
      ...((['uppercase', 'capitalize', 'none'] as const).includes(
        sourceObj.titleTransform as 'uppercase' | 'capitalize' | 'none',
      )
        ? { titleTransform: sourceObj.titleTransform as 'uppercase' | 'capitalize' | 'none' }
        : {}),
      ...(typeof sourceObj.titleBold === 'boolean' ? { titleBold: sourceObj.titleBold } : {}),
      ...(typeof sourceObj.titleItalic === 'boolean' ? { titleItalic: sourceObj.titleItalic } : {}),
      ...(typeof sourceObj.titleUnderline === 'boolean'
        ? { titleUnderline: sourceObj.titleUnderline }
        : {}),
      ...((['tight', 'normal', 'wide', 'wider'] as const).includes(
        sourceObj.letterSpacing as 'tight' | 'normal' | 'wide' | 'wider',
      )
        ? { letterSpacing: sourceObj.letterSpacing as 'tight' | 'normal' | 'wide' | 'wider' }
        : {}),
      ...((['left', 'center', 'right', 'justify'] as const).includes(
        sourceObj.headerAlign as 'left' | 'center' | 'right' | 'justify',
      )
        ? { headerAlign: sourceObj.headerAlign as 'left' | 'center' | 'right' | 'justify' }
        : {}),
      ...((['left', 'center', 'right', 'justify'] as const).includes(
        sourceObj.notesAlign as 'left' | 'center' | 'right' | 'justify',
      )
        ? { notesAlign: sourceObj.notesAlign as 'left' | 'center' | 'right' | 'justify' }
        : {}),
      ...(SPECIAL_MASS_FONT_OPTIONS.some((f) => f.value === sourceObj.subtitleFontFamily)
        ? { subtitleFontFamily: sourceObj.subtitleFontFamily as SpecialMassFontFamily }
        : {}),
      ...(typeof sourceObj.subtitleBold === 'boolean' ? { subtitleBold: sourceObj.subtitleBold } : {}),
      ...(typeof sourceObj.subtitleItalic === 'boolean' ? { subtitleItalic: sourceObj.subtitleItalic } : {}),
      ...(typeof sourceObj.subtitleUnderline === 'boolean' ? { subtitleUnderline: sourceObj.subtitleUnderline } : {}),
      ...((['left', 'center', 'right', 'justify'] as const).includes(
        sourceObj.subtitleAlign as 'left' | 'center' | 'right' | 'justify',
      )
        ? { subtitleAlign: sourceObj.subtitleAlign as 'left' | 'center' | 'right' | 'justify' }
        : {}),
      ...(SPECIAL_MASS_FONT_OPTIONS.some((f) => f.value === sourceObj.headingsFontFamily)
        ? { headingsFontFamily: sourceObj.headingsFontFamily as SpecialMassFontFamily }
        : {}),
      ...(typeof sourceObj.headingsBold === 'boolean' ? { headingsBold: sourceObj.headingsBold } : {}),
      ...(typeof sourceObj.headingsItalic === 'boolean' ? { headingsItalic: sourceObj.headingsItalic } : {}),
      ...(typeof sourceObj.headingsUnderline === 'boolean' ? { headingsUnderline: sourceObj.headingsUnderline } : {}),
      ...((['left', 'center', 'right', 'justify'] as const).includes(
        sourceObj.headingsAlign as 'left' | 'center' | 'right' | 'justify',
      )
        ? { headingsAlign: sourceObj.headingsAlign as 'left' | 'center' | 'right' | 'justify' }
        : {}),
      ...(SPECIAL_MASS_FONT_OPTIONS.some((f) => f.value === sourceObj.tableFontFamily)
        ? { tableFontFamily: sourceObj.tableFontFamily as SpecialMassFontFamily }
        : {}),
      ...(Number.isFinite(Number(sourceObj.tableSizePx))
        ? { tableSizePx: numOr(sourceObj.tableSizePx, 10, 22, 13) }
        : {}),
      ...(typeof sourceObj.tableBold === 'boolean' ? { tableBold: sourceObj.tableBold } : {}),
      ...(typeof sourceObj.tableItalic === 'boolean' ? { tableItalic: sourceObj.tableItalic } : {}),
      ...(typeof sourceObj.tableUnderline === 'boolean' ? { tableUnderline: sourceObj.tableUnderline } : {}),
      ...((['left', 'center', 'right', 'justify'] as const).includes(
        sourceObj.tableAlign as 'left' | 'center' | 'right' | 'justify',
      )
        ? { tableAlign: sourceObj.tableAlign as 'left' | 'center' | 'right' | 'justify' }
        : {}),
      ...(typeof sourceObj.tableTextColor === 'string' &&
      /^#[0-9a-fA-F]{3,6}$/.test(sourceObj.tableTextColor.trim())
        ? { tableTextColor: sourceObj.tableTextColor.trim() }
        : {}),
      ...(SPECIAL_MASS_FONT_OPTIONS.some((f) => f.value === sourceObj.notesFontFamily)
        ? { notesFontFamily: sourceObj.notesFontFamily as SpecialMassFontFamily }
        : {}),
      ...(Number.isFinite(Number(sourceObj.notesSizePx))
        ? { notesSizePx: numOr(sourceObj.notesSizePx, 10, 22, 13) }
        : {}),
      ...(typeof sourceObj.notesBold === 'boolean' ? { notesBold: sourceObj.notesBold } : {}),
      ...(typeof sourceObj.notesItalic === 'boolean' ? { notesItalic: sourceObj.notesItalic } : {}),
      ...(typeof sourceObj.notesUnderline === 'boolean' ? { notesUnderline: sourceObj.notesUnderline } : {}),
      ...(typeof sourceObj.notesColor === 'string' &&
      /^#[0-9a-fA-F]{3,6}$/.test(sourceObj.notesColor.trim())
        ? { notesColor: sourceObj.notesColor.trim() }
        : {}),
      ...(Number.isFinite(Number(sourceObj.borderRadiusPx))
        ? { borderRadiusPx: numOr(sourceObj.borderRadiusPx, 0, 20, 2) }
        : {}),
      ...((['compact', 'normal', 'wide'] as const).includes(
        sourceObj.paperPaddingScale as 'compact' | 'normal' | 'wide',
      )
        ? { paperPaddingScale: sourceObj.paperPaddingScale as 'compact' | 'normal' | 'wide' }
        : {}),
      ...((['50-50', '42-58', '58-42', '35-65'] as const).includes(
        sourceObj.columnRatio as '50-50' | '42-58' | '58-42' | '35-65',
      )
        ? { columnRatio: sourceObj.columnRatio as '50-50' | '42-58' | '58-42' | '35-65' }
        : {}),
      ...(typeof sourceObj.swapColumns === 'boolean'
        ? { swapColumns: sourceObj.swapColumns }
        : {}),
      ...((['top', 'bottom'] as const).includes(sourceObj.massTablePosition as 'top' | 'bottom')
        ? { massTablePosition: sourceObj.massTablePosition as 'top' | 'bottom' }
        : {}),
      ...(Array.isArray(sourceObj.leftSectionOrder)
        ? {
            leftSectionOrder: sourceObj.leftSectionOrder.filter((x): x is ScheduleLeftSectionKey =>
              DEFAULT_SCHEDULE_LEFT_ORDER.includes(x as ScheduleLeftSectionKey),
            ),
          }
        : {}),
      ...(Array.isArray(sourceObj.specialLeftOrder)
        ? {
            specialLeftOrder: sourceObj.specialLeftOrder.filter((x): x is SpecialLeftSectionKey =>
              DEFAULT_SPECIAL_LEFT_ORDER.includes(x as SpecialLeftSectionKey),
            ),
          }
        : {}),
      ...((['above', 'middle', 'bottom'] as const).includes(
        sourceObj.specialMatrixPosition as 'above' | 'middle' | 'bottom',
      )
        ? { specialMatrixPosition: sourceObj.specialMatrixPosition as 'above' | 'middle' | 'bottom' }
        : {}),
      ...((['top', 'bottom'] as const).includes(sourceObj.notesPosition as 'top' | 'bottom')
        ? { notesPosition: sourceObj.notesPosition as 'top' | 'bottom' }
        : {}),
    };

    const name =
      typeof parsed.name === 'string' && parsed.name.trim()
        ? parsed.name.trim().slice(0, 60)
        : 'Formato importado';
    const description =
      typeof parsed.description === 'string' ? parsed.description.trim() : undefined;

    return { name, description, design };
  } catch {
    return null;
  }
}

export function refineOfflineLiturgicalDesign(params: {
  currentDesign: SpecialMassDesignConfig;
  prompt: string;
  seasonMood: LiturgicalSeasonMood;
}): {
  presetName: string;
  designRationale: string;
  design: SpecialMassDesignConfig;
} {
  const lower = params.prompt.toLowerCase();
  const next: SpecialMassDesignConfig = { ...params.currentDesign };
  const changes: string[] = [];

  // 1. Font family changes
  if (/cinzel|roman/.test(lower)) {
    next.fontFamily = 'Cinzel';
    changes.push('tipografía Cinzel romana');
  } else if (/eb garamond/.test(lower)) {
    next.fontFamily = 'EB Garamond';
    changes.push('tipografía EB Garamond');
  } else if (/baskerville/.test(lower)) {
    next.fontFamily = 'Libre Baskerville';
    changes.push('tipografía Libre Baskerville');
  } else if (/merriweather/.test(lower)) {
    next.fontFamily = 'Merriweather';
    changes.push('tipografía Merriweather');
  } else if (/oswald|condensad/.test(lower)) {
    next.fontFamily = 'Oswald';
    changes.push('tipografía Oswald condensada');
  } else if (/mono|jetbrains/.test(lower)) {
    next.fontFamily = 'JetBrains Mono';
    changes.push('tipografía JetBrains Mono');
  } else if (/cormorant|garamond/.test(lower)) {
    next.fontFamily = 'Cormorant Garamond';
    changes.push('tipografía Cormorant Garamond');
  } else if (/playfair/.test(lower)) {
    next.fontFamily = 'Playfair Display';
    changes.push('tipografía Playfair Display');
  } else if (/lora/.test(lower)) {
    next.fontFamily = 'Lora';
    changes.push('tipografía Lora');
  } else if (/jakarta/.test(lower)) {
    next.fontFamily = 'Plus Jakarta Sans';
    changes.push('tipografía Plus Jakarta Sans');
  } else if (/dm sans|sans|modern/.test(lower)) {
    next.fontFamily = 'DM Sans';
    changes.push('tipografía DM Sans moderna');
  } else if (/goudy|cl[aá]sic|original/.test(lower)) {
    next.fontFamily = 'Sorts Mill Goudy';
    changes.push('tipografía Sorts Mill Goudy');
  }

  // Mix second body font if requested
  if (/cuerpo.*lora|texto.*lora/.test(lower)) {
    next.bodyFontFamily = 'Lora';
    changes.push('fuente de cuerpo Lora');
  } else if (/cuerpo.*sans|texto.*sans/.test(lower)) {
    next.bodyFontFamily = 'DM Sans';
    changes.push('fuente de cuerpo DM Sans');
  }

  // 2. Size adjustments
  if (/t[ií]tulo.*(m[aá]s grande|mayor|sube|aumenta|grande)|bigger title|larger title/.test(lower)) {
    next.titleSizePx = Math.min(38, next.titleSizePx + 3);
    changes.push(`título a ${next.titleSizePx}px`);
  } else if (/t[ií]tulo.*(m[aá]s peque|menor|baja|reduce|chico)|smaller title/.test(lower)) {
    next.titleSizePx = Math.max(20, next.titleSizePx - 3);
    changes.push(`título a ${next.titleSizePx}px`);
  }

  if (/(letra|texto|cuerpo).*(m[aá]s grande|mayor|aumenta)|bigger text|larger text/.test(lower)) {
    next.bodySizePx = Math.min(19, next.bodySizePx + 1);
    next.subtitleSizePx = Math.min(22, next.subtitleSizePx + 1);
    next.headingSizePx = Math.min(24, next.headingSizePx + 1);
    changes.push(`texto a ${next.bodySizePx}px`);
  } else if (/(letra|texto|cuerpo).*(m[aá]s peque|menor|reduce|chica)|smaller text/.test(lower)) {
    next.bodySizePx = Math.max(12, next.bodySizePx - 1);
    next.subtitleSizePx = Math.max(12, next.subtitleSizePx - 1);
    next.headingSizePx = Math.max(15, next.headingSizePx - 1);
    changes.push(`texto a ${next.bodySizePx}px`);
  }

  // 3. Paper background color
  if (/marfil|ivory|pergamino|crema|c[aá]lid/.test(lower)) {
    next.paperBgColor = '#fffdf7';
    next.headerBgColor = '#fef3c7';
    next.tableTintColor = '#fefce8';
    changes.push('papel marfil cálido');
  } else if (/papel blanco|fondo blanco|white paper|limpio/.test(lower)) {
    next.paperBgColor = '#ffffff';
    next.tableTintColor = '#f8fafc';
    changes.push('papel blanco puro');
  }

  // 4. Color theme / accent shifts
  if (/dorado|oro|gold/.test(lower)) {
    next.accentColor = '#b45309';
    next.borderColor = '#d97706';
    if (!/azul|morado|verde|carmes[ií]|rojo/.test(lower)) {
      next.titleColor = '#7c2d12';
    }
    changes.push('acentos dorados');
  }
  if (/azul|blue|marian|celeste/.test(lower)) {
    next.titleColor = '#1e3a8a';
    next.accentColor = '#2563eb';
    next.headerBgColor = '#eff6ff';
    next.tableTintColor = '#eff6ff';
    next.borderColor = '#93c5fd';
    changes.push('paleta azul mariano');
  } else if (/morado|p[uú]rpura|violeta|purple|cuaresma/.test(lower)) {
    next.titleColor = '#581c87';
    next.accentColor = '#7e22ce';
    next.headerBgColor = '#faf5ff';
    next.tableTintColor = '#faf5ff';
    next.borderColor = '#d8b4fe';
    changes.push('paleta púrpura litúrgica');
  } else if (/verde|green|ordinario/.test(lower)) {
    next.titleColor = '#065f46';
    next.accentColor = '#059669';
    next.headerBgColor = '#ecfdf5';
    next.tableTintColor = '#ecfdf5';
    next.borderColor = '#6ee7b7';
    changes.push('paleta verde');
  } else if (/carmes[ií]|rojo|crimson|red|navidad|escarlata/.test(lower)) {
    next.titleColor = '#991b1b';
    next.accentColor = '#b91c1c';
    next.headerBgColor = '#fef2f2';
    next.tableTintColor = '#fff1f2';
    next.borderColor = '#fca5a5';
    changes.push('paleta carmesí');
  } else if (/negro|gris|sobrio|black|monocrom/.test(lower)) {
    next.titleColor = '#0f172a';
    next.accentColor = '#334155';
    next.headerBgColor = '#f8fafc';
    next.tableTintColor = '#f1f5f9';
    next.borderColor = '#cbd5e1';
    changes.push('paleta sobria monocroma');
  }

  // 5. Borders, Header, Flourish, Density, Matrix
  if (/sin marco|quita.*marco|no border|sin borde/.test(lower)) {
    next.borderStyle = 'none';
    changes.push('sin marco exterior');
  } else if (/doble marco|marco doble|double/.test(lower)) {
    next.borderStyle = 'double';
    changes.push('doble marco');
  } else if (/ornat|solemne.*marco|marco.*solemne/.test(lower)) {
    next.borderStyle = 'ornate';
    changes.push('marco solemne');
  } else if (/marco fino|l[ií]nea fina/.test(lower)) {
    next.borderStyle = 'thin';
    changes.push('marco de línea fina');
  }

  if (/banda superior|top band|franja/.test(lower)) {
    next.headerStyle = 'top-band';
    changes.push('cabecera con banda superior');
  } else if (/recuadro.*cabecera|cabecera.*recuadro|banner|cuadro/.test(lower)) {
    next.headerStyle = 'framed-banner';
    changes.push('cabecera enmarcada');
  } else if (/cabecera abierta|cabecera simple|cabecera limpia/.test(lower)) {
    next.headerStyle = 'minimal';
    changes.push('cabecera abierta');
  }

  if (/sin adorno|quita.*adorno|sin cruz/.test(lower)) {
    next.flourishStyle = 'none';
    changes.push('sin adorno divisor');
  } else if (/cruz/.test(lower)) {
    next.flourishStyle = 'classic-cross';
    changes.push('cruz ornamental');
  } else if (/doble filete|doble l[ií]nea/.test(lower)) {
    next.flourishStyle = 'double-rule';
    changes.push('doble filete divisor');
  } else if (/l[ií]nea simple|l[ií]nea limpia/.test(lower)) {
    next.flourishStyle = 'minimal-line';
    changes.push('línea divisoria limpia');
  }

  if (/compact|reduc.*espacio|menos espacio/.test(lower)) {
    next.density = 'compact';
    changes.push('espaciado compacto');
  } else if (/amplio|aire|espacioso|m[aá]s espacio/.test(lower)) {
    next.density = 'airy';
    changes.push('espaciado amplio');
  } else if (/est[aá]ndar/.test(lower)) {
    next.density = 'standard';
    changes.push('espaciado estándar');
  }

  if (/sin bordes.*tabla|oculta.*bordes.*tabla|quita.*tabla/.test(lower)) {
    next.showMatrixBorder = false;
    changes.push('tabla sin bordes marcados');
  } else if (/bordes.*tabla|resalta.*tabla|cuadr[ií]cula/.test(lower)) {
    next.showMatrixBorder = true;
    changes.push('tabla con bordes resaltados');
  }

  if (/sin sello|quita.*sello/.test(lower)) {
    next.badgeLabel = '';
    changes.push('sin sello superior');
  }

  // 6. Positioning & alignment controls
  if (/intercambia.*column|cambia.*column|invierte.*column|swap column/.test(lower)) {
    next.swapColumns = !next.swapColumns;
    changes.push(next.swapColumns ? 'columnas intercambiadas (Der ↔ Izq)' : 'columnas orden estándar');
  }
  if (/misas.*abajo|tabla.*abajo|schedule.*abajo/.test(lower)) {
    next.massTablePosition = 'bottom';
    next.specialMatrixPosition = 'bottom';
    changes.push('tabla movida abajo');
  } else if (/misas.*arriba|tabla.*arriba/.test(lower)) {
    next.massTablePosition = 'top';
    next.specialMatrixPosition = 'above';
    changes.push('tabla movida arriba');
  }
  if (/notas.*arriba/.test(lower)) {
    next.notesPosition = 'top';
    changes.push('notas arriba');
  } else if (/notas.*abajo/.test(lower)) {
    next.notesPosition = 'bottom';
    changes.push('notas abajo');
  }
  if (/t[ií]tulo.*izquierda|alinea.*izquierda/.test(lower)) {
    next.headerAlign = 'left';
    changes.push('cabecera a la izquierda');
  } else if (/t[ií]tulo.*derecha|alinea.*derecha/.test(lower)) {
    next.headerAlign = 'right';
    changes.push('cabecera a la derecha');
  } else if (/t[ií]tulo.*centr|alinea.*centr/.test(lower)) {
    next.headerAlign = 'center';
    changes.push('cabecera centrada');
  }

  // If no specific keyword matched, create a fresh complementary local variation
  if (changes.length === 0) {
    return generateOfflineLiturgicalDesign({
      prompt: params.prompt,
      seasonMood: params.seasonMood,
      variantIndex: Math.floor(Date.now() / 1000) % 12,
    });
  }

  return {
    presetName: 'Diseño ajustado',
    designRationale: `Cambios aplicados localmente: ${changes.join(', ')}.`,
    design: next,
  };
}

const WEEKDAYS_TEMPLATE_EN = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

function matchGroupTokenToId(raw: string): string | null {
  const lower = raw.toLowerCase();
  const numMatch = lower.match(/\bg\s*([123])\b|\bgrupo\s*([123])\b/);
  if (!numMatch) return null;
  const gNum = numMatch[1] ?? numMatch[2];
  if (/novic/.test(lower)) return `g${gNum}-novicios`;
  if (/humanist/.test(lower)) return `g${gNum}-humanistas`;
  return `g${gNum}-humanistas`;
}

export interface ParsedTemplateDaySpec {
  isoDate: string;
  dayNumber: number;
  weekdayLabel: string;
  groupId: string;
  feastLabel?: string;
}

export function parsePastedSpecialMassTemplate(
  rawText: string,
  startYear: number,
  startMonth: number, // 1..12
): {
  days: ParsedTemplateDaySpec[];
  startDate: string;
  endDate: string;
  explicitGroupCount: number;
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return { days: [], startDate: '', endDate: '', explicitGroupCount: 0 };
  }

  interface RawEntry {
    isoExplicit?: string;
    dayNum?: number;
    groupId?: string;
    feastLabel?: string;
  }

  const entries: RawEntry[] = [];

  for (const line of lines) {
    const isoMatch = line.match(/^(\d{4}-\d{2}-\d{2})(?:\s+(.*))?$/);
    if (isoMatch) {
      const rest = (isoMatch[2] ?? '').trim();
      const groupId = matchGroupTokenToId(rest) ?? undefined;
      const feastClean = rest
        .replace(/\b(?:g|grupo)\s*[123]\s*(?:humanistas?|novicios?)?\b/gi, '')
        .replace(/^[-—·,|:\s]+/, '')
        .trim();
      entries.push({
        isoExplicit: isoMatch[1],
        groupId,
        feastLabel: feastClean || undefined,
      });
      continue;
    }

    const dayMatch = line.match(/^(?:[a-zA-Z]{2,9}\s+)?(\d{1,2})(?:\s+(.*))?$/);
    if (dayMatch) {
      const dayNum = Number(dayMatch[1]);
      if (dayNum >= 1 && dayNum <= 31) {
        const rest = (dayMatch[2] ?? '').trim();
        const groupId = matchGroupTokenToId(rest) ?? undefined;
        const feastClean = rest
          .replace(/\b(?:g|grupo)\s*[123]\s*(?:humanistas?|novicios?)?\b/gi, '')
          .replace(/^[-—·,|:\s]+/, '')
          .trim();
        entries.push({
          dayNum,
          groupId,
          feastLabel: feastClean || undefined,
        });
        continue;
      }
    }

    // Group-only line applies to the most recent day entry (e.g. "21\ng1 humanistas")
    const grpOnly = matchGroupTokenToId(line);
    if (grpOnly && entries.length > 0) {
      const last = entries[entries.length - 1];
      last.groupId = grpOnly;
      const feastExtra = line
        .replace(/\b(?:g|grupo)\s*[123]\s*(?:humanistas?|novicios?)?\b/gi, '')
        .replace(/^[-—·,|:\s]+/, '')
        .trim();
      if (feastExtra && !last.feastLabel) {
        last.feastLabel = feastExtra;
      }
    }
  }

  let curYear = startYear;
  let curMonth = startMonth; // 1..12
  let prevDayNum: number | null = null;
  let currentGroupId = 'g1-humanistas';
  let explicitGroupCount = 0;

  const seenIso = new Set<string>();
  const resolved: ParsedTemplateDaySpec[] = [];

  for (const e of entries) {
    if (e.groupId) {
      currentGroupId = e.groupId;
      explicitGroupCount += 1;
    }

    let isoDate = e.isoExplicit;
    if (!isoDate && e.dayNum !== undefined) {
      if (prevDayNum !== null && e.dayNum < prevDayNum) {
        curMonth += 1;
        if (curMonth > 12) {
          curMonth = 1;
          curYear += 1;
        }
      }
      prevDayNum = e.dayNum;
      const mm = String(curMonth).padStart(2, '0');
      const dd = String(e.dayNum).padStart(2, '0');
      isoDate = `${curYear}-${mm}-${dd}`;
    }

    if (!isoDate || seenIso.has(isoDate)) continue;
    const d = new Date(`${isoDate}T00:00:00Z`);
    if (Number.isNaN(d.getTime())) continue;

    seenIso.add(isoDate);
    resolved.push({
      isoDate,
      dayNumber: d.getUTCDate(),
      weekdayLabel: WEEKDAYS_TEMPLATE_EN[d.getUTCDay()] ?? 'Day',
      groupId: currentGroupId,
      ...(e.feastLabel ? { feastLabel: e.feastLabel } : {}),
    });
  }

  resolved.sort((a, b) => a.isoDate.localeCompare(b.isoDate));
  return {
    days: resolved,
    startDate: resolved[0]?.isoDate ?? '',
    endDate: resolved[resolved.length - 1]?.isoDate ?? '',
    explicitGroupCount,
  };
}

