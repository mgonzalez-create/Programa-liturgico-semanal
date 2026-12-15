import {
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
];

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
