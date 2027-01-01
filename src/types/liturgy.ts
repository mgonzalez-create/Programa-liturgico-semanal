export type BrotherGroup = 'novice' | 'humanist';
export type FormationYear = 'H1' | 'H2';
export type WeekType = 'novices' | 'humanists';

export interface Brother {
  id: string;
  name: string;
  group: BrotherGroup;
  year: FormationYear;
  size: number | null;
  excludeFromAcolyte: boolean;
  canRead?: boolean;
  canReadEs?: boolean;
  canReadEn?: boolean;
  canSing?: boolean;
  preachedEucharisticHour?: boolean;
  active: boolean;
  notes?: string;
}

export type PriestCohortMode = 'novice' | 'humanist' | 'both' | 'currents';
export type AcolytePolicy = 'always' | 'assign' | 'none';

export interface Priest {
  id: string;
  name: string;
  active: boolean;
  needsAcolyte: boolean;
  acolytePolicy?: AcolytePolicy;
  homilyEligible?: boolean;
  defaultChapel?: string;
  ordinaryAcolytes?: string[];
  allowOtherAcolytes?: boolean;
  acolyteCohort?: PriestCohortMode | null;
  notes?: string;
}

export type ServiceCategoryKey =
  | 'massAcolyte'
  | 'altarServer'
  | 'thurifer'
  | 'gifts'
  | 'reader'
  | 'crossBearer'
  | 'eucharisticHour';

export interface ServiceAdjustment {
  id: string;
  brotherName: string;
  category: ServiceCategoryKey;
  delta: number;
  scheduleId?: string;
  priestName?: string;
  replacementBrotherName?: string;
  reason?: string;
  createdAtIso: string;
}

export interface ChapelSlot {
  id: string;
  place: string;
  time: string;
  priest: string;
  isOratory: boolean;
  isMainChapel?: boolean;
  isRcmcChapel?: boolean;
  isNovicesChapel?: boolean;
  isFixedPriest?: boolean;
  needsAcolyte: boolean;
  acolytePolicy?: AcolytePolicy;
}

export type RuleCategory =
  | 'acolyte_exclusion'
  | 'chapel_blank'
  | 'oratory_priest_group'
  | 'default_chapel_group'
  | 'altar_size_match'
  | 'altar_year_mix'
  | 'chapel_pin_brother'
  | 'blank_sections'
  | 'custom_rule';

export interface LiturgicalRule {
  id: string;
  title: string;
  description: string;
  category: RuleCategory;
  enabled: boolean;
  builtIn: boolean;
  targetPlace?: string;
  targetPriest?: string;
  targetBrotherName?: string;
  targetGroup?: BrotherGroup;
  targetYear?: FormationYear;
  targetSize?: number;
  createdAtIso: string;
}

export interface MassAssignmentRow {
  slotId: string;
  place: string;
  time: string;
  priest: string;
  acolyte: string;
}

export interface AltarServersAssignment {
  server1: string;
  server2: string;
  thurifer: string;
}

export type LiturgicalColor = 'violet' | 'rose' | 'white' | 'green' | 'red';

export interface LiturgicalDayInfo {
  dayNameEn: string;
  dayNameEs: string;
  dayNumber: number;
  isoDate: string;
}

export interface HomilyAssignment {
  id: string;
  date: string; // YYYY-MM-DD
  priest: string;
}

export interface CrossBearerEntry {
  id: string;
  date: string; // YYYY-MM-DD or short date label
  brother: string;
}

export type AssignmentTarget =
  | { section: 'acolyte'; slotId: string }
  | { section: 'altarServer'; field: 'server1' | 'server2' | 'thurifer' }
  | { section: 'gifts'; index: 0 | 1 }
  | { section: 'reader'; dayIndex: number }
  | { section: 'crossBearer'; index: 0 | 1 }
  | { section: 'prayersOfTheFaithful'; dayIndex: number }
  | { section: 'eucharisticHour'; index: 0 | 1 };

export interface ExemptionGroup {
  id: string;
  title: string;
  description?: string;
  memberIds: string[];
  builtIn?: boolean;
  defaultActive: boolean;
}

