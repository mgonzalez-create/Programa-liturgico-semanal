import { getLcWeekSummary, LcWeekSummary } from '../data/lcCalendar2027';
import { AppLanguage } from '../i18n/types';
import { LiturgicalColor, LiturgicalDayInfo } from '../types/liturgy';

const MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const MONTHS_LOCALIZED: Record<AppLanguage, string[]> = {
  en: MONTHS_EN,
  es: ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'],
  pl: ['stycznia', 'lutego', 'marca', 'kwietnia', 'maja', 'czerwca', 'lipca', 'sierpnia', 'września', 'października', 'listopada', 'grudnia'],
  pt: ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'],
  fr: ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'],
};

const DAYS_EN = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const DAYS_ES = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];

const DAYS_LOCALIZED: Record<AppLanguage, string[]> = {
  en: DAYS_EN,
  es: DAYS_ES,
  pl: ['Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota', 'Niedziela'],
  pt: ['Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado', 'Domingo'],
  fr: ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'],
};

const SCHEDULE_PREFIX_LOCALIZED: Record<AppLanguage, string> = {
  en: 'Liturgy Schedule',
  es: 'Horario de Liturgia',
  pl: 'Plan Liturgii',
  pt: 'Horário de Liturgia',
  fr: 'Horaire de Liturgie',
};

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI', 'XXII', 'XXIII', 'XXIV', 'XXV', 'XXVI', 'XXVII', 'XXVIII', 'XXIX', 'XXX', 'XXXI', 'XXXII', 'XXXIII', 'XXXIV'];

function toRoman(n: number): string {
  return ROMAN[n - 1] ?? String(n);
}

export function getWeekdayNameLocalized(dayIndexMon0: number, lang: AppLanguage): string {
  return DAYS_LOCALIZED[lang]?.[dayIndexMon0] ?? DAYS_EN[dayIndexMon0] ?? '';
}

export function translateWeekdayLabel(label: string, lang: AppLanguage): string {
  const clean = label.trim();
  const lower = clean.toLowerCase();
  const idx =
    lower.startsWith('mon') || lower.startsWith('lun') || lower.startsWith('pon') || lower.startsWith('seg') ? 0
    : lower.startsWith('tue') || lower.startsWith('mar') || lower.startsWith('wto') || lower.startsWith('ter') ? 1
    : lower.startsWith('wed') || lower.startsWith('mié') || lower.startsWith('mie') || lower.startsWith('śro') || lower.startsWith('sro') || lower.startsWith('qua') || lower.startsWith('mer') ? 2
    : lower.startsWith('thu') || lower.startsWith('jue') || lower.startsWith('czw') || lower.startsWith('qui') || lower.startsWith('jeu') ? 3
    : lower.startsWith('fri') || lower.startsWith('vie') || lower.startsWith('pią') || lower.startsWith('pia') || lower.startsWith('sex') || lower.startsWith('ven') ? 4
    : lower.startsWith('sat') || lower.startsWith('sáb') || lower.startsWith('sab') || lower.startsWith('sob') || lower.startsWith('sam') ? 5
    : lower.startsWith('sun') || lower.startsWith('dom') || lower.startsWith('nie') || lower.startsWith('dim') ? 6
    : -1;
  return idx >= 0 ? getWeekdayNameLocalized(idx, lang) : clean;
}

export function parseIsoDate(iso: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec((iso ?? '').trim());
  if (!match) {
    return new Date(Date.UTC(2026, 11, 14));
  }
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  if (!Number.isFinite(y) || !Number.isFinite(m) || !Number.isFinite(d) || m < 1 || m > 12 || d < 1 || d > 31) {
    return new Date(Date.UTC(2026, 11, 14));
  }
  return new Date(Date.UTC(y, m - 1, d));
}

