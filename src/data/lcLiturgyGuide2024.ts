export const LC_LITURGY_GUIDE_PDF_PATH = `${
  import.meta.env.BASE_URL ?? '/'
}assets/aistudio/2024-Guia-de-liturgia-y-oracion-en-comun-LC_5fec9112.pdf`;

export type SacristyQuickCategoryId =
  | 'velas'
  | 'colores'
  | 'cantos'
  | 'incienso'
  | 'altar'
  | 'adoracion';

export interface SacristyQuickRule {
  id: string;
  category: SacristyQuickCategoryId;
  occasion: string;
  quickAnswer: string;
  details: string;
  reference: string;
  keywords: string[];
}

export interface SacristyQuickCategory {
  id: SacristyQuickCategoryId;
  label: string;
  subtitle: string;
}

export const SACRISTY_QUICK_CATEGORIES: SacristyQuickCategory[] = [
  {
    id: 'velas',
    label: 'Velas y cirios',
    subtitle: 'Cuántas velas encender en misa, exposición, obispo y cirio pascual',
  },
  {
    id: 'colores',
    label: 'Colores y vestiduras',
    subtitle: 'Sobrepelliz, dalmática, capa pluvial, estolas, manteles y paños',
  },
  {
    id: 'cantos',
    label: 'Cantos e instrumentos',
    subtitle: 'Qué cantar en feria o fiesta, órgano, Cuaresma, Triduo y secuencias',
  },
  {
    id: 'incienso',
    label: 'Incienso y procesiones',
    subtitle: 'Toques dobles, momentos de incensación, imágenes y ceroferarios',
  },
  {
    id: 'altar',
    label: 'Altar, flores e imágenes',
    subtitle: 'Flores permitidas, sagrario, Niño Jesús, Virgen y cubrimiento en Semana Santa',
  },
  {
    id: 'adoracion',
    label: 'Adoración, Horas y Viacrucis',
    subtitle: 'Custodia, copón simple, Completas, Vísperas solemnes y Viacrucis',
  },
];