export interface WeeklySchedule {
  id: string;
  startDate: string; // YYYY-MM-DD (Monday)
  endDate: string;   // YYYY-MM-DD (Sunday)
  weekType: WeekType;
  liturgicalWeekEn: string;
  liturgicalWeekEs: string;
  liturgicalSeasonEs: string;
  liturgicalColor: LiturgicalColor;
  dateRangeLabel: string;
  massSchedule: MassAssignmentRow[];
  altarServers: AltarServersAssignment;
  gifts: [string, string];
  homilies?: HomilyAssignment[];
  readers?: string[]; // 0..6 Mon..Sun 1st reader, 7 = Sunday 2nd reader
  crossBearer?: [string, string]; // 2 upcoming Sundays
  extraCrossBearers?: CrossBearerEntry[]; // additional feastday Cross-Bearer rows
  prayersOfTheFaithful?: string[]; // 0..6 Mon..Sun next week 1st reader, 7 = next week Sun 2nd reader
  eucharisticHour?: [string, string];
  readerDayLabels?: Record<number, string>; // custom feastday display labels for week 1 (0..6)
  nextReaderDayLabels?: Record<number, string>; // custom feastday display labels for week 2 (0..6)
  notes: string;
  isHistorical?: boolean;
  ruleOverrides?: Record<string, boolean>;
  customRules?: LiturgicalRule[];
  exemptionGroupOverrides?: Record<string, boolean>;
  designPresetId?: string;
  design?: SpecialMassDesignConfig;
  designHistory?: DesignVersionEntry[];
  sourceLanguage?: 'en' | 'es' | 'pl' | 'pt' | 'fr';
  updatedAtIso: string;
}

export interface RuleViolation {
  id: string;
  severity: 'error' | 'warning';
  section: string;
  message: string;
}

export interface SpecialMassFolder {
  id: string;
  name: string;
  description?: string;
  isBuiltIn?: boolean;
  ruleOverrides?: Record<string, boolean>;
  customRules?: LiturgicalRule[];
  exemptionGroupOverrides?: Record<string, boolean>;
  createdAtIso: string;
}

export interface SpecialMassGroup {
  id: string;
  code: string;
  label: string;
  cohort: BrotherGroup;
  acolytes: [string, string];
}

export interface SpecialMassDay {
  isoDate: string;
  dayNumber: number;
  weekdayLabel: string;
  feastLabel?: string;
  feastSubLabel?: string;
  groupId: string;
  reader1: string;
  reader2?: string;
  gifts: [string, string];
  crossBearer: string;
  thurifer: string;
}

export interface SpecialMassSubTab {
  id: string;
  label: string;
  subtitle?: string;
  dayIsos: string[];
}

export type SpecialMassFontFamily =
  | 'Sorts Mill Goudy'
  | 'Cormorant Garamond'
  | 'EB Garamond'
  | 'Libre Baskerville'
  | 'Playfair Display'
  | 'Cinzel'
  | 'Lora'
  | 'Merriweather'
  | 'Oswald'
  | 'DM Sans'
  | 'Plus Jakarta Sans'
  | 'JetBrains Mono';

export type SpecialMassBorderStyle = 'none' | 'thin' | 'double' | 'ornate';
export type SpecialMassFlourishStyle = 'classic-cross' | 'double-rule' | 'minimal-line' | 'none';
export type SpecialMassHeaderStyle = 'minimal' | 'framed-banner' | 'top-band';
export type SpecialMassDensity = 'compact' | 'standard' | 'airy';
export type ScheduleLeftSectionKey =
  | 'homily'
  | 'altarServers'
  | 'gifts'
  | 'crossBearer'
  | 'eucharisticHour';
export type SpecialLeftSectionKey = 'homily' | 'group' | 'gifts';
export type SheetTextAlign = 'left' | 'center' | 'right' | 'justify';
export type SheetColumnRatio = '50-50' | '42-58' | '58-42' | '35-65';
export type DesignElementTarget = 'title' | 'subtitle' | 'headings' | 'table' | 'notes';