export function formatIsoDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(date: Date, days: number): Date {
  const copy = new Date(date.getTime());
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

export function getMondayOfWeek(date: Date): Date {
  const day = date.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(date, diff);
}

function getOrdinal(day: number): string {
  if (day > 3 && day < 21) return `${day}th`;
  switch (day % 10) {
    case 1: return `${day}st`;
    case 2: return `${day}nd`;
    case 3: return `${day}rd`;
    default: return `${day}th`;
  }
}

export function formatShortDateLocalized(date: Date, lang: AppLanguage): string {
  const day = date.getUTCDate();
  const m = date.getUTCMonth();
  const monthName = MONTHS_LOCALIZED[lang]?.[m] ?? MONTHS_EN[m];
  if (lang === 'en') return `${MONTHS_EN[m]} ${getOrdinal(day)}`;
  if (lang === 'es' || lang === 'pt') return `${day} de ${monthName}`;
  if (lang === 'fr') return `${day === 1 ? '1er' : day} ${monthName}`;
  return `${day} ${monthName}`;
}

export function formatDateRangeLabel(mondayIso: string, lang: AppLanguage = 'en'): string {
  const mon = parseIsoDate(mondayIso);
  const sun = addDays(mon, 6);
  const y1 = mon.getUTCFullYear();
  const y2 = sun.getUTCFullYear();
  const prefix = SCHEDULE_PREFIX_LOCALIZED[lang] ?? SCHEDULE_PREFIX_LOCALIZED.en;
  const s1 = formatShortDateLocalized(mon, lang);
  const s2 = formatShortDateLocalized(sun, lang);

  if (y1 !== y2) {
    return `${prefix}  • ${s1}, ${y1} - ${s2}, ${y2}`;
  }
  return `${prefix}  • ${s1} - ${s2}, ${y2}`;
}

export function formatShortDateEn(date: Date): string {
  return `${MONTHS_EN[date.getUTCMonth()]} ${getOrdinal(date.getUTCDate())}`;
}

export function formatHomilyDateLabel(isoOrLabel: string, lang: AppLanguage = 'en'): string {
  const clean = isoOrLabel.trim();
  if (!clean) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return formatShortDateLocalized(parseIsoDate(clean), lang);
  }
  return clean;
}

export function formatLiturgicalWeekHeadingLocalized(englishHeading: string, lang: AppLanguage): string {
  const raw = englishHeading.trim();
  if (!raw || lang === 'en') return raw;
  const up = raw.toUpperCase();
  const m = /^WEEK ([IVXLCDM]+) OF (ADVENT|LENT|EASTER|ORDINARY TIME)(.*)$/.exec(up);
  if (m) {
    const num = m[1];
    const season = m[2];
    const tail = m[3]
      .replace(/ASH WEDNESDAY/g, { es: 'MIÉRCOLES DE CENIZA', pl: 'ŚRODA POPIELCOWA', pt: 'QUARTA-FEIRA DE CINZAS', fr: 'MERCREDI DES CENDRES', en: 'ASH WEDNESDAY' }[lang])
      .replace(/TRINITY SUNDAY/g, { es: 'SANTÍSIMA TRINIDAD', pl: 'NAJŚWIĘTSZEJ TRÓJCY', pt: 'SANTÍSSIMA TRINDADE', fr: 'SAINTE TRINITÉ', en: 'TRINITY SUNDAY' }[lang])
      .replace(/CHRIST THE KING/g, { es: 'CRISTO REY', pl: 'CHRYSTUSA KRÓLA', pt: 'CRISTO REI', fr: 'CHRIST ROI', en: 'CHRIST THE KING' }[lang]);
    if (season === 'ADVENT') {
      return `${{ es: `SEMANA ${num} DE ADVIENTO`, pl: `${num} TYDZIEŃ ADWENTU`, pt: `${num} SEMANA DO ADVENTO`, fr: `${num}E SEMAINE DE L'AVENT`, en: raw }[lang]}${tail}`;
    }
    if (season === 'LENT') {
      return `${{ es: `SEMANA ${num} DE CUARESMA`, pl: `${num} TYDZIEŃ WIELKIEGO POSTU`, pt: `${num} SEMANA DA QUARESMA`, fr: `${num}E SEMAINE DE CARÊME`, en: raw }[lang]}${tail}`;
    }
    if (season === 'EASTER') {
      return `${{ es: `SEMANA ${num} DE PASCUA`, pl: `${num} TYDZIEŃ WIELKANOCNY`, pt: `${num} SEMANA DA PÁSCOA`, fr: `${num}E SEMAINE DE PÂQUES`, en: raw }[lang]}${tail}`;
    }
    return `${{ es: `SEMANA ${num} DEL TIEMPO ORDINARIO`, pl: `${num} TYDZIEŃ OKRESU ZWYKŁEGO`, pt: `${num} SEMANA DO TEMPO COMUM`, fr: `${num}E SEMAINE DU TEMPS ORDINAIRE`, en: raw }[lang]}${tail}`;
  }
  const exactMap: Record<string, Record<AppLanguage, string>> = {
    'CHRISTMAS SEASON': { en: 'CHRISTMAS SEASON', es: 'TIEMPO DE NAVIDAD', pl: 'OKRES BOŻEGO NARODZENIA', pt: 'TEMPO DO NATAL', fr: 'TEMPS DE NOËL' },
    'OCTAVE OF CHRISTMAS': { en: 'OCTAVE OF CHRISTMAS', es: 'OCTAVA DE NAVIDAD', pl: 'OKTAWA BOŻEGO NARODZENIA', pt: 'OITAVA DO NATAL', fr: 'OCTAVE DE NOËL' },
    'ASH WEDNESDAY WEEK': { en: 'ASH WEDNESDAY WEEK', es: 'SEMANA DE MIÉRCOLES DE CENIZA', pl: 'TYDZIEŃ PO ŚRODZIE POPIELCOWEJ', pt: 'SEMANA DE QUARTA-FEIRA DE CINZAS', fr: 'SEMAINE DES CENDRES' },
    'HOLY WEEK': { en: 'HOLY WEEK', es: 'SEMANA SANTA', pl: 'WIELKI TYDZIEŃ', pt: 'SEMANA SANTA', fr: 'SEMAINE SAINTE' },
    'OCTAVE OF EASTER': { en: 'OCTAVE OF EASTER', es: 'OCTAVA DE PASCUA', pl: 'OKTAWA WIELKANOCNA', pt: 'OITAVA DA PÁSCOA', fr: 'OCTAVE DE PÂQUES' },
    'WEEK OF ORDINARY TIME': { en: 'WEEK OF ORDINARY TIME', es: 'SEMANA DEL TIEMPO ORDINARIO', pl: 'TYDZIEŃ OKRESU ZWYKŁEGO', pt: 'SEMANA DO TEMPO COMUM', fr: 'SEMAINE DU TEMPS ORDINAIRE' },
  };
  return exactMap[up]?.[lang] ?? raw;
}