export const SACRISTY_QUICK_RULES: SacristyQuickRule[] = [
  {
    id: 'velas-feria',
    category: 'velas',
    occasion: 'Misa de día ordinario (feria)',
    quickAnswer: '2 velas encendidas',
    details: 'En los días ordinarios en la misa se encienden dos velas sobre o cerca del altar.',
    reference: 'n. 234, 1.º',
    keywords: ['velas', 'cirios', 'feria', 'ordinario', 'dos', '2', 'misa diaria'],
  },
  {
    id: 'velas-fiestas-jueves',
    category: 'velas',
    occasion: 'Fiestas litúrgicas, jueves, 1ros viernes y sábados de mayo',
    quickAnswer: '4 velas encendidas',
    details:
      'Se encienden cuatro velas en la misa de las fiestas litúrgicas y días de especial relevancia (jueves por recuerdo de la Eucaristía, primeros viernes al Sagrado Corazón y sábados de mayo).',
    reference: 'n. 234, 2.º',
    keywords: ['velas', 'cuatro', '4', 'jueves', 'primer viernes', 'mayo', 'fiesta'],
  },
  {
    id: 'velas-domingo-solemnidad',
    category: 'velas',
    occasion: 'Domingos, solemnidades, días festivos LC y exposición solemne',
    quickAnswer: '6 velas encendidas',
    details:
      'Se encienden seis velas en las misas de solemnidades, domingos, días festivos celebrados en la Congregación y cuando el Santísimo está expuesto en custodia (4 o 6 velas).',
    reference: 'n. 234, 3.º · n. 166',
    keywords: ['velas', 'seis', '6', 'domingo', 'solemnidad', 'festivo', 'custodia'],
  },
  {
    id: 'velas-obispo',
    category: 'velas',
    occasion: 'Misa presidida por el Obispo diocesano',
    quickAnswer: '7 velas encendidas',
    details: 'Cuando celebra el obispo diocesano se utilizan siete velas en el altar.',
    reference: 'n. 234 (nota 213) · OGMR 117',
    keywords: ['obispo', 'siete', '7', 'velas', 'pontifical'],
  },
  {
    id: 'velas-ciriales-festivos',
    category: 'velas',
    occasion: 'Procesión de entrada, Evangelio y Plegaria Eucarística',
    quickAnswer: '2 cirios (festivos) · 4 o 6 ceroferarios (solemnes)',
    details:
      'Días festivos: cruz procesional con 2 cirios en entrada/salida y 2 acólitos con velas junto al ambón en el Evangelio. Misas solemnes (n. 151): 4 o 6 ceroferarios con cirios acompañan la Plegaria Eucarística a ambos lados del turiferario y naveta.',
    reference: 'nn. 146–147, 156',
    keywords: ['ceroferarios', 'cirios', 'ambon', 'evangelio', 'procesion', 'plegaria'],
  },
  {
    id: 'velas-exposicion-simple-viatico',
    category: 'velas',
    occasion: 'Exposición simple (copón), Viático y Viacrucis Viernes Santo',
    quickAnswer: 'Copón: mín. 2 velas · Viático: 1 vela + campanilla · Viernes Santo: 2 cirios',
    details:
      'Exposición simple con copón: al menos 2 velas (n. 176). Viático a un enfermo en casa: acólito con sobrepelliz, vela y campanilla (n. 188). Viacrucis del Viernes Santo: 2 ceroferarios con candeleros acompañan la cruz (n. 223).',
    reference: 'nn. 176, 188, 223',
    keywords: ['copon', 'exposicion simple', 'viatico', 'enfermo', 'viacrucis', 'viernes santo'],
  },
  {
    id: 'velas-cirio-pascual-lampara',
    category: 'velas',
    occasion: 'Cirio pascual y lámpara del Sagrario',
    quickAnswer: 'Cirio de cera auténtica junto al ambón (Vigilia Pascual–Pentecostés)',
    details:
      'El cirio pascual permanece junto al ambón de la Vigilia Pascual al domingo de Pentecostés inclusive y se enciende en misa de comunidad, laudes y vísperas solemnes (n. 235). La lámpara del Sagrario debe ser de aceite o de cera (n. 231).',
    reference: 'nn. 231, 235',
    keywords: ['cirio pascual', 'pascua', 'pentecostes', 'cera', 'lampara', 'sagrario', 'aceite'],
  },
  {
    id: 'colores-vestiduras-acolitos',
    category: 'colores',
    occasion: 'Vestidura ordinaria de acólitos y lectores',
    quickAnswer: 'Sotana y sobrepelliz (o alba ceñida)',
    details:
      'Acólitos y lectores visten normalmente sotana con sobrepelliz; si faltan, al menos los acólitos procuren vestir alba ceñida. En las 25 misas solemnes (n. 151) y 6 primeras vísperas solemnes (n. 203), toda la comunidad acude con sobrepelliz.',
    reference: 'nn. 23, 153, 204, 1.º',
    keywords: ['sotana', 'sobrepelliz', 'alba', 'acolito', 'lector', 'vestiduras', 'comunidad'],
  },
  {
    id: 'colores-concelebrantes-diacono',
    category: 'colores',
    occasion: 'Casullas de concelebrantes y vestidura del diácono',
    quickAnswer: 'Mismo estilo y color del día (blancos si faltan); diácono con dalmática',
    details:
      'Concelebrantes usan casulla y estola del color del día (si no alcanzan, algunos usan ornamentos blancos; si faltan casullas, al menos alba ceñida y estola). El diácono usa alba ceñida, estola y dalmática siempre que sea posible.',
    reference: 'nn. 73, 122',
    keywords: ['casulla', 'estola', 'dalmatica', 'diacono', 'concelebracion', 'blanco', 'color'],
  },
  {
    id: 'colores-mantel-presbiterio',
    category: 'colores',
    occasion: 'Mantel del altar y telas de color litúrgico',
    quickAnswer: 'Mantel del altar siempre blanco; ambón puede cubrirse del color del día',
    details:
      'El mantel del altar debe ser siempre blanco y sencillo, cayendo a los lados (n. 233). En domingos y días festivos pueden cubrirse el ambón y otros lugares con telas del color litúrgico y ponerse alfombras (n. 241).',
    reference: 'nn. 233, 241',
    keywords: ['mantel', 'blanco', 'ambon', 'telas', 'color liturgico', 'alfombra'],
  },
  {
    id: 'colores-adoracion-viacrucis',
    category: 'colores',
    occasion: 'Estola y capa en Adoración, Viacrucis y Horas',
    quickAnswer: 'Adoración: estola blanca + capa + paño · Viacrucis: estola morada (roja Viernes Santo)',
    details:
      'Exposición y bendición: estola blanca, capa pluvial y paño de hombros (en exposición simple puede omitirse la capa, nunca el paño de hombros, nn. 173–177). Viacrucis ordinario: solo presidente con sobrepelliz y estola morada (n. 220). Viernes Santo: superior con cruz y presidente ambos con sobrepelliz y estola roja (n. 223). Laudes/vísperas: estola del color del día (n. 196).',
    reference: 'nn. 173–174, 177, 196, 204, 220, 223',
    keywords: ['estola blanca', 'estola morada', 'estola roja', 'capa pluvial', 'pano de hombros', 'viacrucis'],
  },
  {
    id: 'cantos-feria-festivo',
    category: 'cantos',
    occasion: 'Qué partes cantar en misa de feria vs. domingos y fiestas',
    quickAnswer: 'Feria: Aleluya, Santo, Doxología, Entrada y Comunión',
    details:
      'En feria (n. 77): Alleluia/aclamación Evangelio, Sanctus, doxología final, entrada y comunión. Jueves, 1er viernes, sábados de mayo, octavas y Ceniza añaden ofertorio y salida (n. 78). Domingos y fiestas (n. 79) añaden Kyrie, Gloria, Pater noster, Agnus Dei, Salmo y cantos presidenciales. Misas solemnes (n. 80): puede cantarse toda la misa incluido el Credo.',
    reference: 'nn. 77–80',
    keywords: ['cantos', 'feria', 'domingo', 'solemne', 'kyrie', 'gloria', 'sanctus', 'ofertorio', 'salida'],
  },
  {
    id: 'cantos-idiomas-tiempos',
    category: 'cantos',
    occasion: 'Latín vs. vernácula y cantos tradicionales por tiempo',
    quickAnswer: 'Latín 2 veces/semana · Rorate Cæli (Navidad) · Veni Sancte Spiritus (Pentecostés)',
    details:
      'Misa en latín dos veces por semana y solemnidades señaladas (nn. 74, 151); en casas de formación fuera de habla hispana, 1 misa semanal en castellano (n. 74). Novena Navidad ofertorio: Rorate Cæli; novena Pentecostés ofertorio: Veni, Sancte Spiritus; mayo salida: canto mariano; Cuaresma: Attende, Domine (n. 81). Secuencias en Pascua, Pentecostés, Corpus Christi y Virgen de los Dolores: omitir Amen/Alleluia final (n. 84).',
    reference: 'nn. 74, 81, 84, 151',
    keywords: ['latin', 'castellano', 'rorate caeli', 'veni sancte spiritus', 'attende domine', 'secuencia', 'mayo'],
  },
  {
    id: 'cantos-adoracion-bendicion',
    category: 'cantos',
    occasion: 'Cantos en la Bendición y Reserva eucarística',
    quickAnswer: 'Tantum ergo · Panem de cælo (+ Alleluia en Pascua y Corpus) · Christe Rex noster',
    details:
      'Se utiliza habitualmente canto gregoriano: Tantum ergo, versículo Panem de cælo (añadiendo Alleluia en Pascua y Corpus Christi), oración Deus, qui nobis sub sacramento, Laudes divinæ al unísono, y al retirarse Christe Rex noster, adveniat regnum tuum.',
    reference: 'nn. 170, 175',
    keywords: ['tantum ergo', 'panem de caelo', 'laudes divinae', 'christe rex', 'gregoriano', 'bendicion'],
  },
  {
    id: 'cantos-instrumentos',
    category: 'cantos',
    occasion: 'Uso del órgano e instrumentos (Cuaresma, Triduo y Plegaria)',
    quickAnswer: 'Órgano preferido · Cuaresma solo sostener canto · Triduo prohibido · Nunca en Plegaria',
    details:
      'Se prefiere el órgano (otros instrumentos requieren aprobación episcopal y permiso del rector/superior, n. 67). En Cuaresma solo acompaña el canto salvo solemnidades, fiestas y domingo Lætare (n. 70). Prohibido todo instrumento desde el Gloria del Jueves Santo hasta el Gloria de Vigilia Pascual (n. 70). Nunca tocar durante la Plegaria Eucarística (n. 86).',
    reference: 'nn. 67–70, 85–86',
    keywords: ['organo', 'instrumentos', 'musica', 'cuaresma', 'triduo sacro', 'plegaria eucaristica', 'silencio'],
  },
  {
    id: 'incienso-misa-solemne',
    category: 'incienso',
    occasion: 'Incienso en las 25 Misas solemnes y Primeras Vísperas',
    quickAnswer: '3 toques dobles (entrada, Evangelio, ofrendas, Plegaria) · Virgen: 2 toques dobles',
    details:
      'Misas solemnes (n. 154): entrada, Evangelio, preparación de ofrendas y Plegaria Eucarística. Crucifijo, ofrendas, Evangeliario, personas y especies consagradas reciben 3 toques dobles; imagen de la Virgen y santos reciben 2 toques dobles solo en la entrada y normalmente solo en sus fiestas (n. 155). Vísperas solemnes: incienso durante el Magnificat (n. 204, 5.º). Triduo Sacro Oficio: nunca usar incienso (n. 207, 2.º).',
    reference: 'nn. 154–155, 204, 207',
    keywords: ['incienso', 'turiferario', 'toques dobles', 'virgen', 'evangelio', 'magnificat', 'ofrendas'],
  },
  {
    id: 'altar-flores-cuaresma',
    category: 'altar',
    occasion: 'Flores en el altar, delante del presbiterio y en Cuaresma',
    quickAnswer: 'Siempre naturales · Delante del altar/Virgen (nunca sobre el altar) · Prohibidas en Cuaresma',
    details:
      'Flores y plantas siempre naturales y moderadas (n. 244). Se coloca un arreglo delante del altar y otro delante de la imagen de la Virgen, nunca floreros sobre el altar (n. 245). Sin flores en Cuaresma, salvo domingo Lætare, solemnidades, fiestas o exposición prolongada del Santísimo (n. 246).',
    reference: 'nn. 244–246',
    keywords: ['flores', 'plantas', 'naturales', 'floreros', 'altar', 'cuaresma', 'laetare'],
  },
  {
    id: 'altar-imagenes-sagrario',
    category: 'altar',
    occasion: 'Imágenes (Virgen, Niño Jesús, Semana Santa) y cuidado del Sagrario',
    quickAnswer: 'Virgen a la derecha del crucifijo · Renovar hostias cada 15–20 días',
    details:
      'Crucifijo proporcionado detrás/centro del altar (n. 232); a la derecha del crucifijo siempre estatua de la Santísima Virgen (n. 236). En Navidad, Niño Jesús en lugar visible al lado opuesto de la Virgen o junto al ambón (n. 247). Imágenes cubiertas tras misa del Jueves Santo hasta Vigilia Pascual; crucifijo principal se descubre tras la Pasión el Viernes Santo (n. 248). Sagrario: llave en lugar seguro y renovar hostias cada 15 o 20 días (n. 230).',
    reference: 'nn. 230, 232, 236, 247–248',
    keywords: ['virgen', 'crucifijo', 'nino jesus', 'navidad', 'imagenes', 'cubrir', 'sagrario', 'hostias', 'llave'],
  },
  {
    id: 'adoracion-orden-horas',
    category: 'adoracion',
    occasion: 'Completas en Adoración, Hora Eucarística del jueves y Rito de Paz',
    quickAnswer: 'Completas 10 min antes de bendición · Hora Eucarística jueves · Paz domingos/festivos',
    details:
      'En Completas con exposición, el sacerdote se sienta mirando al Santísimo ~10 min antes del final; tras reservar se canta la antífona mariana y Christe Rex noster (n. 211). Hora eucarística jueves: Evangelio + reflexión (fuera del ambón si no es ministro ordenado, nota 65) + 30 min silencio + Completas + bendición (nn. 183–184). En la Legión el signo externo de la paz se reserva normalmente a domingos, festivos y concelebraciones (n. 106), comulgando habitualmente de rodillas y en la boca (n. 111).',
    reference: 'nn. 106, 111, 183–186, 211',
    keywords: ['completas', 'hora eucaristica', 'jueves', 'paz', 'comunion', 'rodillas', 'antifona mariana'],
  },
];