export interface DesignVersionEntry {
  id: string;
  label: string;
  savedAtIso: string;
  design?: SpecialMassDesignConfig;
  designPresetId?: string;
}

export interface SpecialMassDesignConfig {
  fontFamily: SpecialMassFontFamily;
  bodyFontFamily?: SpecialMassFontFamily;
  titleSizePx: number;
  subtitleSizePx: number;
  headingSizePx: number;
  bodySizePx: number;
  titleColor: string;
  subtitleColor: string;
  sectionHeadingColor?: string;
  textColor: string;
  accentColor: string;
  paperBgColor: string;
  headerBgColor: string;
  tableTintColor: string;
  borderStyle: SpecialMassBorderStyle;
  borderColor: string;
  flourishStyle: SpecialMassFlourishStyle;
  headerStyle: SpecialMassHeaderStyle;
  density: SpecialMassDensity;
  mottoTop: string;
  mottoBottom: string;
  badgeLabel?: string;
  showMatrixBorder?: boolean;
  // Extended typography, geometry & free positioning
  titleTransform?: 'uppercase' | 'capitalize' | 'none';
  titleBold?: boolean;
  titleItalic?: boolean;
  titleUnderline?: boolean;
  letterSpacing?: 'tight' | 'normal' | 'wide' | 'wider';
  headerAlign?: SheetTextAlign;
  notesAlign?: SheetTextAlign;
  // Per-element direct editing formatting (Docs / Slides style)
  subtitleFontFamily?: SpecialMassFontFamily;
  subtitleBold?: boolean;
  subtitleItalic?: boolean;
  subtitleUnderline?: boolean;
  subtitleAlign?: SheetTextAlign;
  headingsFontFamily?: SpecialMassFontFamily;
  headingsBold?: boolean;
  headingsItalic?: boolean;
  headingsUnderline?: boolean;
  headingsAlign?: SheetTextAlign;
  tableFontFamily?: SpecialMassFontFamily;
  tableSizePx?: number;
  tableBold?: boolean;
  tableItalic?: boolean;
  tableUnderline?: boolean;
  tableAlign?: SheetTextAlign;
  tableTextColor?: string;
  notesFontFamily?: SpecialMassFontFamily;
  notesSizePx?: number;
  notesBold?: boolean;
  notesItalic?: boolean;
  notesUnderline?: boolean;
  notesColor?: string;
  borderRadiusPx?: number;
  paperPaddingScale?: 'compact' | 'normal' | 'wide';
  columnRatio?: SheetColumnRatio;
  swapColumns?: boolean;
  massTablePosition?: 'top' | 'bottom';
  leftSectionOrder?: ScheduleLeftSectionKey[];
  rightSectionOrder?: Array<'week1' | 'week2'>;
  specialLeftOrder?: SpecialLeftSectionKey[];
  specialMatrixPosition?: 'above' | 'middle' | 'bottom';
  notesPosition?: 'top' | 'bottom';
}

export interface SpecialMassDesignPreset {
  id: string;
  name: string;
  description?: string;
  builtIn?: boolean;
  source?: 'builtin' | 'custom' | 'ai' | 'offline';
  design: SpecialMassDesignConfig;
  createdAtIso: string;
}

export interface SpecialMassSchedule {
  id: string;
  folderId: string;
  title: string;
  subtitle: string;
  startDate: string;
  endDate: string;
  hideOratories: boolean;
  accentColor: 'crimson' | 'indigo' | 'emerald';
  designPresetId?: string;
  design?: SpecialMassDesignConfig;
  designHistory?: DesignVersionEntry[];
  isLocked?: boolean;
  isHistorical?: boolean;
  groups: SpecialMassGroup[];
  days: SpecialMassDay[];
  homilies: HomilyAssignment[];
  notes: string;
  hiddenDayTabIsos?: string[];
  customTabs?: SpecialMassSubTab[];
  ruleOverrides?: Record<string, boolean>;
  customRules?: LiturgicalRule[];
  exemptionGroupOverrides?: Record<string, boolean>;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface SpecialMassViolation {
  id: string;
  severity: 'error' | 'warning';
  dayIso?: string;
  message: string;
}