/** Anonymous Gregorian Easter Sunday algorithm (UTC) */
function computeEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=March, 4=April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

/** First Sunday of Advent = Sunday nearest to Nov 30 (4 Sundays before Dec 25) */
function computeFirstSundayOfAdvent(year: number): Date {
  const christmas = new Date(Date.UTC(year, 11, 25));
  const dow = christmas.getUTCDay(); // 0=Sun..6=Sat
  const fourthAdvent = dow === 0 ? addDays(christmas, -7) : addDays(christmas, -dow);
  return addDays(fourthAdvent, -21);
}

/** USCCB Epiphany = Sunday between Jan 2 and Jan 8 */
function computeEpiphanyUSCCB(year: number): Date {
  for (let d = 2; d <= 8; d++) {
    const candidate = new Date(Date.UTC(year, 0, d));
    if (candidate.getUTCDay() === 0) return candidate;
  }
  return new Date(Date.UTC(year, 0, 6));
}

/** USCCB Baptism of the Lord = Sunday after Epiphany (or Monday if Epiphany is Jan 7 or 8) */
function computeBaptismOfTheLord(year: number): Date {
  const epiphany = computeEpiphanyUSCCB(year);
  if (epiphany.getUTCDate() >= 7) {
    return addDays(epiphany, 1);
  }
  return addDays(epiphany, 7);
}

export interface LiturgicalWeekInfo {
  liturgicalWeekEn: string;
  liturgicalWeekEs: string;
  liturgicalSeasonEs: string;
  liturgicalColor: LiturgicalColor;
  dateRangeLabel: string;
  currentWeekDays: LiturgicalDayInfo[];
  nextWeekDays: LiturgicalDayInfo[];
  upcomingSundays: string[];
  upcomingThursdays: string[];
  lcWeek: LcWeekSummary;
}