export const TWENTY_FIVE_SOLEMN_MASSES_N151: Array<{
  num: number;
  title: string;
  language: string;
}> = [
  { num: 1, title: 'Inmaculada Concepción de la Bienaventurada Virgen María', language: 'En latín' },
  { num: 2, title: 'Natividad del Señor (Misa de medianoche / Misa del día)', language: 'Medianoche vernácula · Día en latín' },
  { num: 3, title: 'Santa María, Madre de Dios', language: 'En vernácula' },
  { num: 4, title: 'Aniversario de la fundación de la Legión', language: 'En latín o vernácula' },
  { num: 5, title: 'Epifanía del Señor', language: 'En latín' },
  { num: 6, title: 'Aniversario del Decretum laudis', language: 'En vernácula' },
  { num: 7, title: 'San José, esposo de la Bienaventurada Virgen María', language: 'En latín o vernácula' },
  { num: 8, title: 'Anunciación del Señor', language: 'En vernácula' },
  { num: 9, title: 'Domingo de Ramos en la Pasión del Señor', language: 'En vernácula' },
  { num: 10, title: 'Misa vespertina del Jueves Santo', language: 'En vernácula' },
  { num: 11, title: 'Celebración de la Pasión del Señor el Viernes Santo', language: 'En vernácula' },
  { num: 12, title: 'Pascua de Resurrección (Vigilia pascual / Misa del día)', language: 'Vigilia vernácula · Día en latín' },
  { num: 13, title: 'La Ascensión del Señor', language: 'En latín' },
  { num: 14, title: 'Domingo de Pentecostés', language: 'En latín' },
  { num: 15, title: 'Santísima Trinidad', language: 'En latín' },
  { num: 16, title: 'Santísimo Cuerpo y Sangre de Cristo (Corpus Christi)', language: 'En vernácula' },
  { num: 17, title: 'Sagrado Corazón de Jesús', language: 'En latín' },
  { num: 18, title: 'Natividad de san Juan Bautista', language: 'En vernácula' },
  { num: 19, title: 'Santos Pedro y Pablo, Apóstoles', language: 'En vernácula' },
  { num: 20, title: 'Asunción de la Bienaventurada Virgen María', language: 'En latín' },
  { num: 21, title: 'Bienaventurada Virgen María de los Dolores', language: 'En latín' },
  { num: 22, title: 'Todos los santos', language: 'En vernácula' },
  { num: 23, title: 'Nuestro Señor Jesucristo, Rey del Universo', language: 'En latín o vernácula' },
  { num: 24, title: 'Misa de primeras profesiones religiosas y profesión perpetua', language: 'En vernácula' },
  { num: 25, title: 'Misa de ordenaciones diaconales y sacerdotales', language: 'En vernácula' },
];

