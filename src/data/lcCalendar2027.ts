import { LiturgicalColor } from '../types/liturgy';

export type LcDayRank =
  | 'solemnity'
  | 'lc_solemnity'
  | 'feast'
  | 'memorial'
  | 'triduum'
  | 'sunday'
  | 'weekday';

export interface LcCalendarDay {
  dateIso: string; // YYYY-MM-DD
  dayOfWeekEn: string;
  title: string;
  rank: LcDayRank;
  color: LiturgicalColor;
  isFeastday?: boolean;
  feastScope?: 'LC' | 'NA' | 'US' | 'LC/NA';
  cmLatin?: boolean;
  cmLatinOptional?: boolean;
  cmSolemnMass?: boolean;
  threeReadingsOrSequence?: boolean;
  devotionalRenewalOfVows?: boolean;
  consecrationAndAnthem?: boolean;
  plenaryIndulgence?: boolean;
  noAbstinence?: boolean;
  fastAndAbstinence?: boolean;
  litanyOfSacredHeart?: boolean;
  sacredHeartFirstFriday?: boolean;
  flowersOrganNote?: string;
  middayHymn?: string;
  deceasedLc?: string[];
  notes?: string[];
}

export interface LcSeasonDirectiveBlock {
  title: string;
  items: string[];
}

export interface LcCalendarMonth {
  yearMonth: string; // YYYY-MM
  year: number;
  month: number; // 1..12
  monthNameEs: string;
  monthNameEn: string;
  liturgicalCycleNote: string;
  directives: LcSeasonDirectiveBlock[];
  days: LcCalendarDay[];
}