export function getLiturgicalWeekInfo(mondayIso: string): LiturgicalWeekInfo {
  const mon = getMondayOfWeek(parseIsoDate(mondayIso));
  const sun = addDays(mon, 6);
  const year = mon.getUTCFullYear();
  const resolvedMonIso = formatIsoDate(mon);
  const lcWeek = getLcWeekSummary(resolvedMonIso);

  const currentWeekDays: LiturgicalDayInfo[] = Array.from({ length: 7 }, (_, idx) => {
    const d = addDays(mon, idx);
    return {
      dayNameEn: DAYS_EN[idx],
      dayNameEs: DAYS_ES[idx],
      dayNumber: d.getUTCDate(),
      isoDate: formatIsoDate(d),
    };
  });

  const nextWeekDays: LiturgicalDayInfo[] = Array.from({ length: 7 }, (_, idx) => {
    const d = addDays(mon, idx + 7);
    return {
      dayNameEn: DAYS_EN[idx],
      dayNameEs: DAYS_ES[idx],
      dayNumber: d.getUTCDate(),
      isoDate: formatIsoDate(d),
    };
  });

  const upcomingSundays = [
    formatShortDateEn(sun),
    formatShortDateEn(addDays(sun, 7)),
  ];
  const thursday = addDays(mon, 3);
  const upcomingThursdays = [
    formatShortDateEn(thursday),
    formatShortDateEn(addDays(thursday, 7)),
  ];

  // Determine USCCB (Connecticut) Liturgical Week based on the Monday-Sunday span
  // In this template, Monday belongs to the Sunday just past (yesterday)
  const prevSunday = addDays(mon, -1);
  const easter = computeEasterSunday(year);
  const ashWednesday = addDays(easter, -46);
  const firstLentSunday = addDays(ashWednesday, 4);
  const pentecost = addDays(easter, 49);
  const advent1ThisYear = computeFirstSundayOfAdvent(year);
  const advent1PrevYear = computeFirstSundayOfAdvent(year - 1);
  const christmasThisYear = new Date(Date.UTC(year, 11, 25));
  const baptism = computeBaptismOfTheLord(year);

  const tMon = mon.getTime();
  const tSun = sun.getTime();

  let liturgicalWeekEn = 'WEEK OF ORDINARY TIME';
  let liturgicalWeekEs = 'Tiempo Ordinario';
  let liturgicalSeasonEs = 'Tiempo Ordinario';
  let liturgicalColor: LiturgicalColor = 'green';

  const weeksBetween = (a: Date, b: Date) => Math.floor((a.getTime() - b.getTime()) / (7 * 86400000));

  // Check Christmas -> Baptism (Jan)
  if (mon.getUTCMonth() === 0 && tMon <= baptism.getTime()) {
    liturgicalWeekEn = 'CHRISTMAS SEASON';
    liturgicalWeekEs = 'Tiempo de Navidad';
    liturgicalSeasonEs = 'Navidad';
    liturgicalColor = 'white';
  } else if (tMon >= christmasThisYear.getTime() || (mon.getUTCMonth() === 11 && sun.getUTCDate() >= 25)) {
    // Week containing Christmas (Dec 25) or Octave of Christmas
    if (mon.getUTCDate() < 25) {
      const adventWeek = weeksBetween(prevSunday, advent1ThisYear) + 1;
      liturgicalWeekEn = `WEEK ${toRoman(Math.min(4, Math.max(1, adventWeek)))} OF ADVENT`;
      liturgicalWeekEs = `${toRoman(Math.min(4, Math.max(1, adventWeek)))} Semana de Adviento`;
      liturgicalSeasonEs = 'Adviento';
      liturgicalColor = adventWeek === 3 ? 'rose' : 'violet';
    } else {
      liturgicalWeekEn = 'OCTAVE OF CHRISTMAS';
      liturgicalWeekEs = 'Octava de Navidad';
      liturgicalSeasonEs = 'Navidad';
      liturgicalColor = 'white';
    }
  } else if (tMon >= advent1ThisYear.getTime() || (mon.getUTCMonth() === 10 && prevSunday.getTime() >= advent1ThisYear.getTime())) {
    const adventWeek = weeksBetween(prevSunday, advent1ThisYear) + 1;
    const clamped = Math.min(4, Math.max(1, adventWeek));
    liturgicalWeekEn = `WEEK ${toRoman(clamped)} OF ADVENT`;
    liturgicalWeekEs = `${toRoman(clamped)} Semana de Adviento`;
    liturgicalSeasonEs = 'Adviento';
    liturgicalColor = clamped === 3 ? 'rose' : 'violet';
  } else if (mon.getUTCMonth() === 0 && tMon > baptism.getTime()) {
    // Ordinary Time I starts Monday after Baptism of the Lord
    const firstOrdMonday = baptism.getUTCDay() === 1 ? baptism : addDays(baptism, 1);
    const ordWeek = Math.max(1, weeksBetween(mon, firstOrdMonday) + 1);
    liturgicalWeekEn = `WEEK ${toRoman(ordWeek)} OF ORDINARY TIME`;
    liturgicalWeekEs = `${toRoman(ordWeek)} Semana del Tiempo Ordinario`;
    liturgicalSeasonEs = 'Tiempo Ordinario';
    liturgicalColor = 'green';
  } else if (tMon < ashWednesday.getTime() && tSun >= ashWednesday.getTime()) {
    // Week of Ash Wednesday
    const firstOrdMonday = baptism.getUTCDay() === 1 ? baptism : addDays(baptism, 1);
    const ordWeek = Math.max(1, weeksBetween(mon, firstOrdMonday) + 1);
    liturgicalWeekEn = `WEEK ${toRoman(ordWeek)} OF ORDINARY TIME · ASH WEDNESDAY`;
    liturgicalWeekEs = `${toRoman(ordWeek)} Semana del T. Ordinario · Miércoles de Ceniza`;
    liturgicalSeasonEs = 'Cuaresma';
    liturgicalColor = 'violet';
  } else if (tMon < ashWednesday.getTime()) {
    const firstOrdMonday = baptism.getUTCDay() === 1 ? baptism : addDays(baptism, 1);
    const ordWeek = Math.max(1, weeksBetween(mon, firstOrdMonday) + 1);
    liturgicalWeekEn = `WEEK ${toRoman(ordWeek)} OF ORDINARY TIME`;
    liturgicalWeekEs = `${toRoman(ordWeek)} Semana del Tiempo Ordinario`;
    liturgicalSeasonEs = 'Tiempo Ordinario';
    liturgicalColor = 'green';
  } else if (tMon < firstLentSunday.getTime()) {
    liturgicalWeekEn = 'ASH WEDNESDAY WEEK';
    liturgicalWeekEs = 'Semana posterior a Miércoles de Ceniza';
    liturgicalSeasonEs = 'Cuaresma';
    liturgicalColor = 'violet';
  } else if (tMon < addDays(easter, -7).getTime()) {
    const lentWeek = Math.min(5, Math.max(1, weeksBetween(prevSunday, firstLentSunday) + 1));
    liturgicalWeekEn = `WEEK ${toRoman(lentWeek)} OF LENT`;
    liturgicalWeekEs = `${toRoman(lentWeek)} Semana de Cuaresma`;
    liturgicalSeasonEs = 'Cuaresma';
    liturgicalColor = lentWeek === 4 ? 'rose' : 'violet';
  } else if (tMon < easter.getTime()) {
    liturgicalWeekEn = 'HOLY WEEK';
    liturgicalWeekEs = 'Semana Santa';
    liturgicalSeasonEs = 'Semana Santa';
    liturgicalColor = 'red';
  } else if (tMon < addDays(easter, 7).getTime()) {
    liturgicalWeekEn = 'OCTAVE OF EASTER';
    liturgicalWeekEs = 'Octava de Pascua';
    liturgicalSeasonEs = 'Pascua';
    liturgicalColor = 'white';
  } else if (tMon < pentecost.getTime()) {
    const easterWeek = Math.min(7, Math.max(2, weeksBetween(prevSunday, easter) + 1));
    liturgicalWeekEn = `WEEK ${toRoman(easterWeek)} OF EASTER`;
    liturgicalWeekEs = `${toRoman(easterWeek)} Semana de Pascua`;
    liturgicalSeasonEs = 'Pascua';
    liturgicalColor = 'white';
  } else {
    // Ordinary Time after Pentecost: Week 34 Sunday is Christ the King (Sunday before Advent 1)
    const christTheKing = addDays(advent1ThisYear, -7);
    const weeksUntilCtk = weeksBetween(christTheKing, prevSunday);
    const ordWeek = Math.min(34, Math.max(7, 34 - weeksUntilCtk));
    if (prevSunday.getTime() === pentecost.getTime()) {
      liturgicalWeekEn = `WEEK ${toRoman(ordWeek)} OF ORDINARY TIME · TRINITY SUNDAY`;
      liturgicalWeekEs = `${toRoman(ordWeek)} Semana del T. Ordinario`;
    } else if (ordWeek === 34) {
      liturgicalWeekEn = `WEEK XXXIV OF ORDINARY TIME · CHRIST THE KING`;
      liturgicalWeekEs = `XXXIV Semana del T. Ordinario`;
    } else {
      liturgicalWeekEn = `WEEK ${toRoman(ordWeek)} OF ORDINARY TIME`;
      liturgicalWeekEs = `${toRoman(ordWeek)} Semana del Tiempo Ordinario`;
    }
    liturgicalSeasonEs = 'Tiempo Ordinario';
    liturgicalColor = 'green';
  }

  // Silence unused variable warning if any
  void advent1PrevYear;

  return {
    liturgicalWeekEn,
    liturgicalWeekEs,
    liturgicalSeasonEs,
    liturgicalColor,
    dateRangeLabel: formatDateRangeLabel(resolvedMonIso),
    currentWeekDays,
    nextWeekDays,
    upcomingSundays,
    upcomingThursdays,
    lcWeek,
  };
}