export const SIX_FIRST_VESPERS_N203: string[] = [
  '1.º Inmaculada Concepción de la Bienaventurada Virgen María',
  '2.º Natividad del Señor',
  '3.º Pentecostés',
  '4.º Sagrado Corazón de Jesús',
  '5.º Bienaventurada Virgen María de los Dolores',
  '6.º Nuestro Señor Jesucristo, Rey del Universo',
];

export interface GuideChapterSummary {
  id: string;
  chapterLabel: string;
  title: string;
  numbersRange: string;
  highlights: Array<{ ref: string; summary: string }>;
}

export const GUIDE_CHAPTERS_2024: GuideChapterSummary[] = [
  {
    id: 'cap-1',
    chapterLabel: 'Capítulo I',
    title: 'Principios generales para las celebraciones litúrgicas en la Legión',
    numbersRange: 'nn. 1–16',
    highlights: [
      { ref: 'nn. 1–4', summary: 'Naturaleza no normativa de la Guía; fuente de obligatoriedad en los libros litúrgicos; especial cuidado en casas de formación.' },
      { ref: 'nn. 5–8', summary: 'La oración en común y la Eucaristía construyen la comunidad; participación activa sustancial e interior.' },
      { ref: 'nn. 9–16', summary: 'Sentido de lo sagrado, sentido eclesial (ars celebrandi), sobriedad del Rito romano, dignidad de objetos y estilo común sin improvisaciones.' },
    ],
  },
  {
    id: 'cap-2',
    chapterLabel: 'Capítulo II',
    title: 'Los protagonistas de las celebraciones litúrgicas',
    numbersRange: 'nn. 17–26',
    highlights: [
      { ref: 'nn. 17–20', summary: 'Responsabilidad del superior; presidencia del sacerdote y diaconía litúrgica del diácono.' },
      { ref: 'nn. 21–23', summary: 'Acólitos y lectores: ministerio instituido, purificación y distribución extraordinaria; visten sotana y sobrepelliz (o alba ceñida).' },
      { ref: 'nn. 24–26', summary: 'Prefecto de capilla y maestro de ceremonias (especialmente en concelebraciones solemnes o visita de superiores mayores).' },
    ],
  },
  {
    id: 'cap-3',
    chapterLabel: 'Capítulo III',
    title: 'El calendario litúrgico y la elección de fórmulas',
    numbersRange: 'nn. 27–45',
    highlights: [
      { ref: 'nn. 27–32', summary: 'Bienaventurada Virgen María de los Dolores como solemnidad propia; dedicación de la catedral y patrono local; memorias especiales (Virgen María, San José obrero, Sta. Inés, San José Sánchez del Río).' },
      { ref: 'nn. 33–42', summary: 'Lecturas propias, misas votivas del Sagrado Corazón (1ros viernes y viernes de junio), Sta. María en sábado, día penitencial en octava del Sagrado Corazón y formularios mensuales.' },
      { ref: 'nn. 43–45', summary: 'Misas por los difuntos (octava del Sagrado Corazón, noviembre, Papa, obispo y legionarios fallecidos).' },
    ],
  },
  {
    id: 'cap-4',
    chapterLabel: 'Capítulo IV',
    title: 'Diversos elementos de la liturgia',
    numbersRange: 'nn. 46–70',
    highlights: [
      { ref: 'nn. 46–53', summary: 'Uso exclusivo del ambón para Palabra, homilía y oración de fieles; diálogos claros, silencio litúrgico y sobriedad en posturas.' },
      { ref: 'nn. 54–66', summary: 'Música sagrada integrada, principio de solemnización progresiva, preeminencia del canto gregoriano y cantos aprobados en vernácula.' },
      { ref: 'nn. 67–70', summary: 'Preferencia por el órgano; austeridad en Cuaresma (solo sostener canto salvo solemnidades/fiestas/Lætare) y silencio instrumental en Triduo Sacro.' },
    ],
  },
  {
    id: 'cap-5',
    chapterLabel: 'Capítulo V',
    title: 'La Celebración Eucarística',
    numbersRange: 'nn. 70–164',
    highlights: [
      { ref: 'nn. 71–86', summary: 'Dalmática para diácono; latín 2 veces/semana y castellano 1 vez en formación; esquema de cantos en feria, domingos y solemnidades; prohibido tocar en Plegaria Eucarística.' },
      { ref: 'nn. 87–118', summary: 'Actos penitenciales I/II/III, Gloria los días festivos fuera de Adviento/Cuaresma, plegarias eucarísticas I–IV, rito de la paz (domingos/festivos/concelebración) y comunión de rodillas en la boca.' },
      { ref: 'nn. 119–164', summary: 'Concelebración, misa con un solo ministro, enfermos, 25 misas solemnes (n. 151) con sobrepelliz común, incienso (nn. 154–155), 4–6 ceroferarios (n. 156) y misas rituales.' },
    ],
  },
  {
    id: 'cap-6',
    chapterLabel: 'Capítulo VI',
    title: 'El culto eucarístico fuera de la misa',
    numbersRange: 'nn. 165–188',
    highlights: [
      { ref: 'nn. 165–177', summary: 'Custodia con 4–6 velas e incienso; canto gregoriano (Tantum ergo, Panem de cælo, Laudes divinæ, Christe Rex noster); exposición simple con copón y mín. 2 velas (nunca omitir paño de hombros).' },
      { ref: 'nn. 178–188', summary: 'Adoración prolongada, exposición breve comunitaria, Hora Eucarística del jueves y comunión a enfermos (vela y campanilla).' },
    ],
  },
  {
    id: 'cap-7',
    chapterLabel: 'Capítulo VII',
    title: 'La liturgia de las horas',
    numbersRange: 'nn. 189–212',
    highlights: [
      { ref: 'nn. 189–202', summary: 'Completas diarias en común; solemnización progresiva en Laudes y Vísperas (estola del color del día).' },
      { ref: 'nn. 203–212', summary: '6 Primeras Vísperas solemnes (toda la comunidad con sobrepelliz, capa pluvial, incienso en Magnificat); Oficio de Viernes y Sábado Santo en latín sin incienso; Completas dentro de la adoración.' },
    ],
  },
  {
    id: 'cap-8',
    chapterLabel: 'Capítulo VIII',
    title: 'Otros actos comunitarios de piedad popular',
    numbersRange: 'nn. 213–223',
    highlights: [
      { ref: 'nn. 213–218', summary: 'Rosario en comunidad: esquema tradicional de la Legión, misterios acordes a la fiesta, Salve Regina y letanías lauretanas.' },
      { ref: 'nn. 219–223', summary: 'Viacrucis con cruz simple sin crucifijo; presidente con sobrepelliz y estola morada; Viernes Santo superior lleva cruz + estola roja ambos + 2 ceroferarios.' },
    ],
  },
  {
    id: 'cap-9',
    chapterLabel: 'Capítulo IX',
    title: 'Adorno de la capilla, ornamentos y vasos sagrados',
    numbersRange: 'nn. 224–248',
    highlights: [
      { ref: 'nn. 224–237', summary: 'Sagrario al centro y renovación cada 15–20 días; lámpara de aceite/cera; mantel siempre blanco; velas 2/4/6/7 (n. 234); cirio pascual de cera auténtica; Virgen a la derecha del crucifijo.' },
      { ref: 'nn. 238–248', summary: 'Vasos bañados en oro; telas litúrgicas en ambón; silencio en sacristía; flores naturales delante del altar/Virgen (prohibidas en Cuaresma salvo excepciones); Niño Jesús en Navidad; cubrimiento de imágenes en Triduo.' },
    ],
  },
  {
    id: 'apendice',
    chapterLabel: 'Apéndice',
    title: 'Intenciones de misa asociadas a un estipendio',
    numbersRange: 'nn. 1–18',
    highlights: [
      { ref: 'Prot. DG-LC 3488-2015', summary: 'Solo una «primera intención» con estipendio; sin estipendio en segunda misa concelebrada; entrega al superior / intención ad mentem directoris territorialis; registro obligatorio y cómputo semestral.' },
    ],
  },
];