const baseUrl =
  typeof import.meta !== 'undefined' &&
  (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL
    ? (import.meta as { env?: { BASE_URL?: string } }).env!.BASE_URL!
    : '/';

export const LC_CALENDAR_PDF_PATH = `${baseUrl}assets/aistudio/litcal_2027_NA_60df137d.pdf`;

export const LC_CALENDAR_MONTHS: LcCalendarMonth[] = [
  {
    yearMonth: '2026-12',
    year: 2026,
    month: 12,
    monthNameEs: 'Diciembre 2026',
    monthNameEn: 'December 2026',
    liturgicalCycleNote:
      'The Year of Grace 2027 · Domingos Año B (Marcos) · Ferias Ciclo I (Leccionario II)',
    directives: [
      {
        title: 'Adviento',
        items: [
          'Ferias: Misas por diversas necesidades y votivas solo hasta el 16 de dic., solo con el pueblo y por necesidad pastoral.',
          'Decoración floral moderada en el altar (GIRM 305).',
          'CM: Segundo acto penitencial («Have mercy on us…»). LC Domingos: Plegaria Eucarística I o III; Ferias: II.',
          'Himno del mediodía sábados y fiestas BVM: Ave Maris Stella. Completa hasta Navidad: Alma Redemptoris Mater.',
          'Comidas: Antífona propia hasta el 16 de dic. (y desde el 17 al 24 dic. antífona propia de la novena).',
        ],
      },
      {
        title: 'Tiempo de Navidad (desde 24 dic. noche)',
        items: [
          'Imagen del Niño Jesús en el presbiterio, no cerca del altar (Built of Living Stones, USCCB).',
          'Decoración floral moderada en el altar (GIRM 305). Comidas: Antífona propia hasta Epifanía.',
          'Completa hasta Tiempo Ordinario: Alma Redemptoris Mater.',
        ],
      },
    ],
    days: [
      {
        dateIso: '2026-12-01',
        dayOfWeekEn: 'Tue',
        title: 'Weekday 1 of Advent',
        rank: 'weekday',
        color: 'violet',
        deceasedLc: ['†Fr. Gregorio López García LC 2014'],
      },
      { dateIso: '2026-12-02', dayOfWeekEn: 'Wed', title: 'Weekday 1 of Advent', rank: 'weekday', color: 'violet' },
      {
        dateIso: '2026-12-03',
        dayOfWeekEn: 'Thu',
        title: 'Saint Francis Xavier, Priest',
        rank: 'memorial',
        color: 'white',
        litanyOfSacredHeart: true,
        notes: ['Letanías del Sagrado Corazón de Jesús.'],
      },
      {
        dateIso: '2026-12-04',
        dayOfWeekEn: 'Fri',
        title: 'Weekday 1 of Advent · CM: The Most Sacred Heart of Jesus',
        rank: 'weekday',
        color: 'violet',
        sacredHeartFirstFriday: true,
        notes: ['Intención: Aumento, preservación y progreso del espíritu LC y RC. Votiva 8 u oraciones de Solemnidad.'],
      },
      {
        dateIso: '2026-12-05',
        dayOfWeekEn: 'Sat',
        title: 'Weekday 1 of Advent',
        rank: 'weekday',
        color: 'violet',
        middayHymn: 'Ave Maris Stella',
        deceasedLc: ['†Fr. Jorge de Jesús Herrera LC 2021'],
      },
      { dateIso: '2026-12-06', dayOfWeekEn: 'Sun', title: 'SUNDAY 2 OF ADVENT (Year B)', rank: 'sunday', color: 'violet' },
      {
        dateIso: '2026-12-07',
        dayOfWeekEn: 'Mon',
        title: 'Saint Ambrose, Bishop and Doctor of the Church',
        rank: 'memorial',
        color: 'white',
        notes: ['Rezar la Novena antes de Vísperas.', 'Primeras Vísperas Solemnes en comunidad (Inmaculada).'],
      },
      {
        dateIso: '2026-12-08',
        dayOfWeekEn: 'Tue',
        title: 'THE IMMACULATE CONCEPTION OF THE BLESSED VIRGIN MARY',
        rank: 'solemnity',
        color: 'white',
        isFeastday: true,
        feastScope: 'US',
        cmLatin: true,
        plenaryIndulgence: true,
        middayHymn: 'Ave Maris Stella',
        notes: [
          'Fiesta Patronal de EE. UU. (US Patronal Feastday).',
          'CM: Misa en Latín.',
          'Rosario Comunitario · Indulgencia Plenaria.',
          'Fundación de las Consagradas del Regnum Christi (1969).',
        ],
      },
      {
        dateIso: '2026-12-09',
        dayOfWeekEn: 'Wed',
        title: 'LC: Saint Juan Diego Cuauhtlatoatzin',
        rank: 'memorial',
        color: 'white',
        feastScope: 'LC',
      },
      {
        dateIso: '2026-12-10',
        dayOfWeekEn: 'Thu',
        title: 'LC: Our Lady of Loreto',
        rank: 'memorial',
        color: 'white',
        feastScope: 'LC',
        middayHymn: 'Ave Maris Stella',
        notes: ['Común II de la BVM (en Adviento). Lecturas de feria de Adviento (GIRM 358).'],
      },
      {
        dateIso: '2026-12-11',
        dayOfWeekEn: 'Fri',
        title: 'Weekday 2 of Advent',
        rank: 'weekday',
        color: 'violet',
        deceasedLc: ['†Fr. Héctor Guerra Ibarra LC 2015'],
      },
      {
        dateIso: '2026-12-12',
        dayOfWeekEn: 'Sat',
        title: 'OUR LADY OF GUADALUPE',
        rank: 'feast',
        color: 'white',
        isFeastday: true,
        feastScope: 'NA',
        plenaryIndulgence: true,
        middayHymn: 'Ave Maris Stella',
        notes: ['FEASTDAY · Posibles lecturas alternativas.', 'Rosario Comunitario · Indulgencia Plenaria.'],
      },
      {
        dateIso: '2026-12-13',
        dayOfWeekEn: 'Sun',
        title: 'SUNDAY 3 OF ADVENT (Year B) · Gaudete',
        rank: 'sunday',
        color: 'rose',
        notes: ['Ornamentos morados o rosa.'],
      },
      { dateIso: '2026-12-14', dayOfWeekEn: 'Mon', title: 'Weekday 3 of Advent', rank: 'weekday', color: 'violet' },
      { dateIso: '2026-12-15', dayOfWeekEn: 'Tue', title: 'Weekday 3 of Advent', rank: 'weekday', color: 'violet' },
      {
        dateIso: '2026-12-16',
        dayOfWeekEn: 'Wed',
        title: 'Weekday 3 of Advent · Begin the Novena of Christmas',
        rank: 'weekday',
        color: 'violet',
        notes: ['Inicia la Novena de Navidad.', 'Ofertorio CM diario: versos de Rorate Caeli.'],
      },
      {
        dateIso: '2026-12-17',
        dayOfWeekEn: 'Thu',
        title: 'December 17 (O Antiphons)',
        rank: 'weekday',
        color: 'violet',
        notes: ['Novena de Navidad (Rorate Caeli en ofertorio). Antífona propia en comidas hasta Nochebuena.'],
      },
      { dateIso: '2026-12-18', dayOfWeekEn: 'Fri', title: 'December 18 (Novena of Christmas)', rank: 'weekday', color: 'violet' },
      { dateIso: '2026-12-19', dayOfWeekEn: 'Sat', title: 'December 19 (Novena of Christmas)', rank: 'weekday', color: 'violet', middayHymn: 'Ave Maris Stella' },
      { dateIso: '2026-12-20', dayOfWeekEn: 'Sun', title: 'SUNDAY 4 OF ADVENT (Year B)', rank: 'sunday', color: 'violet' },
      { dateIso: '2026-12-21', dayOfWeekEn: 'Mon', title: 'December 21 (Novena of Christmas)', rank: 'weekday', color: 'violet' },
      { dateIso: '2026-12-22', dayOfWeekEn: 'Tue', title: 'December 22 (Novena of Christmas)', rank: 'weekday', color: 'violet' },
      { dateIso: '2026-12-23', dayOfWeekEn: 'Wed', title: 'December 23 (Novena of Christmas)', rank: 'weekday', color: 'violet' },
      {
        dateIso: '2026-12-24',
        dayOfWeekEn: 'Thu',
        title: 'December 24 · Christmas Eve (Mass during the Night)',
        rank: 'solemnity',
        color: 'white',
        notes: [
          'Rezar la Novena antes de Vísperas · Primeras Vísperas Solemnes en comunidad.',
          'Misa de Medianoche: todos se arrodillan en «and by the… was incarnate». Adoración del Niño Jesús.',
        ],
      },
      {
        dateIso: '2026-12-25',
        dayOfWeekEn: 'Fri',
        title: 'THE NATIVITY OF THE LORD · CHRISTMAS',
        rank: 'solemnity',
        color: 'white',
        isFeastday: true,
        cmLatin: true,
        plenaryIndulgence: true,
        noAbstinence: true,
        middayHymn: 'Christe Redemptor Omnium',
        notes: [
          'CM (Misa del Día): En Latín. Todos se arrodillan en «Et incarnatus est».',
          '3 Misas no consecutivas (Noche, Aurora, Día). Abstinencia no obligatoria (CN 8).',
          'Rosario Comunitario (Misterios Gozosos) · Indulgencia Plenaria · Adoración del Niño Jesús.',
        ],
      },
      { dateIso: '2026-12-26', dayOfWeekEn: 'Sat', title: 'Saint Stephen, The First Martyr', rank: 'feast', color: 'red' },
      {
        dateIso: '2026-12-27',
        dayOfWeekEn: 'Sun',
        title: 'THE HOLY FAMILY (Year B) · St. John (Patron of LC)',
        rank: 'feast',
        color: 'white',
        isFeastday: true,
        feastScope: 'LC',
        middayHymn: 'Cohors Beata Seraphim',
        deceasedLc: ['†Fr. José de Jesús Rodríguez Carmona LC 2009'],
        notes: [
          'Sagrada Familia: 2 juegos de lecturas posibles (ABC o B).',
          'San Juan Apóstol y Evangelista (Patrono de la LC; no se celebra litúrgicamente, sí FEASTDAY e himno de mediodía Cohors Beata Seraphim).',
        ],
      },
      { dateIso: '2026-12-28', dayOfWeekEn: 'Mon', title: 'The Holy Innocents, Martyrs', rank: 'feast', color: 'red' },
      { dateIso: '2026-12-29', dayOfWeekEn: 'Tue', title: 'Octave of the Nativity', rank: 'weekday', color: 'white' },
      {
        dateIso: '2026-12-30',
        dayOfWeekEn: 'Wed',
        title: 'Octave of the Nativity',
        rank: 'weekday',
        color: 'white',
        deceasedLc: ['†Fr. Antonio Izquierdo García LC 2012'],
      },
      {
        dateIso: '2026-12-31',
        dayOfWeekEn: 'Thu',
        title: 'Octave of the Nativity (New Year’s Eve)',
        rank: 'weekday',
        color: 'white',
        plenaryIndulgence: true,
        notes: [
          'Te Deum cantado · Indulgencia Plenaria (Prayer Book, Appendix IV 2).',
          'Después de la Bendición: Adoración del Niño Jesús. Vísperas y Completa de víspera de Solemnidad.',
        ],
      },
    ],
  },
  {
    yearMonth: '2027-01',
    year: 2027,
    month: 1,
    monthNameEs: 'Enero 2027',
    monthNameEn: 'January 2027',
    liturgicalCycleNote:
      'Fin de Navidad (1–10 ene.) · Inicio Tiempo Ordinario Semana I (desde 11 ene.) · Domingos Año B / Ferias Ciclo I',
    directives: [
      {
        title: 'Ferias de Navidad (hasta 10 ene.)',
        items: [
          'Misas por diversas necesidades y votivas solo con el pueblo y por necesidad pastoral.',
          '10 ene. Bautismo del Señor: tras Completa (Alma Redemptoris Mater), se retira la imagen del Niño Jesús del presbiterio.',
        ],
      },
      {
        title: 'Inicio del Tiempo Ordinario (desde 11 ene.)',
        items: [
          'Domingos: Plegaria Eucarística IV de vez en cuando. LC: Bendición Solemne en FEASTDAYS.',
          'Sábados y fiestas BVM: himno del mediodía Ave Maris Stella. Completa hasta Cuaresma: Sub Tuum Praesidium.',
        ],
      },
    ],
    days: [
      {
        dateIso: '2027-01-01',
        dayOfWeekEn: 'Fri',
        title: 'SOLEMNITY OF MARY, THE HOLY MOTHER OF GOD',
        rank: 'solemnity',
        color: 'white',
        plenaryIndulgence: true,
        noAbstinence: true,
        middayHymn: 'Ave Maris Stella',
        notes: [
          'Jornada Mundial de Oración por la Paz · Indulgencia Plenaria (Veni Creator).',
          'Abstinencia no obligatoria (CN 8). Rosario comunitario · Adoración del Niño Jesús.',
        ],
      },
      { dateIso: '2027-01-02', dayOfWeekEn: 'Sat', title: 'Sts. Basil the Great and Gregory Nazianzen (Vigil Mass)', rank: 'memorial', color: 'white' },
      {
        dateIso: '2027-01-03',
        dayOfWeekEn: 'Sun',
        title: 'THE EPIPHANY OF THE LORD · Founding of the Legion of Christ (1941)',
        rank: 'lc_solemnity',
        color: 'white',
        isFeastday: true,
        feastScope: 'LC',
        cmLatin: true,
        cmSolemnMass: true,
        consecrationAndAnthem: true,
        deceasedLc: ['†Fr. Enrique Jiménez Esquivel LC 2020'],
        notes: [
          'CM: Misa Solemne en Latín · Intención LC: En Acción de Gracias.',
          'Aniversario de Fundación de la Legión de Cristo (1941).',
          'Consagración Legionaria · Te Deum cantado · Himno Legionario.',
        ],
      },
      { dateIso: '2027-01-04', dayOfWeekEn: 'Mon', title: 'US: Saint Elizabeth Ann Seton, Religious', rank: 'memorial', color: 'white', feastScope: 'US' },
      { dateIso: '2027-01-05', dayOfWeekEn: 'Tue', title: 'US: Saint John Neumann, Bishop', rank: 'memorial', color: 'white', feastScope: 'US' },
      { dateIso: '2027-01-06', dayOfWeekEn: 'Wed', title: 'US NA: Saint André Bessette, Religious', rank: 'memorial', color: 'white', feastScope: 'NA' },
      { dateIso: '2027-01-07', dayOfWeekEn: 'Thu', title: 'Weekday of Christmas Time', rank: 'weekday', color: 'white' },
      { dateIso: '2027-01-08', dayOfWeekEn: 'Fri', title: 'Weekday of Christmas Time', rank: 'weekday', color: 'white' },
      { dateIso: '2027-01-09', dayOfWeekEn: 'Sat', title: 'Weekday of Christmas Time', rank: 'weekday', color: 'white' },
      {
        dateIso: '2027-01-10',
        dayOfWeekEn: 'Sun',
        title: 'THE BAPTISM OF THE LORD (Year B)',
        rank: 'feast',
        color: 'white',
        notes: ['Dos juegos de lecturas (ABC o B). Después de Completa se retira la imagen del Niño Jesús.'],
      },
      { dateIso: '2027-01-11', dayOfWeekEn: 'Mon', title: 'Week 1 of Ordinary Time (Begin Ordinary Time)', rank: 'weekday', color: 'green' },
      { dateIso: '2027-01-12', dayOfWeekEn: 'Tue', title: 'LC: For the Pope (VN 2)', rank: 'weekday', color: 'green', feastScope: 'LC' },
      {
        dateIso: '2027-01-13',
        dayOfWeekEn: 'Wed',
        title: 'LC: The Holy Spirit (Votive 9 B — General Director’s intentions)',
        rank: 'weekday',
        color: 'green',
        feastScope: 'LC',
        deceasedLc: ['†Fr. José Antonio Barco LC 2026'],
      },
      { dateIso: '2027-01-14', dayOfWeekEn: 'Thu', title: 'Week 1 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-01-15', dayOfWeekEn: 'Fri', title: 'LC: For Vocations to Religious Life (VN 14)', rank: 'weekday', color: 'green', feastScope: 'LC' },
      { dateIso: '2027-01-16', dayOfWeekEn: 'Sat', title: 'LC: Memorial of the BVM on Saturday (Queen of Peace)', rank: 'memorial', color: 'white', feastScope: 'LC', middayHymn: 'Ave Maris Stella' },
      { dateIso: '2027-01-17', dayOfWeekEn: 'Sun', title: 'SUNDAY 2 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green' },
      {
        dateIso: '2027-01-18',
        dayOfWeekEn: 'Mon',
        title: 'LC: For the Unity of Christians (Begin Week of Prayer for Christian Unity)',
        rank: 'weekday',
        color: 'green',
        feastScope: 'LC',
        plenaryIndulgence: true,
      },
      { dateIso: '2027-01-19', dayOfWeekEn: 'Tue', title: 'LC: For the Unity of Christians (VN 17 B)', rank: 'weekday', color: 'green', feastScope: 'LC' },
      { dateIso: '2027-01-20', dayOfWeekEn: 'Wed', title: 'LC: For the Unity of Christians (VN 17 C)', rank: 'weekday', color: 'green', feastScope: 'LC' },
      { dateIso: '2027-01-21', dayOfWeekEn: 'Thu', title: 'Saint Agnes, Virgin and Martyr', rank: 'memorial', color: 'red' },
      {
        dateIso: '2027-01-22',
        dayOfWeekEn: 'Fri',
        title: 'US NA: Giving Thanks to God for the Gift of Human Life',
        rank: 'memorial',
        color: 'white',
        feastScope: 'NA',
        deceasedLc: ['†Fr. Joseph Southwood LC 2021', '†Bishop Pedro Pablo Elizondo LC 2026'],
        notes: ['Día de Oración por la Protección Legal de los No Nacidos (US). Ornamentos blancos.'],
      },
      { dateIso: '2027-01-23', dayOfWeekEn: 'Sat', title: 'US NA: Saint Marianne Cope, Virgin', rank: 'memorial', color: 'white', feastScope: 'NA' },
      {
        dateIso: '2027-01-24',
        dayOfWeekEn: 'Sun',
        title: 'SUNDAY 3 OF ORDINARY TIME (Year B) · Sunday of the Word of God',
        rank: 'sunday',
        color: 'green',
        notes: ['Entronización del texto sagrado (Aperuit illis, 3).'],
      },
      {
        dateIso: '2027-01-25',
        dayOfWeekEn: 'Mon',
        title: 'THE CONVERSION OF SAINT PAUL THE APOSTLE (Patron of LC)',
        rank: 'feast',
        color: 'white',
        isFeastday: true,
        feastScope: 'LC',
        middayHymn: 'Pressi Malorum',
        notes: ['Patrono de la Legión de Cristo · FEASTDAY · Himno del mediodía: Pressi Malorum.'],
      },
      { dateIso: '2027-01-26', dayOfWeekEn: 'Tue', title: 'Saints Timothy and Titus, Bishops', rank: 'memorial', color: 'white', notes: ['Primera lectura propia (posible alternativa).'] },
      { dateIso: '2027-01-27', dayOfWeekEn: 'Wed', title: 'Week 3 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-01-28', dayOfWeekEn: 'Thu', title: 'Saint Thomas Aquinas, Priest and Doctor of the Church', rank: 'memorial', color: 'white' },
      { dateIso: '2027-01-29', dayOfWeekEn: 'Fri', title: 'LC: For the Dead (for deceased LC and RC members)', rank: 'weekday', color: 'violet', feastScope: 'LC' },
      {
        dateIso: '2027-01-30',
        dayOfWeekEn: 'Sat',
        title: 'LC: Memorial of the BVM on Saturday (Gate of Heaven)',
        rank: 'memorial',
        color: 'white',
        feastScope: 'LC',
        middayHymn: 'Ave Maris Stella',
        deceasedLc: ['†Our founder, Fr. Marcial Maciel LC 2008'],
      },
      {
        dateIso: '2027-01-31',
        dayOfWeekEn: 'Sun',
        title: 'SUNDAY 4 OF ORDINARY TIME (Year B)',
        rank: 'sunday',
        color: 'green',
        deceasedLc: ['†Fr. Sergio Arturo Córdova Páez LC 2021'],
      },
    ],
  },
  {
    yearMonth: '2027-02',
    year: 2027,
    month: 2,
    monthNameEs: 'Febrero 2027',
    monthNameEn: 'February 2027',
    liturgicalCycleNote:
      'Tiempo Ordinario (1–9 feb.) · Miércoles de Ceniza (10 feb.) e inicio de Cuaresma · Domingos Año B / Ferias Ciclo I',
    directives: [
      {
        title: 'Cuaresma (desde el 10 de febrero)',
        items: [
          'Memorias son solo Conmemoraciones opcionales (solo Colecta, ornamentos morados).',
          'Excepto Domingo Laetare, Fiestas y Solemnidades: sin flores en el altar, y órgano en Misa solo para sostener el canto.',
          'CM frecuente: Attende Domine. LC: Acto penitencial «Have mercy on us…», Credo Apostólico, Oración sobre el pueblo diaria.',
          'LC Viernes: Plegaria Eucarística de la Reconciliación I o II · Indulgencia Plenaria los viernes · Se recomienda Vía Crucis.',
          'Domingos: sin Te Deum en Oficio de Lecturas. Completa hasta Pascua: Ave Regina Caelorum.',
        ],
      },
    ],
    days: [
      {
        dateIso: '2027-02-01',
        dayOfWeekEn: 'Mon',
        title: 'LC: For the Pope (VN 2)',
        rank: 'weekday',
        color: 'green',
        feastScope: 'LC',
        deceasedLc: ['†Fr. Héctor Galván Trejo LC 2026'],
        notes: ['Preparar velas para la Misa de mañana (Presentación del Señor).'],
      },
      {
        dateIso: '2027-02-02',
        dayOfWeekEn: 'Tue',
        title: 'THE PRESENTATION OF THE LORD',
        rank: 'feast',
        color: 'white',
        isFeastday: true,
        feastScope: 'LC',
        devotionalRenewalOfVows: true,
        plenaryIndulgence: true,
        notes: [
          'Bendición de velas · Procesión o entrada solemne · Se omite el acto penitencial.',
          'Jornada de la Vida Consagrada · Indulgencia Plenaria · FEASTDAY.',
          'En o cerca de esta fecha: Renovación devocional de votos.',
        ],
      },
      {
        dateIso: '2027-02-03',
        dayOfWeekEn: 'Wed',
        title: 'LC: The Holy Spirit (Votive 9 C — General Director’s intentions)',
        rank: 'weekday',
        color: 'green',
        feastScope: 'LC',
        deceasedLc: ['†Fr. Pablo López Martínez LC 2022'],
      },
      {
        dateIso: '2027-02-04',
        dayOfWeekEn: 'Thu',
        title: 'Week 4 of Ordinary Time',
        rank: 'weekday',
        color: 'green',
        litanyOfSacredHeart: true,
        notes: ['Letanías del Sagrado Corazón de Jesús.'],
      },
      {
        dateIso: '2027-02-05',
        dayOfWeekEn: 'Fri',
        title: 'Saint Agatha · CM: The Most Sacred Heart of Jesus',
        rank: 'memorial',
        color: 'red',
        sacredHeartFirstFriday: true,
        notes: ['Intención: Aumento, preservación y progreso del espíritu LC y RC.'],
      },
      {
        dateIso: '2027-02-06',
        dayOfWeekEn: 'Sat',
        title: 'THE DECRETUM LAUDIS OF THE LEGION OF CHRIST (1965) · St. Paul Miki & Companions',
        rank: 'lc_solemnity',
        color: 'green',
        isFeastday: true,
        feastScope: 'LC',
        cmSolemnMass: true,
        consecrationAndAnthem: true,
        middayHymn: 'Benedicta Sit',
        notes: [
          'CM: Misa Solemne de Acción de Gracias (VN 49 B, verde; Lectionary IV 943-947).',
          'FEASTDAY · Consagración Legionaria e Himno · Himno del mediodía: Benedicta Sit.',
        ],
      },
      { dateIso: '2027-02-07', dayOfWeekEn: 'Sun', title: 'SUNDAY 5 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green' },
      { dateIso: '2027-02-08', dayOfWeekEn: 'Mon', title: 'Saint Josephine Bakhita, Virgin (Prayer against Human Trafficking)', rank: 'memorial', color: 'white' },
      { dateIso: '2027-02-09', dayOfWeekEn: 'Tue', title: 'LC: For Vocations to Holy Orders (VN 9)', rank: 'weekday', color: 'green', feastScope: 'LC' },
      {
        dateIso: '2027-02-10',
        dayOfWeekEn: 'Wed',
        title: 'ASH WEDNESDAY (Begin Lent)',
        rank: 'solemnity',
        color: 'violet',
        fastAndAbstinence: true,
        flowersOrganNote: 'Sin flores en el altar; órgano solo para sostener el canto.',
        notes: ['Día de ayuno y abstinencia · Imposición de ceniza · Cantos propios de ofertorio y salida.'],
      },
      { dateIso: '2027-02-11', dayOfWeekEn: 'Thu', title: 'Thursday after Ash Wednesday', rank: 'weekday', color: 'violet' },
      { dateIso: '2027-02-12', dayOfWeekEn: 'Fri', title: 'Friday after Ash Wednesday', rank: 'weekday', color: 'violet', plenaryIndulgence: true },
      { dateIso: '2027-02-13', dayOfWeekEn: 'Sat', title: 'Saturday after Ash Wednesday', rank: 'weekday', color: 'violet', middayHymn: 'Ave Maris Stella' },
      { dateIso: '2027-02-14', dayOfWeekEn: 'Sun', title: 'SUNDAY 1 OF LENT (Year B)', rank: 'sunday', color: 'violet', deceasedLc: ['†Fr. David Boix Soriano LC 2020'] },
      { dateIso: '2027-02-15', dayOfWeekEn: 'Mon', title: 'Weekday 1 of Lent', rank: 'weekday', color: 'violet' },
      { dateIso: '2027-02-16', dayOfWeekEn: 'Tue', title: 'Weekday 1 of Lent', rank: 'weekday', color: 'violet' },
      { dateIso: '2027-02-17', dayOfWeekEn: 'Wed', title: 'Weekday 1 of Lent', rank: 'weekday', color: 'violet' },
      { dateIso: '2027-02-18', dayOfWeekEn: 'Thu', title: 'Weekday 1 of Lent', rank: 'weekday', color: 'violet' },
      { dateIso: '2027-02-19', dayOfWeekEn: 'Fri', title: 'Weekday 1 of Lent', rank: 'weekday', color: 'violet', plenaryIndulgence: true },
      { dateIso: '2027-02-20', dayOfWeekEn: 'Sat', title: 'Weekday 1 of Lent', rank: 'weekday', color: 'violet', middayHymn: 'Ave Maris Stella' },
      { dateIso: '2027-02-21', dayOfWeekEn: 'Sun', title: 'SUNDAY 2 OF LENT (Year B)', rank: 'sunday', color: 'violet' },
      {
        dateIso: '2027-02-22',
        dayOfWeekEn: 'Mon',
        title: 'THE CHAIR OF SAINT PETER THE APOSTLE',
        rank: 'feast',
        color: 'white',
        flowersOrganNote: 'Se permiten flores alrededor del altar y órgano instrumental.',
      },
      { dateIso: '2027-02-23', dayOfWeekEn: 'Tue', title: 'Weekday 2 of Lent (Collect of St. Polycarp)', rank: 'weekday', color: 'violet' },
      { dateIso: '2027-02-24', dayOfWeekEn: 'Wed', title: 'Weekday 2 of Lent', rank: 'weekday', color: 'violet' },
      { dateIso: '2027-02-25', dayOfWeekEn: 'Thu', title: 'Weekday 2 of Lent', rank: 'weekday', color: 'violet', deceasedLc: ['†Fr. Ignacio Mendoza Barragán LC 1993'] },
      { dateIso: '2027-02-26', dayOfWeekEn: 'Fri', title: 'Weekday 2 of Lent', rank: 'weekday', color: 'violet', plenaryIndulgence: true },
      { dateIso: '2027-02-27', dayOfWeekEn: 'Sat', title: 'Weekday 2 of Lent', rank: 'weekday', color: 'violet', middayHymn: 'Ave Maris Stella' },
      {
        dateIso: '2027-02-28',
        dayOfWeekEn: 'Sun',
        title: 'SUNDAY 3 OF LENT (Year B/A)',
        rank: 'sunday',
        color: 'violet',
        notes: ['Lecturas Año B o Año A (Samaritana).'],
      },
    ],
  },
  {
    yearMonth: '2027-03',
    year: 2027,
    month: 3,
    monthNameEs: 'Marzo 2027',
    monthNameEn: 'March 2027',
    liturgicalCycleNote:
      'Cuaresma (1–20 mar.) · Semana Santa y Triduo Pascual (21–27 mar.) · Domingo de Resurrección y Octava de Pascua (28–31 mar.)',
    directives: [
      {
        title: 'Sagrado Triduo Pascual (25–27 mar.) y Tiempo Pascual (desde 28 mar.)',
        items: [
          'Jueves y Viernes Santo: quienes participan omiten Vísperas. Sábado Santo (Vigilia Pascual): omiten Completa y Oficio de Lecturas.',
          'Tiempo Pascual: Cirio Pascual encendido al menos en Misa y celebraciones solemnes.',
          'LC en Pascua: Credo Apostólico salvo cuando se cante; Tantum Ergo ℣ y ℟ con Aleluya; Completa: Regina Caeli.',
          'Octava de Pascua: se puede decir o cantar la Secuencia; Plegaria Eucarística I con Communicantes propios.',
        ],
      },
    ],
    days: [
      { dateIso: '2027-03-01', dayOfWeekEn: 'Mon', title: 'Weekday 3 of Lent', rank: 'weekday', color: 'violet' },
      { dateIso: '2027-03-02', dayOfWeekEn: 'Tue', title: 'Weekday 3 of Lent', rank: 'weekday', color: 'violet', deceasedLc: ['†Fr. James McKenna LC 2022'] },
      { dateIso: '2027-03-03', dayOfWeekEn: 'Wed', title: 'Weekday 3 of Lent · US NA: Collect of St. Katharine Drexel', rank: 'weekday', color: 'violet', feastScope: 'NA' },
      { dateIso: '2027-03-04', dayOfWeekEn: 'Thu', title: 'Weekday 3 of Lent', rank: 'weekday', color: 'violet', litanyOfSacredHeart: true, notes: ['Letanías del Sagrado Corazón de Jesús.'] },
      { dateIso: '2027-03-05', dayOfWeekEn: 'Fri', title: 'Weekday 3 of Lent', rank: 'weekday', color: 'violet', sacredHeartFirstFriday: true, plenaryIndulgence: true },
      { dateIso: '2027-03-06', dayOfWeekEn: 'Sat', title: 'Weekday 3 of Lent', rank: 'weekday', color: 'violet', middayHymn: 'Ave Maris Stella' },
      {
        dateIso: '2027-03-07',
        dayOfWeekEn: 'Sun',
        title: 'SUNDAY 4 OF LENT (Year B/A) · Laetare Sunday',
        rank: 'sunday',
        color: 'rose',
        flowersOrganNote: 'Se permiten flores alrededor del altar y órgano instrumental (Laetare).',
        notes: ['Ornamentos morados o rosa.'],
      },
      { dateIso: '2027-03-08', dayOfWeekEn: 'Mon', title: 'Weekday 4 of Lent', rank: 'weekday', color: 'violet' },
      { dateIso: '2027-03-09', dayOfWeekEn: 'Tue', title: 'Weekday 4 of Lent', rank: 'weekday', color: 'violet' },
      { dateIso: '2027-03-10', dayOfWeekEn: 'Wed', title: 'Weekday 4 of Lent · Begin Novena to Saint Joseph', rank: 'weekday', color: 'violet', notes: ['Inicia la Novena a San José.'] },
      { dateIso: '2027-03-11', dayOfWeekEn: 'Thu', title: 'Weekday 4 of Lent', rank: 'weekday', color: 'violet' },
      { dateIso: '2027-03-12', dayOfWeekEn: 'Fri', title: 'Weekday 4 of Lent', rank: 'weekday', color: 'violet', plenaryIndulgence: true, deceasedLc: ['†Br. Juan Ruezga Barba LC 1968', '†Eduardo Lucatero Álvarez LC 2017'] },
      { dateIso: '2027-03-13', dayOfWeekEn: 'Sat', title: 'Weekday 4 of Lent', rank: 'weekday', color: 'violet', middayHymn: 'Ave Maris Stella', deceasedLc: ['†Fr. Herminio Morelos García LC 1983', '†Fr. Peter Coates LC 2023'] },
      { dateIso: '2027-03-14', dayOfWeekEn: 'Sun', title: 'SUNDAY 5 OF LENT (Year B/A)', rank: 'sunday', color: 'violet' },
      { dateIso: '2027-03-15', dayOfWeekEn: 'Mon', title: 'Weekday 5 of Lent (Preface I of the Passion)', rank: 'weekday', color: 'violet' },
      { dateIso: '2027-03-16', dayOfWeekEn: 'Tue', title: 'Weekday 5 of Lent', rank: 'weekday', color: 'violet' },
      { dateIso: '2027-03-17', dayOfWeekEn: 'Wed', title: 'Weekday 5 of Lent · NA: Collect of Saint Patrick', rank: 'weekday', color: 'violet', feastScope: 'NA' },
      {
        dateIso: '2027-03-18',
        dayOfWeekEn: 'Thu',
        title: 'Weekday 5 of Lent',
        rank: 'weekday',
        color: 'violet',
        deceasedLc: ['†Fr. Michael Shannon LC 2026'],
        notes: ['Novena a San José antes de Vísperas · Vísperas y Completa de víspera de Solemnidad.'],
      },
      {
        dateIso: '2027-03-19',
        dayOfWeekEn: 'Fri',
        title: 'SAINT JOSEPH, SPOUSE OF THE BLESSED VIRGIN MARY (Protector of LC)',
        rank: 'solemnity',
        color: 'white',
        isFeastday: true,
        feastScope: 'LC',
        cmLatinOptional: true,
        noAbstinence: true,
        flowersOrganNote: 'Se permiten flores alrededor del altar y órgano instrumental.',
        middayHymn: 'Caelitum Ioseph',
        deceasedLc: ['†Fr. Dung Van (Joseph) Nguyen LC 2020'],
        notes: [
          'CM: Opcionalmente en Latín · Abstinencia no obligatoria (CN 8).',
          'Protector de la Legión de Cristo · FEASTDAY · Día de los Superiores.',
          'Himno del mediodía: Caelitum Ioseph · Letanías de San José.',
        ],
      },
      { dateIso: '2027-03-20', dayOfWeekEn: 'Sat', title: 'Weekday 5 of Lent', rank: 'weekday', color: 'violet', middayHymn: 'Ave Maris Stella' },
      {
        dateIso: '2027-03-21',
        dayOfWeekEn: 'Sun',
        title: 'PALM SUNDAY OF THE PASSION OF THE LORD (Year B)',
        rank: 'sunday',
        color: 'red',
        deceasedLc: ['†Br. Robert Wills LC 2016'],
        notes: ['Comidas: Antífona propia en Semana Santa.'],
      },
      { dateIso: '2027-03-22', dayOfWeekEn: 'Mon', title: 'Monday of Holy Week', rank: 'triduum', color: 'violet' },
      { dateIso: '2027-03-23', dayOfWeekEn: 'Tue', title: 'Tuesday of Holy Week', rank: 'triduum', color: 'violet' },
      { dateIso: '2027-03-24', dayOfWeekEn: 'Wed', title: 'Wednesday of Holy Week', rank: 'triduum', color: 'violet' },
      {
        dateIso: '2027-03-25',
        dayOfWeekEn: 'Thu',
        title: 'MASS OF THE LORD’S SUPPER (Holy Thursday)',
        rank: 'triduum',
        color: 'white',
        plenaryIndulgence: true,
        notes: ['Quienes participan omiten Vísperas · Traslado del Santísimo Sacramento · Indulgencia Plenaria.'],
      },
      {
        dateIso: '2027-03-26',
        dayOfWeekEn: 'Fri',
        title: 'THE CELEBRATION OF THE PASSION OF THE LORD (Good Friday)',
        rank: 'triduum',
        color: 'red',
        fastAndAbstinence: true,
        plenaryIndulgence: true,
        notes: ['Celebración Solemne · Quienes participan omiten Vísperas · Indulgencia Plenaria.'],
      },
      {
        dateIso: '2027-03-27',
        dayOfWeekEn: 'Sat',
        title: 'THE EASTER VIGIL IN THE HOLY NIGHT (Year B)',
        rank: 'triduum',
        color: 'white',
        plenaryIndulgence: true,
        deceasedLc: ['†Fr. Adolfo Flores Acosta LC 2025'],
        notes: [
          'Pregón Pascual cantado · El Cirio Pascual se coloca junto al ambón o al altar.',
          'Quienes participan omiten Completa y el Oficio de Lecturas del domingo · Indulgencia Plenaria.',
        ],
      },
      {
        dateIso: '2027-03-28',
        dayOfWeekEn: 'Sun',
        title: 'EASTER SUNDAY OF THE RESURRECTION OF THE LORD',
        rank: 'solemnity',
        color: 'white',
        cmLatin: true,
        threeReadingsOrSequence: true,
        notes: [
          'CM: Misa en Latín · CM: Se canta la Secuencia.',
          'Renovación de promesas bautismales o Credo · Plegaria Eucarística I con textos propios.',
        ],
      },
      { dateIso: '2027-03-29', dayOfWeekEn: 'Mon', title: 'Within the Octave of Easter', rank: 'solemnity', color: 'white', threeReadingsOrSequence: true },
      { dateIso: '2027-03-30', dayOfWeekEn: 'Tue', title: 'Within the Octave of Easter', rank: 'solemnity', color: 'white', threeReadingsOrSequence: true },
      { dateIso: '2027-03-31', dayOfWeekEn: 'Wed', title: 'Within the Octave of Easter', rank: 'solemnity', color: 'white', threeReadingsOrSequence: true },
    ],
  },
  {
    yearMonth: '2027-04',
    year: 2027,
    month: 4,
    monthNameEs: 'Abril 2027',
    monthNameEn: 'April 2027',
    liturgicalCycleNote:
      'Octava de Pascua (1–4 abr.) · Tiempo Pascual (5–30 abr.) · Domingos Año B / Ferias Ciclo I',
    directives: [
      {
        title: 'Después de la Octava de Pascua (desde 5 abr.)',
        items: [
          'Misas por diversas necesidades y votivas solo con el pueblo y por necesidad pastoral.',
          'LC: Solemnidades con Communicantes propio: Plegaria Eucarística I. Domingos sin Communicantes propio: PE I o III.',
          'Diario: Despedida sin Aleluya hasta Pentecostés. Completa: Regina Caeli.',
        ],
      },
    ],
    days: [
      { dateIso: '2027-04-01', dayOfWeekEn: 'Thu', title: 'Within the Octave of Easter', rank: 'solemnity', color: 'white', litanyOfSacredHeart: true, notes: ['Letanías del Sagrado Corazón de Jesús.'] },
      { dateIso: '2027-04-02', dayOfWeekEn: 'Fri', title: 'Within the Octave of Easter', rank: 'solemnity', color: 'white', noAbstinence: true, deceasedLc: ['†Br. Anthony Freeman LC 2018'], notes: ['Abstinencia no obligatoria (CN 8).'] },
      { dateIso: '2027-04-03', dayOfWeekEn: 'Sat', title: 'Within the Octave of Easter', rank: 'solemnity', color: 'white' },
      {
        dateIso: '2027-04-04',
        dayOfWeekEn: 'Sun',
        title: 'SUNDAY 2 OF EASTER (Year B) · Divine Mercy Sunday',
        rank: 'sunday',
        color: 'white',
        notes: ['La Octava de Pascua termina con Vísperas (prevalecen sobre las de la Anunciación).'],
      },
      {
        dateIso: '2027-04-05',
        dayOfWeekEn: 'Mon',
        title: 'THE ANNUNCIATION OF THE LORD · Founding of the LC Novitiate (1946)',
        rank: 'solemnity',
        color: 'white',
        feastScope: 'LC',
        cmLatin: true,
        plenaryIndulgence: true,
        middayHymn: 'Alma Redemptoris Mater',
        notes: [
          'CM: El Credo Niceno se canta en Latín. Todos se arrodillan en «Et incarnatus est».',
          'Himno del mediodía: Alma Redemptoris Mater (con Oremus de Adviento). Rosario comunitario · Indulgencia Plenaria.',
          'Aniversario de Fundación del Noviciado de la Legión de Cristo (1946).',
        ],
      },
      { dateIso: '2027-04-06', dayOfWeekEn: 'Tue', title: 'Weekday 2 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-04-07', dayOfWeekEn: 'Wed', title: 'Saint John Baptist de la Salle, Priest', rank: 'memorial', color: 'white', deceasedLc: ['†Br. Fidel García Fausto LC 2003'] },
      { dateIso: '2027-04-08', dayOfWeekEn: 'Thu', title: 'Weekday 2 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-04-09', dayOfWeekEn: 'Fri', title: 'Weekday 2 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-04-10', dayOfWeekEn: 'Sat', title: 'Weekday 2 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-04-11', dayOfWeekEn: 'Sun', title: 'SUNDAY 3 OF EASTER (Year B)', rank: 'sunday', color: 'white' },
      { dateIso: '2027-04-12', dayOfWeekEn: 'Mon', title: 'Weekday 3 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-04-13', dayOfWeekEn: 'Tue', title: 'Weekday 3 of Easter', rank: 'weekday', color: 'white', deceasedLc: ['†Fr. Ángel de la Torre Franco LC 2025'] },
      { dateIso: '2027-04-14', dayOfWeekEn: 'Wed', title: 'Weekday 3 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-04-15', dayOfWeekEn: 'Thu', title: 'Weekday 3 of Easter', rank: 'weekday', color: 'white', deceasedLc: ['†Fr. José I. Aguinaga Ayerdi LC 2014'] },
      { dateIso: '2027-04-16', dayOfWeekEn: 'Fri', title: 'Weekday 3 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-04-17', dayOfWeekEn: 'Sat', title: 'Weekday 3 of Easter', rank: 'weekday', color: 'white' },
      {
        dateIso: '2027-04-18',
        dayOfWeekEn: 'Sun',
        title: 'SUNDAY 4 OF EASTER (Year B) · Good Shepherd · Territorial Director Day',
        rank: 'sunday',
        color: 'white',
        isFeastday: true,
        feastScope: 'LC',
        plenaryIndulgence: true,
        notes: [
          'DÍA DEL DIRECTOR TERRITORIAL · FEASTDAY.',
          'Jornada Mundial de Oración por las Vocaciones · Indulgencia Plenaria.',
        ],
      },
      { dateIso: '2027-04-19', dayOfWeekEn: 'Mon', title: 'Weekday 4 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-04-20', dayOfWeekEn: 'Tue', title: 'Weekday 4 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-04-21', dayOfWeekEn: 'Wed', title: 'Weekday 4 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-04-22', dayOfWeekEn: 'Thu', title: 'Weekday 4 of Easter', rank: 'weekday', color: 'white', deceasedLc: ['†Fr. Carlos Ranninger Hernández LC 2022'] },
      { dateIso: '2027-04-23', dayOfWeekEn: 'Fri', title: 'Weekday 4 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-04-24', dayOfWeekEn: 'Sat', title: 'Weekday 4 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-04-25', dayOfWeekEn: 'Sun', title: 'SUNDAY 5 OF EASTER (Year B)', rank: 'sunday', color: 'white' },
      { dateIso: '2027-04-26', dayOfWeekEn: 'Mon', title: 'Weekday 5 of Easter', rank: 'weekday', color: 'white', deceasedLc: ['†Br. Cristóbal Serratos Pizano LC 1986'] },
      { dateIso: '2027-04-27', dayOfWeekEn: 'Tue', title: 'Weekday 5 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-04-28', dayOfWeekEn: 'Wed', title: 'Weekday 5 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-04-29', dayOfWeekEn: 'Thu', title: 'Saint Catherine of Siena, Virgin and Doctor of the Church', rank: 'memorial', color: 'white' },
      { dateIso: '2027-04-30', dayOfWeekEn: 'Fri', title: 'Weekday 5 of Easter', rank: 'weekday', color: 'white' },
    ],
  },
  {
    yearMonth: '2027-05',
    year: 2027,
    month: 5,
    monthNameEs: 'Mayo 2027',
    monthNameEn: 'May 2027',
    liturgicalCycleNote:
      'Tiempo Pascual hasta Pentecostés (16 may.) · Inicia Tiempo Ordinario Semana VII (17 may.) · Santísima Trinidad y Corpus Christi',
    directives: [
      {
        title: 'Mes de María y Fin de Pascua / Inicio T. Ordinario',
        items: [
          'CM durante mayo: Canto mariano de salida diario si es oportuno.',
          'Novena de Pentecostés (desde 7 may.): Ofertorio CM versos de Veni Sancte Spiritus; comidas antífona propia.',
          '16 may. Pentecostés: después de Vísperas se retira el Cirio Pascual del presbiterio.',
          'Desde 17 may. (Madre de la Iglesia): Inicia Tiempo Ordinario (Semana VII). Completa hasta Adviento: Salve Regina.',
        ],
      },
    ],
    days: [
      {
        dateIso: '2027-05-01',
        dayOfWeekEn: 'Sat',
        title: 'LC: Saint Joseph the Worker · Founding of the Legion in USA (1965)',
        rank: 'feast',
        color: 'white',
        isFeastday: true,
        feastScope: 'NA',
        notes: ['NA FEASTDAY · Intención NA: En Acción de Gracias · Lecturas propias LC.', 'Fundación de la Legión de Cristo en EE. UU. (1965).'],
      },
      { dateIso: '2027-05-02', dayOfWeekEn: 'Sun', title: 'SUNDAY 6 OF EASTER (Year B)', rank: 'sunday', color: 'white' },
      { dateIso: '2027-05-03', dayOfWeekEn: 'Mon', title: 'Saints Philip and James, Apostles', rank: 'feast', color: 'red' },
      { dateIso: '2027-05-04', dayOfWeekEn: 'Tue', title: 'Weekday 6 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-05-05', dayOfWeekEn: 'Wed', title: 'Weekday 6 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-05-06', dayOfWeekEn: 'Thu', title: 'Weekday 6 of Easter (Ascension in some US dioceses)', rank: 'weekday', color: 'white', litanyOfSacredHeart: true, notes: ['Letanías del Sagrado Corazón de Jesús.'] },
      {
        dateIso: '2027-05-07',
        dayOfWeekEn: 'Fri',
        title: 'Weekday 6 of Easter · Begin Novena of Pentecost · 1st Friday',
        rank: 'weekday',
        color: 'white',
        sacredHeartFirstFriday: true,
        notes: ['Inicia la Novena de Pentecostés (ofertorio CM: versos de Veni Sancte Spiritus).', 'CM: Sagrado Corazón de Jesús.'],
      },
      {
        dateIso: '2027-05-08',
        dayOfWeekEn: 'Sat',
        title: 'LC: For the Pope · Election of Pope Leo XIV (2025)',
        rank: 'feast',
        color: 'white',
        isFeastday: true,
        feastScope: 'LC/NA',
        notes: ['FEASTDAY · Elección del Papa León XIV (2025). Misa VN 2 (blanco) · Plegaria Eucarística I.'],
      },
      {
        dateIso: '2027-05-09',
        dayOfWeekEn: 'Sun',
        title: 'THE ASCENSION OF THE LORD (Year B)',
        rank: 'solemnity',
        color: 'white',
        cmLatin: true,
        notes: ['CM: Misa en Latín (o VII Domingo de Pascua en algunas diócesis de EE. UU.). Día de las Madres.'],
      },
      { dateIso: '2027-05-10', dayOfWeekEn: 'Mon', title: 'US NA: Saint Damien de Veuster, Priest', rank: 'memorial', color: 'white', feastScope: 'NA' },
      { dateIso: '2027-05-11', dayOfWeekEn: 'Tue', title: 'Weekday 7 of Easter', rank: 'weekday', color: 'white' },
      { dateIso: '2027-05-12', dayOfWeekEn: 'Wed', title: 'Weekday 7 of Easter', rank: 'weekday', color: 'white', deceasedLc: ['†Br. Gerardo Acosta Cano LC 1996'] },
      { dateIso: '2027-05-13', dayOfWeekEn: 'Thu', title: 'LC: Our Lady of Fatima', rank: 'memorial', color: 'white', feastScope: 'LC', notes: ['Colecta y lecturas propias LC.'] },
      { dateIso: '2027-05-14', dayOfWeekEn: 'Fri', title: 'Saint Matthias, Apostle', rank: 'feast', color: 'red' },
      {
        dateIso: '2027-05-15',
        dayOfWeekEn: 'Sat',
        title: 'Weekday 7 of Easter (Vigil of Pentecost)',
        rank: 'weekday',
        color: 'white',
        notes: ['Novena de Pentecostés antes de Vísperas · Primeras Vísperas Solemnes en comunidad · Misa de Vigilia (ABC).'],
      },
      {
        dateIso: '2027-05-16',
        dayOfWeekEn: 'Sun',
        title: 'PENTECOST SUNDAY (Year B)',
        rank: 'solemnity',
        color: 'red',
        cmLatin: true,
        threeReadingsOrSequence: true,
        plenaryIndulgence: true,
        middayHymn: 'Veni Sancte Spiritus',
        notes: [
          'CM: Misa en Latín · CM: Se canta la Secuencia.',
          'Indulgencia Plenaria (Veni Creator) · Himno del mediodía: Veni Sancte Spiritus.',
          'Después de Vísperas se retira el Cirio Pascual del presbiterio.',
        ],
      },
      {
        dateIso: '2027-05-17',
        dayOfWeekEn: 'Mon',
        title: 'The Blessed Virgin Mary, Mother of the Church (Begin Ordinary Time Week 7)',
        rank: 'memorial',
        color: 'white',
        notes: ['Inicia Tiempo Ordinario (Semana VII) · Completa hasta Adviento: Salve Regina.'],
      },
      { dateIso: '2027-05-18', dayOfWeekEn: 'Tue', title: 'Week 7 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-05-19', dayOfWeekEn: 'Wed', title: 'LC: The Holy Spirit (Votive 9 A — General Director’s intentions)', rank: 'weekday', color: 'green', feastScope: 'LC' },
      { dateIso: '2027-05-20', dayOfWeekEn: 'Thu', title: 'NA: Jesus Christ the Great High Priest (Votive 3, White)', rank: 'feast', color: 'white', feastScope: 'NA' },
      { dateIso: '2027-05-21', dayOfWeekEn: 'Fri', title: 'Week 7 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-05-22', dayOfWeekEn: 'Sat', title: 'LC: Memorial of the BVM on Saturday', rank: 'memorial', color: 'white', feastScope: 'LC', middayHymn: 'Ave Maris Stella' },
      {
        dateIso: '2027-05-23',
        dayOfWeekEn: 'Sun',
        title: 'THE MOST HOLY TRINITY (Year B)',
        rank: 'solemnity',
        color: 'white',
        cmLatin: true,
        notes: ['CM: Misa en Latín.'],
      },
      { dateIso: '2027-05-24', dayOfWeekEn: 'Mon', title: 'Week 8 of Ordinary Time', rank: 'weekday', color: 'green' },
      {
        dateIso: '2027-05-25',
        dayOfWeekEn: 'Tue',
        title: 'THE CANONICAL APPROVAL OF THE LEGION OF CHRIST (1948)',
        rank: 'feast',
        color: 'green',
        isFeastday: true,
        feastScope: 'NA',
        middayHymn: 'Benedicta Sit',
        notes: ['NA FEASTDAY · Misa VN 49 B (verde, Lectionary IV 943-947) · Intención: Acción de Gracias · Himno del mediodía: Benedicta Sit.'],
      },
      {
        dateIso: '2027-05-26',
        dayOfWeekEn: 'Wed',
        title: 'Saint Philip Neri, Priest · Begin Novena to the Sacred Heart',
        rank: 'memorial',
        color: 'white',
        deceasedLc: ['†Fr. Raymond Comiskey LC 2015'],
        notes: ['Inicia la Novena al Sagrado Corazón de Jesús.'],
      },
      { dateIso: '2027-05-27', dayOfWeekEn: 'Thu', title: 'NA: For the Church (VN 1 B)', rank: 'weekday', color: 'green', feastScope: 'NA' },
      { dateIso: '2027-05-28', dayOfWeekEn: 'Fri', title: 'Week 8 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-05-29', dayOfWeekEn: 'Sat', title: 'NA: Saint Paul VI, Pope', rank: 'memorial', color: 'white', feastScope: 'NA' },
      {
        dateIso: '2027-05-30',
        dayOfWeekEn: 'Sun',
        title: 'THE MOST HOLY BODY AND BLOOD OF CHRIST (Corpus Christi, Year B)',
        rank: 'solemnity',
        color: 'white',
        threeReadingsOrSequence: true,
        plenaryIndulgence: true,
        middayHymn: 'Adoro Devote',
        notes: ['CM: Se canta la Secuencia · Indulgencia Plenaria · Himno del mediodía: Adoro Devote · Tantum Ergo ℣ y ℟ con Aleluya.'],
      },
      {
        dateIso: '2027-05-31',
        dayOfWeekEn: 'Mon',
        title: 'THE VISITATION OF THE BVM · Canonical Establishment of Regnum Christi Federation (2019)',
        rank: 'feast',
        color: 'white',
        isFeastday: true,
        feastScope: 'LC',
        cmSolemnMass: true,
        consecrationAndAnthem: true,
        notes: [
          'CM: Misa Solemne (en Acción de Gracias) · FEASTDAY.',
          'Aprobación de los Estatutos y Erección Canónica de la Federación Regnum Christi (2019).',
          'Consagración Legionaria e Himno.',
        ],
      },
    ],
  },
  {
    yearMonth: '2027-06',
    year: 2027,
    month: 6,
    monthNameEs: 'Junio 2027',
    monthNameEn: 'June 2027',
    liturgicalCycleNote:
      'Tiempo Ordinario (Semanas IX–XIII) · Solemnidad del Sagrado Corazón (4 jun.) · Establecimiento Canónico LC (12 jun.)',
    directives: [
      {
        title: 'Viernes de junio y Mes del Sagrado Corazón',
        items: [
          'Viernes: El Sagrado Corazón de Jesús (Votiva 8 u oraciones de Solemnidad; intención LC y RC).',
          'Dentro de la semana del 4 de junio (7–10 jun.): cada sacerdote LC celebra 1 Misa por los †Legionarios y Día Penitencial Comunitario LC.',
        ],
      },
    ],
    days: [
      { dateIso: '2027-06-01', dayOfWeekEn: 'Tue', title: 'Saint Justin, Martyr', rank: 'memorial', color: 'red', deceasedLc: ['†Fr. Guillermo Izquierdo LC 2015'] },
      { dateIso: '2027-06-02', dayOfWeekEn: 'Wed', title: 'Week 9 of Ordinary Time', rank: 'weekday', color: 'green', deceasedLc: ['†Fr. Alfredo Torres Villanueva LC 2016'] },
      {
        dateIso: '2027-06-03',
        dayOfWeekEn: 'Thu',
        title: 'Saint Charles Lwanga and Companions, Martyrs',
        rank: 'memorial',
        color: 'red',
        litanyOfSacredHeart: true,
        notes: ['Rezar la Novena antes de Vísperas · Primeras Vísperas Solemnes en comunidad · Letanías del Sagrado Corazón.'],
      },
      {
        dateIso: '2027-06-04',
        dayOfWeekEn: 'Fri',
        title: 'THE MOST SACRED HEART OF JESUS (Year B)',
        rank: 'solemnity',
        color: 'white',
        isFeastday: true,
        feastScope: 'LC',
        cmLatin: true,
        consecrationAndAnthem: true,
        noAbstinence: true,
        plenaryIndulgence: true,
        sacredHeartFirstFriday: true,
        notes: [
          'CM: Misa en Latín · FEASTDAY · Consagración Legionaria e Himno.',
          'Abstinencia no obligatoria (CN 8) · Indulgencia Plenaria · Jornada Mundial de Oración por la Santificación de los Sacerdotes.',
          'En los días 7–10 jun.: Misa por los †Legionarios y Día Penitencial Comunitario LC (Guía 38).',
        ],
      },
      {
        dateIso: '2027-06-05',
        dayOfWeekEn: 'Sat',
        title: 'The Immaculate Heart of the Blessed Virgin Mary',
        rank: 'memorial',
        color: 'white',
        plenaryIndulgence: true,
        middayHymn: 'Ave Maris Stella',
        notes: ['Lecturas y Evangelio propios LC · Rosario Comunitario · Indulgencia Plenaria.'],
      },
      { dateIso: '2027-06-06', dayOfWeekEn: 'Sun', title: 'SUNDAY 10 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green' },
      { dateIso: '2027-06-07', dayOfWeekEn: 'Mon', title: 'LC: For the Pope (VN 2) · Mass for †Legionaries permitted Jun 7–10', rank: 'weekday', color: 'green', feastScope: 'LC' },
      { dateIso: '2027-06-08', dayOfWeekEn: 'Tue', title: 'Week 10 of Ordinary Time', rank: 'weekday', color: 'green', deceasedLc: ['†Fr. Anthony Bailleres LC 2024'] },
      { dateIso: '2027-06-09', dayOfWeekEn: 'Wed', title: 'NA: For Reconciliation (VN 16)', rank: 'weekday', color: 'green', feastScope: 'NA' },
      { dateIso: '2027-06-10', dayOfWeekEn: 'Thu', title: 'Week 10 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-06-11', dayOfWeekEn: 'Fri', title: 'Saint Barnabas, Apostle', rank: 'memorial', color: 'red' },
      {
        dateIso: '2027-06-12',
        dayOfWeekEn: 'Sat',
        title: 'THE CANONICAL ESTABLISHMENT OF THE LEGION OF CHRIST (1948)',
        rank: 'feast',
        color: 'green',
        isFeastday: true,
        feastScope: 'NA',
        consecrationAndAnthem: true,
        middayHymn: 'Benedicta Sit',
        notes: [
          'NA FEASTDAY · Misa VN 49 B (verde, Acción de Gracias) · Plegaria Eucarística IV.',
          'Himno del mediodía: Benedicta Sit · Consagración Legionaria e Himno.',
        ],
      },
      { dateIso: '2027-06-13', dayOfWeekEn: 'Sun', title: 'SUNDAY 11 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green' },
      { dateIso: '2027-06-14', dayOfWeekEn: 'Mon', title: 'LC: The Holy Spirit (Votive 9 B — General Director’s intentions)', rank: 'weekday', color: 'green', feastScope: 'LC' },
      { dateIso: '2027-06-15', dayOfWeekEn: 'Tue', title: 'Week 11 of Ordinary Time', rank: 'weekday', color: 'green', deceasedLc: ['†Fr. Tarsicio Samaniego LC 2022'] },
      { dateIso: '2027-06-16', dayOfWeekEn: 'Wed', title: 'NA: For Those in Prison (VN 44)', rank: 'weekday', color: 'green', feastScope: 'NA' },
      { dateIso: '2027-06-17', dayOfWeekEn: 'Thu', title: 'Week 11 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-06-18', dayOfWeekEn: 'Fri', title: 'LC: The Most Sacred Heart of Jesus', rank: 'weekday', color: 'white', feastScope: 'LC' },
      { dateIso: '2027-06-19', dayOfWeekEn: 'Sat', title: 'LC: Memorial of the BVM on Saturday (Handmaid of the Lord)', rank: 'memorial', color: 'white', feastScope: 'LC', middayHymn: 'Ave Maris Stella' },
      { dateIso: '2027-06-20', dayOfWeekEn: 'Sun', title: 'SUNDAY 12 OF ORDINARY TIME (Year B) · Father’s Day', rank: 'sunday', color: 'green' },
      { dateIso: '2027-06-21', dayOfWeekEn: 'Mon', title: 'Saint Aloysius Gonzaga, Religious', rank: 'memorial', color: 'white' },
      { dateIso: '2027-06-22', dayOfWeekEn: 'Tue', title: 'LC: For Religious (VN 13 A)', rank: 'weekday', color: 'green', feastScope: 'LC' },
      { dateIso: '2027-06-23', dayOfWeekEn: 'Wed', title: 'Week 12 of Ordinary Time (Vigil of St. John the Baptist)', rank: 'weekday', color: 'green', notes: ['Vísperas, Completa de víspera de Solemnidad y Misa de Vigilia.'] },
      { dateIso: '2027-06-24', dayOfWeekEn: 'Thu', title: 'THE NATIVITY OF SAINT JOHN THE BAPTIST', rank: 'solemnity', color: 'white' },
      { dateIso: '2027-06-25', dayOfWeekEn: 'Fri', title: 'LC: The Most Sacred Heart of Jesus', rank: 'weekday', color: 'white', feastScope: 'LC' },
      { dateIso: '2027-06-26', dayOfWeekEn: 'Sat', title: 'LC: Memorial of the BVM on Saturday (Temple of the Lord)', rank: 'memorial', color: 'white', feastScope: 'LC', middayHymn: 'Ave Maris Stella', deceasedLc: ['†Br. Declan Brown nLC 1995'] },
      { dateIso: '2027-06-27', dayOfWeekEn: 'Sun', title: 'SUNDAY 13 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green' },
      { dateIso: '2027-06-28', dayOfWeekEn: 'Mon', title: 'Saint Irenaeus, Bishop, Martyr & Doctor (Vigil of Sts. Peter & Paul)', rank: 'memorial', color: 'red', deceasedLc: ['†Br. Eduardo Estévez Gago LC 1988'], notes: ['Vísperas y Completa de víspera de Solemnidad · Misa de Vigilia.'] },
      { dateIso: '2027-06-29', dayOfWeekEn: 'Tue', title: 'SAINTS PETER AND PAUL, Apostles', rank: 'solemnity', color: 'red', plenaryIndulgence: true, notes: ['Indulgencia Plenaria (Prayer Book).'] },
      { dateIso: '2027-06-30', dayOfWeekEn: 'Wed', title: 'Week 13 of Ordinary Time', rank: 'weekday', color: 'green', deceasedLc: ['†Fr. Álvaro Corcuera Martínez del Río LC 2014'] },
    ],
  },
  {
    yearMonth: '2027-07',
    year: 2027,
    month: 7,
    monthNameEs: 'Julio 2027',
    monthNameEn: 'July 2027',
    liturgicalCycleNote:
      'Tiempo Ordinario (Semanas XIII–XVII) · Domingos Año B / Ferias Ciclo I',
    directives: [
      {
        title: 'Directivas de Julio',
        items: [
          'Domingos XIV y XVIII: Sugerencia de Plegaria Eucarística IV.',
          'Primer jueves (1 jul.): Letanías del Sagrado Corazón. Primer viernes (2 jul.): Votiva del Sagrado Corazón.',
          '16 jul.: Nuestra Señora del Carmen (lecturas propias LC). 22 jul.: Santa María Magdalena (prefacio propio).',
        ],
      },
    ],
    days: [
      { dateIso: '2027-07-01', dayOfWeekEn: 'Thu', title: 'US NA: Saint Junípero Serra, Priest', rank: 'memorial', color: 'white', feastScope: 'NA', litanyOfSacredHeart: true, notes: ['Letanías del Sagrado Corazón de Jesús.'] },
      { dateIso: '2027-07-02', dayOfWeekEn: 'Fri', title: 'LC: The Most Sacred Heart of Jesus (Votive 8)', rank: 'weekday', color: 'white', feastScope: 'LC', sacredHeartFirstFriday: true },
      { dateIso: '2027-07-03', dayOfWeekEn: 'Sat', title: 'SAINT THOMAS, Apostle', rank: 'feast', color: 'red', deceasedLc: ['†Fernando Martínez Suárez LC 2023'] },
      { dateIso: '2027-07-04', dayOfWeekEn: 'Sun', title: 'SUNDAY 14 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green', notes: ['Sugerencia: Plegaria Eucarística IV.'] },
      { dateIso: '2027-07-05', dayOfWeekEn: 'Mon', title: 'LC: For the Pope (VN 2)', rank: 'weekday', color: 'green', feastScope: 'LC' },
      { dateIso: '2027-07-06', dayOfWeekEn: 'Tue', title: 'NA: Saint Maria Goretti, Virgin and Martyr', rank: 'memorial', color: 'red', feastScope: 'NA' },
      { dateIso: '2027-07-07', dayOfWeekEn: 'Wed', title: 'Week 14 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-07-08', dayOfWeekEn: 'Thu', title: 'NA: For the Sick (VN 45)', rank: 'weekday', color: 'green', feastScope: 'NA' },
      { dateIso: '2027-07-09', dayOfWeekEn: 'Fri', title: 'Week 14 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-07-10', dayOfWeekEn: 'Sat', title: 'LC: Memorial of the BVM on Saturday (Seat of Wisdom)', rank: 'memorial', color: 'white', feastScope: 'LC', middayHymn: 'Ave Maris Stella' },
      { dateIso: '2027-07-11', dayOfWeekEn: 'Sun', title: 'SUNDAY 15 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green', deceasedLc: ['†Bishop Jorge Bernal Vargas LC 2023'] },
      { dateIso: '2027-07-12', dayOfWeekEn: 'Mon', title: 'LC: The Holy Spirit (Votive 9 C — General Director’s intentions)', rank: 'weekday', color: 'green', feastScope: 'LC', deceasedLc: ['†Fr. John Coady LC 2009'] },
      { dateIso: '2027-07-13', dayOfWeekEn: 'Tue', title: 'Week 15 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-07-14', dayOfWeekEn: 'Wed', title: 'US: Saint Kateri Tekakwitha, Virgin', rank: 'memorial', color: 'white', feastScope: 'US' },
      { dateIso: '2027-07-15', dayOfWeekEn: 'Thu', title: 'Saint Bonaventure, Bishop and Doctor of the Church', rank: 'memorial', color: 'white', deceasedLc: ['†Fr. Héctor Gómez Preciado LC 2024'] },
      { dateIso: '2027-07-16', dayOfWeekEn: 'Fri', title: 'LC: Our Lady of Mount Carmel', rank: 'memorial', color: 'white', feastScope: 'LC', middayHymn: 'Ave Maris Stella', deceasedLc: ['†Fr. Rafael Arumí Blancafort LC 2006'], notes: ['Lecturas propias LC.'] },
      { dateIso: '2027-07-17', dayOfWeekEn: 'Sat', title: 'LC: Memorial of the BVM on Saturday (Mother and Mediatrix of Grace)', rank: 'memorial', color: 'white', feastScope: 'LC', middayHymn: 'Ave Maris Stella' },
      { dateIso: '2027-07-18', dayOfWeekEn: 'Sun', title: 'SUNDAY 16 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green' },
      { dateIso: '2027-07-19', dayOfWeekEn: 'Mon', title: 'LC: For Priests (VN 6)', rank: 'weekday', color: 'green', feastScope: 'LC' },
      { dateIso: '2027-07-20', dayOfWeekEn: 'Tue', title: 'Week 16 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-07-21', dayOfWeekEn: 'Wed', title: 'NA: For Persecuted Christians (VN 19)', rank: 'weekday', color: 'green', feastScope: 'NA' },
      { dateIso: '2027-07-22', dayOfWeekEn: 'Thu', title: 'SAINT MARY MAGDALENE, Apostle to the Apostles', rank: 'feast', color: 'white' },
      { dateIso: '2027-07-23', dayOfWeekEn: 'Fri', title: 'Week 16 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-07-24', dayOfWeekEn: 'Sat', title: 'LC: Memorial of the BVM on Saturday (Fountain of Salvation)', rank: 'memorial', color: 'white', feastScope: 'LC', middayHymn: 'Ave Maris Stella' },
      { dateIso: '2027-07-25', dayOfWeekEn: 'Sun', title: 'SUNDAY 17 OF ORDINARY TIME (Year B) · Grandparents & Elderly Day', rank: 'sunday', color: 'green', deceasedLc: ['†Br. Steven Heemskerk LC 1997'] },
      { dateIso: '2027-07-26', dayOfWeekEn: 'Mon', title: 'Saints Joachim and Anne, Parents of the Blessed Virgin Mary', rank: 'memorial', color: 'white' },
      { dateIso: '2027-07-27', dayOfWeekEn: 'Tue', title: 'Week 17 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-07-28', dayOfWeekEn: 'Wed', title: 'LC: For the Dead (for deceased LC and RC members)', rank: 'weekday', color: 'violet', feastScope: 'LC' },
      { dateIso: '2027-07-29', dayOfWeekEn: 'Thu', title: 'Saints Martha, Mary and Lazarus', rank: 'memorial', color: 'white', deceasedLc: ['†Fr. Brian Fagan LC 2014'] },
      { dateIso: '2027-07-30', dayOfWeekEn: 'Fri', title: 'Week 17 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-07-31', dayOfWeekEn: 'Sat', title: 'Saint Ignatius of Loyola, Priest', rank: 'memorial', color: 'white', deceasedLc: ['†Fr. José Benjamín Dueñas Gorostegui LC 2018'] },
    ],
  },
  {
    yearMonth: '2027-08',
    year: 2027,
    month: 8,
    monthNameEs: 'Agosto 2027',
    monthNameEn: 'August 2027',
    liturgicalCycleNote:
      'Tiempo Ordinario (Semanas XVIII–XXII) · Transfiguración (6 ago.) · Asunción de la Virgen (15 ago.)',
    directives: [
      {
        title: 'Fiestas y Devociones de Agosto',
        items: [
          '2 ago.: Indulgencia Plenaria de la Porciúncula.',
          '6 ago.: Transfiguración (1er Viernes con intención LC/RC). Opcional iniciar Novena de la Asunción.',
          '14–15 ago.: Asunción de la BVM (CM: Misa en Latín, Rosario e Indulgencia Plenaria; Completa: Ave Regina Caelorum).',
        ],
      },
    ],
    days: [
      { dateIso: '2027-08-01', dayOfWeekEn: 'Sun', title: 'SUNDAY 18 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green', deceasedLc: ['†Fr. Jesús Blázquez Blázquez LC 2014'], notes: ['Sugerencia: Plegaria Eucarística IV.'] },
      { dateIso: '2027-08-02', dayOfWeekEn: 'Mon', title: 'LC: For the Pope (VN 2) · Portiuncula Plenary Indulgence', rank: 'weekday', color: 'green', feastScope: 'LC', plenaryIndulgence: true },
      { dateIso: '2027-08-03', dayOfWeekEn: 'Tue', title: 'Week 18 of Ordinary Time', rank: 'weekday', color: 'green', deceasedLc: ['†Fr. Francisco Orozco Yépez LC 1966'] },
      { dateIso: '2027-08-04', dayOfWeekEn: 'Wed', title: 'Saint John Vianney, Priest', rank: 'memorial', color: 'white' },
      {
        dateIso: '2027-08-05',
        dayOfWeekEn: 'Thu',
        title: 'Week 18 of Ordinary Time',
        rank: 'weekday',
        color: 'green',
        litanyOfSacredHeart: true,
        deceasedLc: ['†Fr. José María Escribano Vallejo LC 2006', '†Fr. Moisés de Santos Pérez LC 2020', '†Fr. Anthony Bannon LC 2021'],
        notes: ['Letanías del Sagrado Corazón de Jesús.'],
      },
      {
        dateIso: '2027-08-06',
        dayOfWeekEn: 'Fri',
        title: 'THE TRANSFIGURATION OF THE LORD (Year B)',
        rank: 'feast',
        color: 'white',
        sacredHeartFirstFriday: true,
        notes: ['Intención del 1er viernes (espíritu LC y RC) · Discrecional: iniciar Novena de la Asunción.'],
      },
      { dateIso: '2027-08-07', dayOfWeekEn: 'Sat', title: 'LC: Memorial of the BVM on Saturday (Mother and Teacher in the Spirit)', rank: 'memorial', color: 'white', feastScope: 'LC', middayHymn: 'Ave Maris Stella' },
      { dateIso: '2027-08-08', dayOfWeekEn: 'Sun', title: 'SUNDAY 19 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green' },
      { dateIso: '2027-08-09', dayOfWeekEn: 'Mon', title: 'NA: Saint Teresa Benedicta of the Cross (Edith Stein)', rank: 'memorial', color: 'red', feastScope: 'NA' },
      { dateIso: '2027-08-10', dayOfWeekEn: 'Tue', title: 'SAINT LAWRENCE, Deacon and Martyr', rank: 'feast', color: 'red' },
      { dateIso: '2027-08-11', dayOfWeekEn: 'Wed', title: 'Saint Clare, Virgin', rank: 'memorial', color: 'white' },
      { dateIso: '2027-08-12', dayOfWeekEn: 'Thu', title: 'Week 19 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-08-13', dayOfWeekEn: 'Fri', title: 'LC: The Holy Spirit (Votive 9 A)', rank: 'weekday', color: 'green', feastScope: 'LC', deceasedLc: ['†Fr. J. Jesús Cárdenas García LC 2021'] },
      {
        dateIso: '2027-08-14',
        dayOfWeekEn: 'Sat',
        title: 'Saint Maximilian Kolbe, Priest and Martyr (Vigil of Assumption)',
        rank: 'memorial',
        color: 'red',
        deceasedLc: ['†Fr. Juan Amezcua Gálvez LC 2015'],
        notes: ['Novena antes de Vísperas · Primeras Vísperas Solemnes (casas de formación) · Misa de Vigilia · Completa: Ave Regina Caelorum.'],
      },
      {
        dateIso: '2027-08-15',
        dayOfWeekEn: 'Sun',
        title: 'THE ASSUMPTION OF THE BLESSED VIRGIN MARY',
        rank: 'solemnity',
        color: 'white',
        cmLatin: true,
        plenaryIndulgence: true,
        middayHymn: 'Ave Regina Caelorum',
        notes: ['CM: Misa en Latín · Rosario Comunitario · Indulgencia Plenaria · Himno del mediodía y Completa: Ave Regina Caelorum.'],
      },
      { dateIso: '2027-08-16', dayOfWeekEn: 'Mon', title: 'LC: For Vocations to Religious Life (VN 14)', rank: 'weekday', color: 'green', feastScope: 'LC' },
      { dateIso: '2027-08-17', dayOfWeekEn: 'Tue', title: 'Week 20 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-08-18', dayOfWeekEn: 'Wed', title: 'NA: For the Grace of a Happy Death (VN 47)', rank: 'weekday', color: 'green', feastScope: 'NA' },
      { dateIso: '2027-08-19', dayOfWeekEn: 'Thu', title: 'Week 20 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-08-20', dayOfWeekEn: 'Fri', title: 'Saint Bernard, Abbot and Doctor of the Church', rank: 'memorial', color: 'white' },
      { dateIso: '2027-08-21', dayOfWeekEn: 'Sat', title: 'Saint Pius X, Pope', rank: 'memorial', color: 'white' },
      { dateIso: '2027-08-22', dayOfWeekEn: 'Sun', title: 'SUNDAY 21 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green', deceasedLc: ['†Br. Felipe Ramírez Muñoz nLC 2001'] },
      { dateIso: '2027-08-23', dayOfWeekEn: 'Mon', title: 'Week 21 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-08-24', dayOfWeekEn: 'Tue', title: 'SAINT BARTHOLOMEW, Apostle', rank: 'feast', color: 'red' },
      { dateIso: '2027-08-25', dayOfWeekEn: 'Wed', title: 'NA: For the Laity (VN 10)', rank: 'weekday', color: 'green', feastScope: 'NA' },
      { dateIso: '2027-08-26', dayOfWeekEn: 'Thu', title: 'Week 21 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-08-27', dayOfWeekEn: 'Fri', title: 'Saint Monica', rank: 'memorial', color: 'white' },
      { dateIso: '2027-08-28', dayOfWeekEn: 'Sat', title: 'Saint Augustine, Bishop and Doctor of the Church', rank: 'memorial', color: 'white' },
      { dateIso: '2027-08-29', dayOfWeekEn: 'Sun', title: 'SUNDAY 22 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green', notes: ['Sugerencia: Plegaria Eucarística IV.'] },
      { dateIso: '2027-08-30', dayOfWeekEn: 'Mon', title: 'LC: For the Dead (for deceased LC and RC members)', rank: 'weekday', color: 'violet', feastScope: 'LC' },
      { dateIso: '2027-08-31', dayOfWeekEn: 'Tue', title: 'Week 22 of Ordinary Time', rank: 'weekday', color: 'green' },
    ],
  },
  {
    yearMonth: '2027-09',
    year: 2027,
    month: 9,
    monthNameEs: 'Septiembre 2027',
    monthNameEn: 'September 2027',
    liturgicalCycleNote:
      'Tiempo Ordinario (Semanas XXII–XXVI) · Solemnidad LC: Nuestra Señora de los Dolores (15 sep.) · San Miguel (29 sep.)',
    directives: [
      {
        title: 'Solemnidad Patronal de la Congregación',
        items: [
          '6 sep.: Inicia la Novena a Nuestra Señora de los Dolores (Misa del Día del Trabajo en EE. UU.).',
          '15 sep. (Solo LC): Nuestra Señora de los Dolores — Solemnidad en la LC, CM en Latín, 3 lecturas propias, Secuencia cantada (Stabat Mater), Renovación devocional de votos, Consagración e Himno.',
          '29 sep.: Santos Arcángeles (San Miguel Protector de la LC, FEASTDAY, Himno Tibi Christe).',
        ],
      },
    ],
    days: [
      { dateIso: '2027-09-01', dayOfWeekEn: 'Wed', title: 'LC: For the Pope (VN 2) · Care of Creation', rank: 'weekday', color: 'green', feastScope: 'LC', deceasedLc: ['†Fr. Stephen Gormley LC 2012'] },
      { dateIso: '2027-09-02', dayOfWeekEn: 'Thu', title: 'Week 22 of Ordinary Time', rank: 'weekday', color: 'green', litanyOfSacredHeart: true, notes: ['Letanías del Sagrado Corazón de Jesús.'] },
      { dateIso: '2027-09-03', dayOfWeekEn: 'Fri', title: 'Saint Gregory the Great · CM: Most Sacred Heart', rank: 'memorial', color: 'white', sacredHeartFirstFriday: true, deceasedLc: ['†Fr. Carlos Orozco Garza LC 2022'] },
      { dateIso: '2027-09-04', dayOfWeekEn: 'Sat', title: 'LC: Memorial of the BVM on Saturday (Mother of Good Counsel)', rank: 'memorial', color: 'white', feastScope: 'LC', middayHymn: 'Ave Maris Stella', deceasedLc: ['†Fr. Javier Tena Rojas LC 2006'] },
      { dateIso: '2027-09-05', dayOfWeekEn: 'Sun', title: 'SUNDAY 23 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green', deceasedLc: ['†Fr. Antonio Lagoa Fernández LC 2001', '†Fr. Jorge Castañeda de Anda LC 2025'] },
      {
        dateIso: '2027-09-06',
        dayOfWeekEn: 'Mon',
        title: 'US NA: Sanctification of Human Labor (Labor Day) · Begin Novena to Our Lady of Sorrows',
        rank: 'weekday',
        color: 'green',
        feastScope: 'NA',
        deceasedLc: ['†Fr. José Pedro Campos Moreno LC 2018', '†Fr. Alfonso Samaniego Barriga LC 2018', '†Fr. Thomas Moylan LC 2022'],
        notes: ['Inicia la Novena a Nuestra Señora de los Dolores.'],
      },
      { dateIso: '2027-09-07', dayOfWeekEn: 'Tue', title: 'Week 23 of Ordinary Time', rank: 'weekday', color: 'green' },
      {
        dateIso: '2027-09-08',
        dayOfWeekEn: 'Wed',
        title: 'THE NATIVITY OF THE BLESSED VIRGIN MARY',
        rank: 'feast',
        color: 'white',
        isFeastday: true,
        plenaryIndulgence: true,
        middayHymn: 'Ave Maris Stella',
        notes: ['FEASTDAY · Rosario Comunitario · Indulgencia Plenaria.'],
      },
      { dateIso: '2027-09-09', dayOfWeekEn: 'Thu', title: 'US: Saint Peter Claver, Priest', rank: 'memorial', color: 'white', feastScope: 'US', deceasedLc: ['†Cardinal Velasio de Paolis CS 2017'] },
      { dateIso: '2027-09-10', dayOfWeekEn: 'Fri', title: 'Week 23 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-09-11', dayOfWeekEn: 'Sat', title: 'LC: The Holy Spirit (Votive 9 B)', rank: 'weekday', color: 'green', feastScope: 'LC', deceasedLc: ['†Fr. Arturo Uribe Medina LC 2020'] },
      { dateIso: '2027-09-12', dayOfWeekEn: 'Sun', title: 'SUNDAY 24 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green', deceasedLc: ['†Fr. Juan Manuel Dueñas LC 2026'] },
      { dateIso: '2027-09-13', dayOfWeekEn: 'Mon', title: 'Saint John Chrysostom, Bishop and Doctor of the Church', rank: 'memorial', color: 'white' },
      {
        dateIso: '2027-09-14',
        dayOfWeekEn: 'Tue',
        title: 'THE EXALTATION OF THE HOLY CROSS',
        rank: 'feast',
        color: 'red',
        deceasedLc: ['†Fr. Eugenio Blanco LC 2016'],
        notes: ['Novena antes de Vísperas · Primeras Vísperas Solemnes en comunidad (Nuestra Señora de los Dolores).'],
      },
      {
        dateIso: '2027-09-15',
        dayOfWeekEn: 'Wed',
        title: 'LC only: OUR LADY OF SORROWS (Solemnity in LC)',
        rank: 'lc_solemnity',
        color: 'white',
        isFeastday: true,
        feastScope: 'LC',
        cmLatin: true,
        threeReadingsOrSequence: true,
        devotionalRenewalOfVows: true,
        consecrationAndAnthem: true,
        plenaryIndulgence: true,
        middayHymn: 'Stabat Mater',
        notes: [
          'Solemnidad en la Legión de Cristo (Patronal LC y RC). CM: Misa en Latín.',
          '3 lecturas propias (Lectionary III 639 + AT L III 707) · Se canta la Secuencia en latín.',
          'FEASTDAY · Renovación devocional de votos (R) · Rosario (Misterios Dolorosos) · Indulgencia Plenaria.',
          'Himno del mediodía: Stabat Mater · Consagración Legionaria e Himno.',
        ],
      },
      { dateIso: '2027-09-16', dayOfWeekEn: 'Thu', title: 'Saints Cornelius and Cyprian, Martyrs', rank: 'memorial', color: 'red' },
      { dateIso: '2027-09-17', dayOfWeekEn: 'Fri', title: 'Week 24 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-09-18', dayOfWeekEn: 'Sat', title: 'LC: For Vocations to Holy Orders (VN 9)', rank: 'weekday', color: 'green', feastScope: 'LC' },
      { dateIso: '2027-09-19', dayOfWeekEn: 'Sun', title: 'SUNDAY 25 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green' },
      { dateIso: '2027-09-20', dayOfWeekEn: 'Mon', title: 'Saints Andrew Kim Tae-gŏn & Companions, Martyrs', rank: 'memorial', color: 'red', deceasedLc: ['†Br. Thomas Gleason cLC 1967'] },
      { dateIso: '2027-09-21', dayOfWeekEn: 'Tue', title: 'SAINT MATTHEW, Apostle and Evangelist', rank: 'feast', color: 'red' },
      { dateIso: '2027-09-22', dayOfWeekEn: 'Wed', title: 'Week 25 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-09-23', dayOfWeekEn: 'Thu', title: 'Saint Pius of Pietrelcina (Padre Pio), Priest', rank: 'memorial', color: 'white' },
      { dateIso: '2027-09-24', dayOfWeekEn: 'Fri', title: 'LC: For the Dead (for deceased LC and RC members)', rank: 'weekday', color: 'violet', feastScope: 'LC' },
      { dateIso: '2027-09-25', dayOfWeekEn: 'Sat', title: 'LC: Memorial of the BVM on Saturday (Cause of Our Joy)', rank: 'memorial', color: 'white', feastScope: 'LC', middayHymn: 'Ave Maris Stella' },
      { dateIso: '2027-09-26', dayOfWeekEn: 'Sun', title: 'SUNDAY 26 OF ORDINARY TIME (Year B) · Migrants & Refugees', rank: 'sunday', color: 'green' },
      { dateIso: '2027-09-27', dayOfWeekEn: 'Mon', title: 'Saint Vincent de Paul, Priest', rank: 'memorial', color: 'white' },
      { dateIso: '2027-09-28', dayOfWeekEn: 'Tue', title: 'Week 26 of Ordinary Time', rank: 'weekday', color: 'green' },
      {
        dateIso: '2027-09-29',
        dayOfWeekEn: 'Wed',
        title: 'SAINTS MICHAEL, GABRIEL AND RAPHAEL, Archangels (St. Michael Protector of LC)',
        rank: 'feast',
        color: 'white',
        isFeastday: true,
        feastScope: 'LC',
        middayHymn: 'Tibi Christe',
        notes: ['San Miguel es Protector de la Legión de Cristo · FEASTDAY · Lecturas 2ª opción · Himno: Tibi Christe.'],
      },
      { dateIso: '2027-09-30', dayOfWeekEn: 'Thu', title: 'Saint Jerome, Priest and Doctor of the Church', rank: 'memorial', color: 'white', litanyOfSacredHeart: true, notes: ['Letanías del Sagrado Corazón de Jesús.'] },
    ],
  },
  {
    yearMonth: '2027-10',
    year: 2027,
    month: 10,
    monthNameEs: 'Octubre 2027',
    monthNameEn: 'October 2027',
    liturgicalCycleNote:
      'Tiempo Ordinario (Semanas XXVI–XXXI) · Aprobación de las Constituciones LC (16 oct.)',
    directives: [
      {
        title: 'Celebraciones de Octubre',
        items: [
          '1 oct.: Santa Teresita del Niño Jesús (1er Viernes CM del Sagrado Corazón).',
          '16 oct.: Aprobación de las Constituciones de la Legión de Cristo (2014) — FEASTDAY, Benedicta Sit, Consagración e Himno.',
          '17 oct.: Domingo XXIX (DOMUND / World Mission Sunday) — Indulgencia Plenaria.',
        ],
      },
    ],
    days: [
      { dateIso: '2027-10-01', dayOfWeekEn: 'Fri', title: 'Saint Thérèse of the Child Jesus · CM: Most Sacred Heart', rank: 'memorial', color: 'white', sacredHeartFirstFriday: true },
      { dateIso: '2027-10-02', dayOfWeekEn: 'Sat', title: 'The Holy Guardian Angels', rank: 'memorial', color: 'white' },
      { dateIso: '2027-10-03', dayOfWeekEn: 'Sun', title: 'SUNDAY 27 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green' },
      { dateIso: '2027-10-04', dayOfWeekEn: 'Mon', title: 'Saint Francis of Assisi', rank: 'memorial', color: 'white' },
      { dateIso: '2027-10-05', dayOfWeekEn: 'Tue', title: 'US NA: Bl. Francis Xavier Seelos or St. Faustina Kowalska', rank: 'memorial', color: 'white', feastScope: 'NA' },
      { dateIso: '2027-10-06', dayOfWeekEn: 'Wed', title: 'US NA: Blessed Marie Rose Durocher, Virgin', rank: 'memorial', color: 'white', feastScope: 'NA' },
      { dateIso: '2027-10-07', dayOfWeekEn: 'Thu', title: 'Our Lady of the Rosary', rank: 'memorial', color: 'white', middayHymn: 'Ave Maris Stella', notes: ['Lecturas propias LC.'] },
      { dateIso: '2027-10-08', dayOfWeekEn: 'Fri', title: 'Week 27 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-10-09', dayOfWeekEn: 'Sat', title: 'NA: Saint John Henry Newman, Priest and Doctor', rank: 'memorial', color: 'white', feastScope: 'NA' },
      { dateIso: '2027-10-10', dayOfWeekEn: 'Sun', title: 'SUNDAY 28 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green' },
      { dateIso: '2027-10-11', dayOfWeekEn: 'Mon', title: 'NA: Saint John XXIII, Pope', rank: 'memorial', color: 'white', feastScope: 'NA', deceasedLc: ['†Fr. Manus (James) McIlhargey LC 2005'] },
      { dateIso: '2027-10-12', dayOfWeekEn: 'Tue', title: 'Week 28 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-10-13', dayOfWeekEn: 'Wed', title: 'LC: For the Pope (VN 2)', rank: 'weekday', color: 'green', feastScope: 'LC' },
      { dateIso: '2027-10-14', dayOfWeekEn: 'Thu', title: 'Week 28 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-10-15', dayOfWeekEn: 'Fri', title: 'Saint Teresa of Jesus, Virgin and Doctor of the Church', rank: 'memorial', color: 'white' },
      {
        dateIso: '2027-10-16',
        dayOfWeekEn: 'Sat',
        title: 'APPROVAL OF THE CONSTITUTIONS OF THE LEGION OF CHRIST (2014)',
        rank: 'lc_solemnity',
        color: 'green',
        isFeastday: true,
        feastScope: 'LC',
        consecrationAndAnthem: true,
        middayHymn: 'Benedicta Sit',
        notes: [
          'FEASTDAY · Misa VN 49 B (verde, Acción de Gracias) · Plegaria Eucarística IV.',
          'Himno del mediodía: Benedicta Sit · Consagración Legionaria e Himno.',
        ],
      },
      { dateIso: '2027-10-17', dayOfWeekEn: 'Sun', title: 'SUNDAY 29 OF ORDINARY TIME (Year B) · World Mission Sunday', rank: 'sunday', color: 'green', plenaryIndulgence: true },
      { dateIso: '2027-10-18', dayOfWeekEn: 'Mon', title: 'SAINT LUKE, Evangelist', rank: 'feast', color: 'red' },
      { dateIso: '2027-10-19', dayOfWeekEn: 'Tue', title: 'US: Sts. John de Brébeuf, Isaac Jogues & Companions, Martyrs', rank: 'memorial', color: 'red', feastScope: 'US' },
      { dateIso: '2027-10-20', dayOfWeekEn: 'Wed', title: 'LC: The Holy Spirit (Votive 9 C — General Director’s intentions)', rank: 'weekday', color: 'green', feastScope: 'LC' },
      { dateIso: '2027-10-21', dayOfWeekEn: 'Thu', title: 'Week 29 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-10-22', dayOfWeekEn: 'Fri', title: 'NA: Saint John Paul II, Pope', rank: 'memorial', color: 'white', feastScope: 'NA' },
      { dateIso: '2027-10-23', dayOfWeekEn: 'Sat', title: 'LC: Memorial of the BVM on Saturday (Pillar of Faith)', rank: 'memorial', color: 'white', feastScope: 'LC', middayHymn: 'Ave Maris Stella' },
      { dateIso: '2027-10-24', dayOfWeekEn: 'Sun', title: 'SUNDAY 30 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green', deceasedLc: ['†Fr. Jose Laboy Jr LC 2025'], notes: ['Sugerencia: Plegaria Eucarística IV.'] },
      { dateIso: '2027-10-25', dayOfWeekEn: 'Mon', title: 'LC: For Religious (VN 13 A)', rank: 'weekday', color: 'green', feastScope: 'LC', deceasedLc: ['†Fr. Adalberto Valenzuela Macías LC 1990'] },
      { dateIso: '2027-10-26', dayOfWeekEn: 'Tue', title: 'Week 30 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-10-27', dayOfWeekEn: 'Wed', title: 'LC: For the Dead (for deceased LC and RC members)', rank: 'weekday', color: 'violet', feastScope: 'LC' },
      { dateIso: '2027-10-28', dayOfWeekEn: 'Thu', title: 'SAINTS SIMON AND JUDE, Apostles', rank: 'feast', color: 'red' },
      { dateIso: '2027-10-29', dayOfWeekEn: 'Fri', title: 'Week 30 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-10-30', dayOfWeekEn: 'Sat', title: 'LC: Memorial of the BVM on Saturday (Mother of Fairest Love)', rank: 'memorial', color: 'white', feastScope: 'LC', middayHymn: 'Ave Maris Stella' },
      { dateIso: '2027-10-31', dayOfWeekEn: 'Sun', title: 'SUNDAY 31 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green', notes: ['Vísperas y Completa de víspera de Solemnidad (Todos los Santos).'] },
    ],
  },
  {
    yearMonth: '2027-11',
    year: 2027,
    month: 11,
    monthNameEs: 'Noviembre 2027',
    monthNameEn: 'November 2027',
    liturgicalCycleNote:
      'Fin del Año de Gracia 2027 (Semanas XXXI–XXXIV) · Cristo Rey (21 nov.) · Inicia Año de Gracia 2028 (Adviento C, 28 nov.)',
    directives: [
      {
        title: 'Noviembre y Cambio de Año Litúrgico (28 nov.)',
        items: [
          '1–8 nov.: Visita al cementerio (Indulgencia Plenaria aplicable a las almas del purgatorio).',
          '2 nov. Fieles Difuntos: sin flores en el altar; órgano solo para sostener el canto; 3 lecturas propias. En la semana: 1 Misa por †familiares y †bienhechores.',
          '21 nov. Cristo Rey: CM opcionalmente en Latín, FEASTDAY, Regnum Christi Day, Te Saeculorum Principem, Consagración e Himno.',
          'Desde Vísperas I del 27 nov. / 28 nov. (Adviento I): Inicia Año de Gracia 2028 (Domingos Año C, Lucas; Ferias Ciclo II). Completa: Alma Redemptoris Mater.',
        ],
      },
    ],
    days: [
      {
        dateIso: '2027-11-01',
        dayOfWeekEn: 'Mon',
        title: 'ALL SAINTS',
        rank: 'solemnity',
        color: 'white',
        plenaryIndulgence: true,
        notes: ['Plegaria Eucarística I · Inicia octavario de visita al cementerio (1–8 nov.) por los difuntos.'],
      },
      {
        dateIso: '2027-11-02',
        dayOfWeekEn: 'Tue',
        title: 'ALL SOULS’ DAY (Commemoration of All the Faithful Departed)',
        rank: 'solemnity',
        color: 'violet',
        threeReadingsOrSequence: true,
        plenaryIndulgence: true,
        flowersOrganNote: 'Sin flores alrededor del altar; órgano permitido solo para sostener el canto.',
        notes: [
          '3 lecturas propias · Cada sacerdote puede celebrar hasta 3 Misas.',
          'Dentro de la semana: 1 Misa en cada casa LC por †familiares y †bienhechores.',
        ],
      },
      { dateIso: '2027-11-03', dayOfWeekEn: 'Wed', title: 'Week 31 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-11-04', dayOfWeekEn: 'Thu', title: 'Saint Charles Borromeo, Bishop', rank: 'memorial', color: 'white', litanyOfSacredHeart: true, deceasedLc: ['†Fr. Carlos Mora Reyes LC 2006'], notes: ['Letanías del Sagrado Corazón de Jesús.'] },
      { dateIso: '2027-11-05', dayOfWeekEn: 'Fri', title: 'LC: The Most Sacred Heart of Jesus (Votive 8)', rank: 'weekday', color: 'white', feastScope: 'LC', sacredHeartFirstFriday: true },
      { dateIso: '2027-11-06', dayOfWeekEn: 'Sat', title: 'LC: Memorial of the BVM on Saturday (Mother of Divine Hope)', rank: 'memorial', color: 'white', feastScope: 'LC', middayHymn: 'Ave Maris Stella', deceasedLc: ['†Fr. John Flynn LC 2019'] },
      { dateIso: '2027-11-07', dayOfWeekEn: 'Sun', title: 'SUNDAY 32 OF ORDINARY TIME (Year B)', rank: 'sunday', color: 'green' },
      { dateIso: '2027-11-08', dayOfWeekEn: 'Mon', title: 'Week 32 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-11-09', dayOfWeekEn: 'Tue', title: 'THE DEDICATION OF THE LATERAN BASILICA IN ROME', rank: 'feast', color: 'white' },
      { dateIso: '2027-11-10', dayOfWeekEn: 'Wed', title: 'Saint Leo the Great, Pope and Doctor of the Church', rank: 'memorial', color: 'white' },
      { dateIso: '2027-11-11', dayOfWeekEn: 'Thu', title: 'Saint Martin of Tours, Bishop', rank: 'memorial', color: 'white' },
      { dateIso: '2027-11-12', dayOfWeekEn: 'Fri', title: 'Saint Josaphat · Begin Novena to Christ the King', rank: 'memorial', color: 'red', notes: ['Inicia la Novena a Cristo Rey.'] },
      { dateIso: '2027-11-13', dayOfWeekEn: 'Sat', title: 'US: Saint Frances Xavier Cabrini, Virgin', rank: 'memorial', color: 'white', feastScope: 'US' },
      {
        dateIso: '2027-11-14',
        dayOfWeekEn: 'Sun',
        title: 'SUNDAY 33 OF ORDINARY TIME (Year B) · General Director Day',
        rank: 'sunday',
        color: 'green',
        isFeastday: true,
        feastScope: 'LC',
        deceasedLc: ['†Fr. Miguel Romeo Madriñán LC 2014'],
        notes: ['DÍA DEL DIRECTOR GENERAL · FEASTDAY · Jornada Mundial de los Pobres · LC: Plegaria Eucarística IV.'],
      },
      { dateIso: '2027-11-15', dayOfWeekEn: 'Mon', title: 'LC: For the Pope (VN 2)', rank: 'weekday', color: 'green', feastScope: 'LC', deceasedLc: ['†Fr. Bernardo Skertchly Molina LC 2023'] },
      { dateIso: '2027-11-16', dayOfWeekEn: 'Tue', title: 'Week 33 of Ordinary Time', rank: 'weekday', color: 'green' },
      { dateIso: '2027-11-17', dayOfWeekEn: 'Wed', title: 'Saint Elizabeth of Hungary, Religious', rank: 'memorial', color: 'white' },
      {
        dateIso: '2027-11-18',
        dayOfWeekEn: 'Thu',
        title: 'US NA: St. Rose Philippine Duchesne · LC: Day of Prayer for Victims of Sexual Abuse',
        rank: 'memorial',
        color: 'white',
        feastScope: 'LC/NA',
      },
      { dateIso: '2027-11-19', dayOfWeekEn: 'Fri', title: 'LC: For Priests (VN 6)', rank: 'weekday', color: 'green', feastScope: 'LC' },
      {
        dateIso: '2027-11-20',
        dayOfWeekEn: 'Sat',
        title: 'LC: Saint José Sánchez del Río, Martyr (Patron of ECYD)',
        rank: 'memorial',
        color: 'red',
        feastScope: 'LC',
        notes: [
          'Memoria Obligatoria LC · Patrono del ECYD · Lecturas propias LC.',
          'Novena antes de Vísperas · Primeras Vísperas Solemnes en comunidad (Cristo Rey).',
        ],
      },
      {
        dateIso: '2027-11-21',
        dayOfWeekEn: 'Sun',
        title: 'OUR LORD JESUS CHRIST, KING OF THE UNIVERSE (Year B)',
        rank: 'solemnity',
        color: 'white',
        isFeastday: true,
        feastScope: 'LC',
        cmLatinOptional: true,
        consecrationAndAnthem: true,
        plenaryIndulgence: true,
        middayHymn: 'Te Saeculorum Principem',
        notes: [
          'CM: Opcionalmente en Latín · FEASTDAY · Día del Regnum Christi.',
          'Indulgencia Plenaria · Himno del mediodía: Te Saeculorum Principem · Consagración Legionaria e Himno.',
        ],
      },
      { dateIso: '2027-11-22', dayOfWeekEn: 'Mon', title: 'Saint Cecilia, Virgin and Martyr', rank: 'memorial', color: 'red', deceasedLc: ['†Fr. Faustino Pardo Villa LC 1986'] },
      { dateIso: '2027-11-23', dayOfWeekEn: 'Tue', title: 'US NA: Blessed Miguel Agustín Pro, Priest and Martyr', rank: 'memorial', color: 'red', feastScope: 'NA' },
      { dateIso: '2027-11-24', dayOfWeekEn: 'Wed', title: 'Saints Andrew Dung-Lac and Companions, Martyrs', rank: 'memorial', color: 'red' },
      {
        dateIso: '2027-11-25',
        dayOfWeekEn: 'Thu',
        title: 'US NA: Thanksgiving Day Mass',
        rank: 'feast',
        color: 'white',
        isFeastday: true,
        feastScope: 'NA',
        deceasedLc: ['†Fr. Javier Orozco Camarena LC 2014', '†Fr. John Devlin LC 2023'],
        notes: ['NA FEASTDAY · Lecturas propias (Lectionary IV 943-947).'],
      },
      { dateIso: '2027-11-26', dayOfWeekEn: 'Fri', title: 'LC: For the Dead (for deceased LC and RC members)', rank: 'weekday', color: 'violet', feastScope: 'LC' },
      {
        dateIso: '2027-11-27',
        dayOfWeekEn: 'Sat',
        title: 'LC: Memorial of the BVM on Saturday (Mother of Unity) · Year of Grace 2028 Begins (Evening Prayer I)',
        rank: 'memorial',
        color: 'white',
        feastScope: 'LC',
        middayHymn: 'Ave Maris Stella',
        notes: ['Con Vísperas I comienza el Año de Gracia 2028 (Domingos C, Ferias Ciclo II). Completa: Alma Redemptoris Mater.'],
      },
      {
        dateIso: '2027-11-28',
        dayOfWeekEn: 'Sun',
        title: 'SUNDAY 1 OF ADVENT (Year C · Year of Grace 2028)',
        rank: 'sunday',
        color: 'violet',
        notes: ['Inicia Año Litúrgico C (Evangelio de Lucas) y Ciclo II de ferias.'],
      },
      {
        dateIso: '2027-11-29',
        dayOfWeekEn: 'Mon',
        title: 'Weekday 1 of Advent (Year C / Cycle II)',
        rank: 'weekday',
        color: 'violet',
        notes: ['Discrecional: iniciar la Novena de la Inmaculada Concepción.'],
      },
      { dateIso: '2027-11-30', dayOfWeekEn: 'Tue', title: 'SAINT ANDREW, Apostle', rank: 'feast', color: 'red' },
    ],
  },
];

const DAYS_BY_ISO = new Map<string, LcCalendarDay>();
const MONTHS_BY_YM = new Map<string, LcCalendarMonth>();

for (const m of LC_CALENDAR_MONTHS) {
  MONTHS_BY_YM.set(m.yearMonth, m);
  for (const d of m.days) {
    DAYS_BY_ISO.set(d.dateIso, d);
  }
}

export function getLcMonthData(yearMonth: string): LcCalendarMonth | undefined {
  return MONTHS_BY_YM.get(yearMonth);
}

export function getLcDayEntry(isoDate: string): LcCalendarDay | undefined {
  return DAYS_BY_ISO.get(isoDate);
}

export function isLcNotableDay(day: LcCalendarDay): boolean {
  return Boolean(
    day.rank !== 'weekday' ||
      day.isFeastday ||
      day.cmLatin ||
      day.cmLatinOptional ||
      day.cmSolemnMass ||
      day.threeReadingsOrSequence ||
      day.devotionalRenewalOfVows ||
      day.consecrationAndAnthem ||
      day.litanyOfSacredHeart ||
      day.sacredHeartFirstFriday ||
      day.fastAndAbstinence ||
      day.noAbstinence ||
      day.flowersOrganNote ||
      (day.notes && day.notes.length > 0),
  );
}

export interface LcWeekSummary {
  coveredInCalendar: boolean;
  monthData?: LcCalendarMonth;
  days: Array<{ isoDate: string; entry?: LcCalendarDay }>;
  notableDays: LcCalendarDay[];
  cmLatinDays: LcCalendarDay[];
  feastDays: LcCalendarDay[];
  threeReadingDays: LcCalendarDay[];
  activeDirectives: LcSeasonDirectiveBlock[];
  suggestedSheetNotes: string[];
}

export function getLcWeekSummary(mondayIso: string): LcWeekSummary {
  const [y, m, d] = mondayIso.split('-').map(Number);
  const monDate = new Date(Date.UTC(y, m - 1, d));
  const days: Array<{ isoDate: string; entry?: LcCalendarDay }> = [];
  const monthKeys = new Set<string>();

  for (let i = 0; i < 7; i++) {
    const dt = new Date(monDate.getTime());
    dt.setUTCDate(dt.getUTCDate() + i);
    const iso = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
      dt.getUTCDate(),
    ).padStart(2, '0')}`;
    const entry = DAYS_BY_ISO.get(iso);
    days.push({ isoDate: iso, entry });
    monthKeys.add(iso.slice(0, 7));
  }

  const coveredDays = days.map((x) => x.entry).filter((x): x is LcCalendarDay => Boolean(x));
  const coveredInCalendar = coveredDays.length > 0;
  const firstYm = Array.from(monthKeys).find((k) => MONTHS_BY_YM.has(k));
  const monthData = firstYm ? MONTHS_BY_YM.get(firstYm) : undefined;

  const notableDays = coveredDays.filter(isLcNotableDay);
  const cmLatinDays = coveredDays.filter((x) => x.cmLatin || x.cmLatinOptional);
  const feastDays = coveredDays.filter(
    (x) => x.isFeastday || x.rank === 'solemnity' || x.rank === 'lc_solemnity' || x.rank === 'feast' || x.rank === 'triduum',
  );
  const threeReadingDays = coveredDays.filter((x) => x.threeReadingsOrSequence);

  const activeDirectives: LcSeasonDirectiveBlock[] = [];
  const seenTitles = new Set<string>();
  for (const ym of monthKeys) {
    const mObj = MONTHS_BY_YM.get(ym);
    if (!mObj) continue;
    for (const dir of mObj.directives) {
      if (!seenTitles.has(dir.title)) {
        seenTitles.add(dir.title);
        activeDirectives.push(dir);
      }
    }
  }

  const suggestedSheetNotes: string[] = [];
  for (const day of notableDays) {
    if (
      !day.cmLatin &&
      !day.cmLatinOptional &&
      !day.threeReadingsOrSequence &&
      !day.isFeastday &&
      !day.devotionalRenewalOfVows &&
      !day.cmSolemnMass &&
      !day.fastAndAbstinence
    ) {
      continue;
    }
    const dayNum = Number(day.dateIso.slice(8, 10));
    const tags: string[] = [];
    if (day.cmLatin) tags.push('CM in Latin');
    else if (day.cmLatinOptional) tags.push('CM optionally in Latin');
    if (day.cmSolemnMass && !day.cmLatin) tags.push('Solemn Mass');
    if (day.threeReadingsOrSequence) tags.push('3 Readings / Sequence');
    if (day.devotionalRenewalOfVows) tags.push('Devotional Renewal of Vows');
    if (day.isFeastday) tags.push('Feastday');
    if (day.fastAndAbstinence) tags.push('Fast & Abstinence');
    suggestedSheetNotes.push(`${day.dayOfWeekEn} ${dayNum}: ${day.title} (${tags.join(', ')}).`);
  }

  return {
    coveredInCalendar,
    monthData,
    days,
    notableDays,
    cmLatinDays,
    feastDays,
    threeReadingDays,
    activeDirectives,
    suggestedSheetNotes,
  };
}
